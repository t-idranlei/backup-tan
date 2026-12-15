import prisma from "../db.js";
import { analyzePacket } from "../services/ocr.service.js";
import { saveDocuments, rematchUnassigned } from "../services/match.service.js";
import { reconcileSoa } from "../services/reconcile.service.js";
import { ingestFile, failBatch, pageInfoWithKinds, replaceBatches, finishProcessing } from "../services/batch.service.js";
import { withUploadStats, timeStage, startStage, logUploadSummary, formatMs } from "../utils/timing.js";

/**
 * POST /api/soa/:id/documents
 * Isang upload, maraming files (LOE, charge slips, receipts, kahit naka-scan nang magkakasama).
 * Bawat page: classify → group into documents → read → match sa claim line ng SOA na ito.
 */
export async function handleSupportingUpload(req, res, next) {
  try {
    const soaId = Number(req.params.id);
    const files = req.files || [];
    const soa = await prisma.soa.findUnique({ where: { id: soaId } });
    if (!soa) return res.status(404).json({ success: false, error: "SOA not found" });
    if (!files.length) return res.status(400).json({ success: false, error: "No files uploaded" });

    const results = [];
    const requestStarted = Date.now();
    for (const file of files) {
      console.log(`📎 ${file.originalname} → SOA ${soa.soaNumber}`);
      const run = await withUploadStats(() => processSupportingFile(file, soaId));
      const r = run.result;
      logUploadSummary(
        file.originalname,
        run,
        r.success
          ? `✅ ${r.documents.length} document(s), ${r.documents.filter((d) => d.status === "MATCHED").length} matched`
          : `❌ ${r.error}`
      );
      results.push({ ...r, processingMs: run.totalMs });
    }
    if (files.length > 1) console.log(`⏱️ Upload of ${files.length} files — ${formatMs(Date.now() - requestStarted)} total`);

    await reconcileSoa(soaId);
    const all = results.flatMap((r) => r.documents || []);
    res.json({
      success: results.some((r) => r.success),
      files: results,
      summary: {
        documents: all.length,
        matched: all.filter((d) => d.status === "MATCHED").length,
        toReview: all.filter((d) => d.status !== "MATCHED" && d.status !== "SOA_LEVEL").length,
      },
    });
  } catch (e) {
    next(e);
  }
}

/** Isang file ng supporting upload: split pages → classify → read documents → match sa SOA */
async function processSupportingFile(file, soaId) {
  let ingested;
  try {
    ingested = await timeStage("pages", () => ingestFile(file, { purpose: "SUPPORTING" }));
  } catch (err) {
    return { fileName: file.originalname, success: false, error: err.message };
  }
  const { batch, pages, previousBatchIds } = ingested;

  let endSave;
  try {
    const { pageKinds, documents } = await analyzePacket(pages, { readSoa: false });
    endSave = startStage("save");
    await prisma.batch.update({
      where: { id: batch.id },
      data: { status: "EXTRACTED", soaId, pageInfo: pageInfoWithKinds(pages, pageKinds) },
    });
    await prisma.batchSoa.upsert({
      where: { batchId_soaId: { batchId: batch.id, soaId } },
      create: { batchId: batch.id, soaId },
      update: {},
    });

    const lines = await prisma.invoiceLine.findMany({ where: { soaId } });
    const docs = await saveDocuments({ docs: documents, lines, batch, fallbackSoaId: soaId, source: "UPLOAD" });
    await replaceBatches(previousBatchIds); // same file uploaded before
    return {
      fileName: file.originalname,
      success: true,
      batchId: batch.id,
      pages: pages.length,
      documents: docs.map((d) => ({ id: d.id, docType: d.docType, pageFrom: d.pageFrom, pageTo: d.pageTo, patientName: d.patientName, status: d.status })),
    };
  } catch (err) {
    await failBatch(batch.id, err);
    return { fileName: file.originalname, success: false, batchId: batch.id, error: err.message };
  } finally {
    endSave?.();
    finishProcessing(batch.id);
  }
}

/** PATCH /api/documents/:id  { invoiceLineId: number | null } — manual assignment */
export async function assignDocument(req, res, next) {
  try {
    const id = Number(req.params.id);
    const invoiceLineId = req.body.invoiceLineId === null || req.body.invoiceLineId === undefined ? null : Number(req.body.invoiceLineId);
    const doc = await prisma.lineDocument.findUnique({ where: { id } });
    if (!doc) return res.status(404).json({ success: false, error: "Document not found" });

    let soaId = doc.soaId;
    if (invoiceLineId) {
      const line = await prisma.invoiceLine.findUnique({ where: { id: invoiceLineId } });
      if (!line) return res.status(400).json({ success: false, error: "Claim line not found" });
      soaId = line.soaId;
    }

    const updated = await prisma.lineDocument.update({
      where: { id },
      data: { invoiceLineId, soaId, status: invoiceLineId ? "MATCHED" : "UNASSIGNED", matchScore: null },
    });
    if (soaId) await reconcileSoa(soaId);
    res.json({ success: true, doc: updated });
  } catch (e) {
    next(e);
  }
}

/** GET /api/batches/unattached — scans na supporting documents lang at wala pang SOA */
export async function listUnattachedBatches(req, res, next) {
  try {
    const batches = await prisma.batch.findMany({
      where: { purpose: "SUPPORTING", status: "EXTRACTED", soaLinks: { none: {} } },
      include: {
        documents: {
          select: { id: true, docType: true, pageFrom: true, pageTo: true, patientName: true },
          orderBy: { pageFrom: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(
      batches.map((b) => ({
        id: b.id,
        fileName: b.fileName,
        pages: b.pages,
        createdAt: b.createdAt,
        patients: [...new Set(b.documents.map((d) => d.patientName).filter(Boolean))],
        documents: b.documents,
      }))
    );
  } catch (e) {
    next(e);
  }
}

/** POST /api/soa/:id/attach-batch  { batchId } — i-attach ang unattached scan sa SOA at i-match ang documents */
export async function attachBatch(req, res, next) {
  try {
    const soaId = Number(req.params.id);
    const batchId = Number(req.body.batchId);
    const [soa, batch] = await Promise.all([
      prisma.soa.findUnique({ where: { id: soaId } }),
      prisma.batch.findUnique({ where: { id: batchId } }),
    ]);
    if (!soa) return res.status(404).json({ success: false, error: "SOA not found" });
    if (!batch) return res.status(404).json({ success: false, error: "Scan not found" });

    await prisma.batchSoa.upsert({
      where: { batchId_soaId: { batchId, soaId } },
      create: { batchId, soaId },
      update: {},
    });
    await prisma.batch.update({ where: { id: batchId }, data: { soaId } });
    // Receipts = para sa buong SOA; ang iba i-match sa claim lines
    await prisma.lineDocument.updateMany({ where: { batchId, invoiceLineId: null, docType: "RECEIPT" }, data: { soaId, status: "SOA_LEVEL" } });
    await prisma.lineDocument.updateMany({ where: { batchId, invoiceLineId: null, NOT: { docType: "RECEIPT" } }, data: { soaId, status: "UNASSIGNED" } });
    await rematchUnassigned([soaId]);
    await reconcileSoa(soaId);

    const docs = await prisma.lineDocument.findMany({ where: { batchId }, select: { status: true } });
    res.json({
      success: true,
      summary: {
        documents: docs.length,
        matched: docs.filter((d) => d.status === "MATCHED").length,
        toReview: docs.filter((d) => d.status !== "MATCHED" && d.status !== "SOA_LEVEL").length,
      },
    });
  } catch (e) {
    next(e);
  }
}
