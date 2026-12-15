import path from "path";
import fs from "fs/promises";
import prisma from "../db.js";
import { UPLOAD_DIR } from "../middleware/upload.middleware.js";
import { rasterizeDocument } from "../services/document.service.js";
import { readDocument } from "../services/ocr.service.js";
import { nameScore } from "../services/match.service.js";
import { reconcileSoa } from "../services/reconcile.service.js";

/**
 * POST /api/lines/:lineId/documents — upload ONE document (LOE or charge slip) for a specific claim line.
 * (Para sa marami / hindi pa alam kung kanino: POST /api/soa/:id/documents)
 */
export async function handleDocumentUpload(req, res, next) {
  try {
    const { lineId } = req.params;
    const { docType } = req.body; // "LOE" or "CHARGE_SLIP"
    const file = req.file;

    if (!file) return res.status(400).json({ error: "No file uploaded" });
    if (!["LOE", "CHARGE_SLIP"].includes(docType)) return res.status(400).json({ error: "docType must be LOE or CHARGE_SLIP" });

    // Kunin yung claim line details para sa validation
    const line = await prisma.invoiceLine.findUnique({
      where: { id: Number(lineId) },
    });
    if (!line) return res.status(404).json({ error: "Invoice line not found" });

    // I-save yung file sa tamang folder
    const docsDir = path.join(UPLOAD_DIR, `batch-${line.batchId || "misc"}`, "docs");
    await fs.mkdir(docsDir, { recursive: true });

    const safeName = file.originalname.replace(/[^a-zA-Z0-9.]/g, "_");
    const savedFileName = `line-${lineId}-${docType}-${Date.now()}-${safeName}`;
    const savedPath = path.join(docsDir, savedFileName);
    await fs.rename(file.path, savedPath);

    // Basahin lahat ng pages (multi-page TIF / PDF supported)
    let extracted = null;
    let validationStatus = "PENDING";
    try {
      const pagesDir = path.join(docsDir, `${path.parse(savedFileName).name}-pages`);
      const pages = await rasterizeDocument(savedPath, pagesDir);
      extracted = await readDocument({ docType, pageNos: pages.map((p) => p.pageNo), patientName: null }, pages);

      // Validation: pangalan + amount (LOE limit = row total na HB + PF)
      const nameOk = (nameScore(extracted.patientName, line.patientName) ?? 0) >= 0.75;
      const amounts = [line.rowTotal, line.amountDue].filter((a) => a !== null).map(Number);
      const amountOk = extracted.amount !== null && amounts.some((a) => Math.abs(a - extracted.amount) < 1);
      validationStatus = nameOk && amountOk ? "MATCHED" : "FLAGGED"; // FLAGGED = kailangan ng manual review (HIL)
    } catch (err) {
      console.error("Document extraction failed:", err.message);
    }

    // I-save sa Database
    const doc = await prisma.lineDocument.create({
      data: {
        invoiceLineId: line.id,
        soaId: line.soaId,
        docType,
        fileName: savedFileName,
        filePath: savedPath,
        loeNumber: extracted?.refNo || null,
        patientName: extracted?.patientName || null,
        amount: extracted?.amount ?? null,
        extracted: extracted ?? undefined,
        source: "MANUAL",
        status: validationStatus,
      },
    });
    await reconcileSoa(line.soaId);

    res.json({ success: true, doc });
  } catch (e) {
    next(e);
  }
}
