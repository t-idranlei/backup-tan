import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import prisma from "../db.js";
import { UPLOAD_DIR } from "../middleware/upload.middleware.js";
import { rasterizeDocument } from "./document.service.js";
import { reconcileSoa } from "./reconcile.service.js";

// Mga batch na kasalukuyang pinoproseso (isang server process lang ito) — hindi pwedeng burahin habang tumatakbo
const processing = new Map(); // batchId -> fileHash
export const isProcessing = (batchId) => processing.has(batchId);
export const finishProcessing = (batchId) => processing.delete(batchId);
const isHashProcessing = (fileHash) => [...processing.values()].includes(fileHash);

async function sha256(filePath) {
  return crypto.createHash("sha256").update(await fs.readFile(filePath)).digest("hex");
}

/** SOAs a batch feeds (via BatchSoa, plus the legacy Batch.soaId). */
export async function soaIdsOfBatch(batchId) {
  const [links, batch] = await Promise.all([
    prisma.batchSoa.findMany({ where: { batchId } }),
    prisma.batch.findUnique({ where: { id: batchId }, select: { soaId: true } }),
  ]);
  return [...new Set([...links.map((l) => l.soaId), batch?.soaId].filter(Boolean))];
}

/**
 * Delete a batch with its lines, its documents and its page images.
 * Documents from OTHER scans that pointed at its lines become unassigned (re-matched later).
 * SOAs left with no scan at all are deleted.
 */
export async function removeBatch(batchId) {
  const soaIds = await soaIdsOfBatch(batchId);
  await prisma.lineDocument.updateMany({
    where: { invoiceLine: { batchId }, NOT: { batchId } },
    data: { invoiceLineId: null, status: "UNASSIGNED", matchScore: null },
  });
  // deleteMany: walang error kahit nabura na ito ng ibang request
  await prisma.batch.deleteMany({ where: { id: batchId } });
  await fs.rm(path.join(UPLOAD_DIR, `batch-${batchId}`), { recursive: true, force: true });

  for (const soaId of soaIds) {
    const remaining = await prisma.batchSoa.count({ where: { soaId } });
    const legacy = await prisma.batch.count({ where: { soaId } });
    if (!remaining && !legacy) await prisma.soa.deleteMany({ where: { id: soaId } });
    else await reconcileSoa(soaId).catch(() => {});
  }
  return soaIds;
}

/**
 * Save an uploaded file as a new batch: keep the original in uploads/batch-<id>/
 * and split it into page-N.jpg files.
 * Earlier uploads of the SAME file are returned as `previousBatchIds`; the caller removes them
 * with replaceBatches() only after the new extraction succeeded (para hindi mawala ang lumang data kapag pumalya).
 */
export async function ingestFile(file, { purpose = "SOA_PACKET", batchNumber = null } = {}) {
  const fileHash = await sha256(file.path);

  // Parehong file na pinoproseso pa (hal. in-upload ulit habang naghihintay) = tanggihan agad, para hindi doble ang trabaho at documents
  if (isHashProcessing(fileHash)) {
    await fs.rm(file.path, { force: true });
    throw Object.assign(new Error(`"${file.originalname}" is still being processed from an earlier upload. Wait for it to finish, then refresh.`), { status: 409 });
  }
  // I-reserve agad (walang await sa pagitan ng check at reserve) para hindi makalusot ang sabay na request
  const reserveKey = `reserve:${fileHash}:${Date.now()}`;
  processing.set(reserveKey, fileHash);
  // Parehong file kahit iba ang purpose (hal. dating "SOA" scan na supporting docs pala) = papalitan
  // Hindi kasama ang parehong file na pinoproseso pa ng ibang upload ngayon
  let previousBatchIds, batch;
  try {
    previousBatchIds = (await prisma.batch.findMany({ where: { fileHash }, select: { id: true } }))
      .map((b) => b.id)
      .filter((id) => !isProcessing(id));

    batch = await prisma.batch.create({
      data: { batchNumber, purpose, fileName: file.originalname, filePath: file.path, fileHash, status: "UPLOADED" },
    });
    processing.set(batch.id, fileHash); // tawagin ang finishProcessing(batch.id) pagkatapos
  } finally {
    processing.delete(reserveKey);
  }

  const batchDir = path.join(UPLOAD_DIR, `batch-${batch.id}`);
  await fs.mkdir(batchDir, { recursive: true });
  const originalPath = path.join(batchDir, `original${path.extname(file.originalname).toLowerCase()}`);
  await fs.rename(file.path, originalPath);

  try {
    const pages = await rasterizeDocument(originalPath, batchDir);
    const updated = await prisma.batch.update({
      where: { id: batch.id },
      data: {
        filePath: originalPath,
        pages: pages.length,
        pageInfo: pages.map(({ pageNo, file: f, width, height }) => ({ pageNo, file: f, width, height, kind: null })),
      },
    });
    return { batch: updated, pages, previousBatchIds };
  } catch (err) {
    await failBatch(batch.id, err);
    finishProcessing(batch.id);
    throw err;
  }
}

/**
 * Remove earlier uploads of the same file. Returns the SOA ids they touched.
 * Hindi magfa-fail ang bagong upload dahil dito: ang error ay nilo-log lang.
 */
export async function replaceBatches(batchIds) {
  const affected = [];
  for (const id of batchIds) {
    if (isProcessing(id)) continue; // pinoproseso pa ng ibang upload
    try {
      affected.push(...(await removeBatch(id)));
    } catch (err) {
      console.warn(`⚠️ Could not remove old batch ${id}:`, err.message);
    }
  }
  return [...new Set(affected)];
}

/**
 * Delete an SOA with its claim lines and documents.
 * Scans that belong ONLY to this SOA are deleted too (with their page images);
 * scans shared with another SOA are just unlinked.
 */
export async function removeSoa(soaId) {
  const batches = await prisma.batch.findMany({
    where: { OR: [{ soaId }, { soaLinks: { some: { soaId } } }] },
    include: { soaLinks: true },
  });
  if (batches.some((b) => isProcessing(b.id))) {
    throw Object.assign(new Error("A scan of this SOA is still being processed. Try again when it finishes."), { status: 409 });
  }

  const otherSoaIds = new Set();
  let scansDeleted = 0;
  let scansUnlinked = 0;
  for (const b of batches) {
    const others = [...new Set([...b.soaLinks.map((l) => l.soaId), b.soaId].filter((id) => id && id !== soaId))];
    if (!others.length) {
      await prisma.batch.deleteMany({ where: { id: b.id } });
      await fs.rm(path.join(UPLOAD_DIR, `batch-${b.id}`), { recursive: true, force: true });
      scansDeleted++;
    } else {
      scansUnlinked++;
      others.forEach((id) => otherSoaIds.add(id));
      await prisma.batchSoa.deleteMany({ where: { batchId: b.id, soaId } });
      if (b.soaId === soaId) await prisma.batch.update({ where: { id: b.id }, data: { soaId: others[0] } });
      // Lines at documents ng scan na para sa SOA na ito lang
      await prisma.invoiceLine.deleteMany({ where: { batchId: b.id, soaId } });
    }
  }

  // Lines at documents ng SOA: cascade kasama ng SOA
  const deleted = await prisma.soa.deleteMany({ where: { id: soaId } });
  for (const id of otherSoaIds) await reconcileSoa(id).catch(() => {});
  return { deleted: deleted.count > 0, scansDeleted, scansUnlinked };
}

export async function failBatch(batchId, err) {
  console.error(`❌ Batch ${batchId} failed:`, err.message);
  await prisma.batch.update({ where: { id: batchId }, data: { status: "FAILED", error: err.message } }).catch(() => {});
}

/** Store each page's kind (and SOA bill number) for the viewer. */
export function pageInfoWithKinds(pages, pageKinds) {
  const byNo = new Map(pageKinds.map((p) => [p.pageNo, p]));
  return pages.map(({ pageNo, file, width, height }) => ({
    pageNo,
    file,
    width,
    height,
    kind: byNo.get(pageNo)?.kind || "OTHER",
    soaNumber: byNo.get(pageNo)?.soaNumber || null,
  }));
}
