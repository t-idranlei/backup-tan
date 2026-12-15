import prisma from "../db.js";
import { analyzePacket } from "../services/ocr.service.js";
import { toClaimLines } from "../services/claim.service.js";
import { saveDocuments, rematchUnassigned, findSoaForDocuments } from "../services/match.service.js";
import { reconcileSoa } from "../services/reconcile.service.js";
import { ingestFile, failBatch, pageInfoWithKinds, replaceBatches, finishProcessing } from "../services/batch.service.js";
import { withUploadStats, timeStage, startStage, logUploadSummary, formatMs } from "../utils/timing.js";
import { toDate } from "../utils/dates.js";

/** One statement of the scan → Soa row + its claim lines. */
async function saveStatement(statement, index, batch) {
  const soaNumber = statement.soaNumber || `UNKNOWN-${batch.id}${index ? `-${index + 1}` : ""}`;
  const { claimLines, patientType, billType } = toClaimLines(statement);

  const header = {
    provider: statement.provider,
    payorHmo: statement.payorHmo,
    soaDate: toDate(statement.soaDate),
    receivedStamp: toDate(statement.receivedStamp),
    soaTotal: statement.soaTotal ?? 0,
    controlNumber: statement.controlNumber,
    patientType,
    billType,
    columns: statement.columns?.length ? statement.columns : undefined,
  };
  const soa = await prisma.soa.upsert({
    where: { soaNumber },
    create: { soaNumber, ...header },
    // Second scan run of the same SOA: keep what's known, fill in what's missing
    update: Object.fromEntries(Object.entries(header).filter(([, v]) => v !== null && v !== undefined && v !== 0)),
  });

  await prisma.$transaction([
    prisma.batchSoa.upsert({
      where: { batchId_soaId: { batchId: batch.id, soaId: soa.id } },
      create: { batchId: batch.id, soaId: soa.id },
      update: {},
    }),
    prisma.invoiceLine.createMany({
      data: claimLines.map((l) => ({
        soaId: soa.id,
        batchId: batch.id,
        lineNo: l.lineNo,
        sourceRowNo: l.sourceRowNo,
        claimType: l.claimType,
        lineType: l.lineType,
        pageNo: l.pageNo,
        bbox: l.bbox ?? undefined,
        patientName: l.patientName,
        registryNo: l.registryNo,
        invoiceNo: l.invoiceNo,
        admissionDate: toDate(l.admissionDate),
        dischargeDate: toDate(l.dischargeDate),
        department: l.department,
        doctorName: l.doctorName,
        hospBill: l.hospBill,
        pfBill: l.pfBill,
        rowTotal: l.rowTotal,
        amountDue: l.amountDue ?? 0,
        breakdown: l.charges?.length ? l.charges : undefined,
        rawJson: { ...l, bbox: undefined },
      })),
    }),
  ]);

  return { soa, rows: statement.rows.length, lines: claimLines.length };
}

async function processFile(file, batchNumber) {
  let ingested;
  try {
    ingested = await timeStage("pages", () => ingestFile(file, { purpose: "SOA_PACKET", batchNumber: batchNumber || null }));
  } catch (err) {
    return { fileName: file.originalname, extraction: false, error: err.message };
  }
  const { batch, pages, previousBatchIds } = ingested;

  let endSave;
  try {
    const result = await analyzePacket(pages);
    endSave = startStage("save");

    // Walang SOA table sa scan (LOE + bill summary + charge slips lang) → hindi gagawa ng SOA
    if (!result.statements.length) return await attachDocumentsOnly({ file, batch, pages, result, batchNumber, previousBatchIds });

    const saved = [];
    for (const [i, st] of result.statements.entries()) saved.push(await saveStatement(st, i, batch));
    const soaIds = saved.map((s) => s.soa.id);

    await prisma.batch.update({
      where: { id: batch.id },
      data: {
        status: "EXTRACTED",
        soaId: soaIds[0] ?? null,
        batchNumber: batchNumber || result.statements.find((s) => s.controlNumber)?.controlNumber || null,
        pageInfo: pageInfoWithKinds(pages, result.pageKinds),
      },
    });

    // LOE / charge slips / receipts inside the packet → link sa claim line
    const lines = await prisma.invoiceLine.findMany({ where: { soaId: { in: soaIds } } });
    const docs = await saveDocuments({ docs: result.documents, lines, batch, fallbackSoaId: soaIds[0], source: "PACKET" });

    // Same file uploaded before: remove the old copy now that the new one worked,
    // then re-link documents from separate uploads that pointed at the old lines
    const affectedSoaIds = await replaceBatches(previousBatchIds);
    await rematchUnassigned([...new Set([...soaIds, ...affectedSoaIds])]);

    const reconciled = [];
    for (const id of soaIds) reconciled.push(await reconcileSoa(id));

    return {
      batchId: batch.id,
      fileName: file.originalname,
      extraction: true,
      soaId: soaIds[0] ?? null,
      soaNumber: saved[0]?.soa.soaNumber ?? null,
      lines: saved.reduce((s, x) => s + x.lines, 0),
      soas: saved.map((s, i) => ({
        soaId: s.soa.id,
        soaNumber: s.soa.soaNumber,
        rows: s.rows,
        lines: s.lines,
        status: reconciled[i]?.status,
      })),
      documents: {
        total: docs.length,
        matched: docs.filter((d) => d.status === "MATCHED").length,
        toReview: docs.filter((d) => ["NEEDS_REVIEW", "UNASSIGNED", "FLAGGED"].includes(d.status)).length,
      },
    };
  } catch (err) {
    await failBatch(batch.id, err);
    return { batchId: batch.id, fileName: file.originalname, extraction: false, error: err.message };
  } finally {
    endSave?.();
    finishProcessing(batch.id);
  }
}

/**
 * Scan na supporting documents lang pala: i-attach sa SOA na may parehong pasyente.
 * Kapag walang mahanap o hindi sigurado, unattached batch siya — pipiliin ng user ang SOA (Documents tab).
 */
async function attachDocumentsOnly({ file, batch, pages, result, batchNumber, previousBatchIds }) {
  const target = await findSoaForDocuments(result.documents);
  console.log(target ? `📎 No SOA in ${file.originalname} — attaching its documents to SOA ${target.soaNumber}` : `📎 No SOA in ${file.originalname} and no matching SOA found — waiting for the user to attach it`);

  await prisma.batch.update({
    where: { id: batch.id },
    data: {
      purpose: "SUPPORTING",
      status: "EXTRACTED",
      soaId: target?.soaId ?? null,
      batchNumber: batchNumber || null,
      pageInfo: pageInfoWithKinds(pages, result.pageKinds),
    },
  });
  if (target) {
    await prisma.batchSoa.upsert({
      where: { batchId_soaId: { batchId: batch.id, soaId: target.soaId } },
      create: { batchId: batch.id, soaId: target.soaId },
      update: {},
    });
  }

  const lines = target ? await prisma.invoiceLine.findMany({ where: { soaId: target.soaId } }) : [];
  let docs = await saveDocuments({ docs: result.documents, lines, batch, fallbackSoaId: target?.soaId ?? null, source: "PACKET" });
  if (!target) {
    await prisma.lineDocument.updateMany({ where: { batchId: batch.id }, data: { status: "UNASSIGNED", soaId: null } });
    docs = docs.map((d) => ({ ...d, status: "UNASSIGNED" }));
  }

  const affectedSoaIds = await replaceBatches(previousBatchIds);
  const touched = [...new Set([...(target ? [target.soaId] : []), ...affectedSoaIds])];
  await rematchUnassigned(touched);
  for (const id of touched) await reconcileSoa(id);

  return {
    batchId: batch.id,
    fileName: file.originalname,
    extraction: true,
    soaId: target?.soaId ?? null,
    soaNumber: target?.soaNumber ?? null,
    lines: 0,
    soas: [],
    attachedTo: target,
    needsSoa: !target,
    documents: {
      total: docs.length,
      matched: docs.filter((d) => d.status === "MATCHED").length,
      toReview: docs.filter((d) => ["NEEDS_REVIEW", "UNASSIGNED", "FLAGGED"].includes(d.status)).length,
    },
  };
}

export async function handleUpload(req, res, next) {
  try {
    const files = req.files || [];
    const { batchNumber } = req.body;

    if (!files.length) {
      return res.status(400).json({ success: false, error: "No files uploaded" });
    }

    // Isa-isa per file para hindi ma-rate limit ang Gemini
    const batches = [];
    const requestStarted = Date.now();
    for (const file of files) {
      console.log(`📥 ${file.originalname}`);
      const run = await withUploadStats(() => processFile(file, batchNumber));
      const r = run.result;
      const outcome = !r.extraction
        ? `❌ ${r.error}`
        : r.soas?.length
          ? `✅ ${r.soas.length} SOA(s), ${r.lines} claim line(s), ${r.documents?.total ?? 0} document(s)`
          : r.attachedTo
            ? `✅ no SOA in scan — ${r.documents?.total ?? 0} document(s) attached to SOA ${r.attachedTo.soaNumber}`
            : `⚠️ no SOA in scan — ${r.documents?.total ?? 0} document(s) waiting to be attached`;
      logUploadSummary(file.originalname, run, outcome);
      batches.push({ ...r, processingMs: run.totalMs });
    }
    if (files.length > 1) console.log(`⏱️ Upload of ${files.length} files — ${formatMs(Date.now() - requestStarted)} total`);

    res.json({ success: batches.some((b) => b.extraction), batches });
  } catch (e) {
    next(e);
  }
}
