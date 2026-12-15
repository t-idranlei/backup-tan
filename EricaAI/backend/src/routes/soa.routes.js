import { Router } from "express";
import path from "path";
import prisma from "../db.js";
import { lineIssues } from "../services/reconcile.service.js";
import { uploadMany } from "../middleware/upload.middleware.js";
import { handleSupportingUpload, attachBatch } from "../controllers/supporting.controller.js";
import { removeSoa } from "../services/batch.service.js";

const router = Router();

// Page image URLs para sa viewer. Lumang batches (bago ang multi-page) = isang preview JPG lang.
function batchPages(batch) {
  if (Array.isArray(batch.pageInfo) && batch.pageInfo.length) {
    return batch.pageInfo.map((p) => ({
      pageNo: p.pageNo,
      kind: p.kind || null,
      soaNumber: p.soaNumber || null,
      width: p.width,
      height: p.height,
      url: `/api/uploads/batch-${batch.id}/${p.file}`,
    }));
  }
  if (/\.(jpe?g|png)$/i.test(batch.filePath || "")) {
    return [{ pageNo: 1, kind: null, url: `/api/uploads/${path.basename(batch.filePath)}` }];
  }
  return [];
}

const BATCH_LIST_FIELDS = { id: true, batchNumber: true, purpose: true, fileName: true, pages: true, status: true, createdAt: true };

// GET /api/soa — list all SOAs (dashboard)
router.get("/", async (req, res, next) => {
  try {
    const soas = await prisma.soa.findMany({
      include: {
        batches: { select: BATCH_LIST_FIELDS },
        batchLinks: { include: { batch: { select: BATCH_LIST_FIELDS } } },
        _count: { select: { lines: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(
      soas.map(({ batchLinks, batches, ...s }) => {
        const all = new Map([...batches, ...batchLinks.map((l) => l.batch)].map((b) => [b.id, b]));
        return { ...s, batches: [...all.values()].sort((a, b) => a.id - b.id) };
      })
    );
  } catch (e) {
    next(e);
  }
});

// GET /api/soa/:id — SOA detail (3-panel)
router.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const soa = await prisma.soa.findUnique({
      where: { id },
      include: {
        batches: true,
        batchLinks: { include: { batch: true } },
        lines: { orderBy: [{ batchId: "asc" }, { lineNo: "asc" }, { id: "asc" }] },
      },
    });

    if (!soa) {
      return res.status(404).json({ success: false, error: "SOA not found" });
    }

    const documents = await prisma.lineDocument.findMany({
      where: { OR: [{ soaId: id }, { invoiceLine: { soaId: id } }] },
      orderBy: [{ batchId: "asc" }, { pageFrom: "asc" }, { id: "asc" }],
    });
    const docOut = documents.map(({ filePath, extracted, ...d }) => ({
      ...d,
      items: extracted?.items || [],
      policyNo: extracted?.policyNo || null,
      coverage: extracted?.coverage || null,
      grossAmount: extracted?.grossAmount ?? null,
      hmoAmount: extracted?.hmoAmount ?? null,
      hmoHospitalBill: extracted?.hmoHospitalBill ?? null,
      hmoProfessionalFee: extracted?.hmoProfessionalFee ?? null,
      // "Page X of Y" na kulang sa scan (hal. [5] of 8)
      missingPages: extracted?.missingPages?.length ? extracted.missingPages : [],
      pageTotal: extracted?.pageTotal ?? null,
    }));

    // HB at PF lines ng iisang SOA row = iisang set ng documents (LOE, charge slip)
    const rowKey = (l) => `${l.batchId}:${l.sourceRowNo ?? `line${l.id}`}`;
    const lineRow = new Map(soa.lines.map((l) => [l.id, rowKey(l)]));
    const docsByRow = new Map();
    for (const d of docOut) {
      const key = d.invoiceLineId && lineRow.get(d.invoiceLineId);
      if (!key) continue;
      if (!docsByRow.has(key)) docsByRow.set(key, []);
      docsByRow.get(key).push(d);
    }

    const batches = new Map([...soa.batches, ...soa.batchLinks.map((l) => l.batch)].map((b) => [b.id, b]));
    // Supporting uploads whose documents belong to this SOA
    for (const d of documents) {
      if (d.batchId && !batches.has(d.batchId)) {
        const b = await prisma.batch.findUnique({ where: { id: d.batchId } });
        if (b) batches.set(b.id, b);
      }
    }

    const { batchLinks, ...rest } = soa;
    res.json({
      ...rest,
      batches: [...batches.values()]
        .sort((a, b) => (a.purpose === b.purpose ? a.id - b.id : a.purpose === "SOA_PACKET" ? -1 : 1))
        .map(({ fileHash, filePath, ...b }) => ({ ...b, pageList: batchPages({ ...b, filePath }) })),
      lines: soa.lines.map(({ rawJson, ...l }) => ({
        ...l,
        issues: [
          ...lineIssues({ ...l, rawJson }),
          // Kulang na page sa LOE / charge slip ng line na ito
          ...(docsByRow.get(rowKey(l)) || [])
            .filter((d) => d.missingPages.length)
            .map((d) => `${d.docType === "LOE" ? "LOE" : d.docType === "CHARGE_SLIP" ? "Charge slip" : "Document"} p.${d.pageFrom}–${d.pageTo} is incomplete: page ${d.missingPages.join(", ")} of ${d.pageTotal} missing`),
        ],
        documents: docsByRow.get(rowKey(l)) || [],
      })),
      documents: docOut,
    });
  } catch (e) {
    next(e);
  }
});

// POST /api/soa/:id/documents — supporting documents, many files at once; sorted and matched automatically
router.post("/:id/documents", uploadMany, handleSupportingUpload);

// POST /api/soa/:id/attach-batch — attach a scan that had no SOA of its own (supporting docs only)
router.post("/:id/attach-batch", attachBatch);

// DELETE /api/soa/:id — SOA + claim lines + documents; scans that belong only to this SOA are deleted too
router.delete("/:id", async (req, res, next) => {
  try {
    const result = await removeSoa(Number(req.params.id));
    if (!result.deleted) return res.status(404).json({ success: false, error: "SOA not found" });
    res.json({ success: true, ...result });
  } catch (e) {
    next(e);
  }
});

export default router;
