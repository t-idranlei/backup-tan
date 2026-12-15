import prisma from "../db.js";
import { nameScore } from "../utils/names.js";
import { toDate } from "../utils/dates.js";

export { nameScore };

const MATCHED_AT = 0.75; // sigurado: auto-link
const REVIEW_AT = 0.45; // malapit: i-link pero ipa-check sa tao
const MIN_LEAD = 0.1; // kapag dalawang row halos pareho ang score, ipa-check

const sameDay = (a, b) => a && b && new Date(a).toISOString().slice(0, 10) === new Date(b).toISOString().slice(0, 10);
const close = (a, b) => a !== null && a !== undefined && b !== null && b !== undefined && Math.abs(Number(a) - Number(b)) < 1;

/** Score a document against one SOA row (all claim lines of that row). */
function scoreRow(doc, row) {
  const signals = [];
  const ns = nameScore(doc.patientName, row.patientName);
  if (ns !== null) signals.push([0.6, ns]);
  if (doc.amount !== null && doc.amount !== undefined) {
    // LOE limit = row total (HB + PF); charge slip total = HB part o row total
    const amounts = [row.rowTotal, ...row.lines.map((l) => l.amountDue)];
    signals.push([0.25, amounts.some((a) => close(doc.amount, a)) ? 1 : 0]);
  }
  if (doc.admissionDate && row.admissionDate) signals.push([0.15, sameDay(doc.admissionDate, row.admissionDate) ? 1 : 0]);
  if (!signals.length || ns === null) return 0;
  const weight = signals.reduce((s, [w]) => s + w, 0);
  return signals.reduce((s, [w, v]) => s + w * v, 0) / weight;
}

/** Group claim lines back into their SOA rows (HB + PF of one row). */
function toRows(lines) {
  const rows = new Map();
  for (const l of lines) {
    const key = `${l.soaId}:${l.batchId}:${l.sourceRowNo ?? l.id}`;
    if (!rows.has(key)) rows.set(key, { key, patientName: l.patientName, admissionDate: l.admissionDate, rowTotal: l.rowTotal ?? l.amountDue, lines: [] });
    rows.get(key).lines.push(l);
  }
  return [...rows.values()];
}

// Saan ikakabit sa row: LOE at charge slip sa HB line (kung meron), kung wala sa unang line
function lineForDoc(doc, row) {
  const hb = row.lines.find((l) => /_HB$/.test(l.claimType || ""));
  const pf = row.lines.find((l) => /_PF$/.test(l.claimType || ""));
  if (doc.docType === "CHARGE_SLIP" && pf && close(doc.amount, pf.amountDue) && !close(doc.amount, hb?.amountDue)) return pf;
  return hb || row.lines[0];
}

/**
 * Decide which claim line a document belongs to.
 * Returns { invoiceLineId, soaId, matchScore, status }.
 */
export function matchDocument(doc, lines) {
  if (doc.docType === "RECEIPT") {
    // Resibo = bayad sa buong SOA, hindi sa isang line
    return { invoiceLineId: null, soaId: lines[0]?.soaId ?? null, matchScore: null, status: "SOA_LEVEL" };
  }
  const ranked = toRows(lines)
    .map((row) => ({ row, score: scoreRow(doc, row) }))
    .sort((a, b) => b.score - a.score);
  const [best, second] = ranked;
  if (!best || best.score < REVIEW_AT) {
    return { invoiceLineId: null, soaId: lines[0]?.soaId ?? null, matchScore: best?.score ?? null, status: "UNASSIGNED" };
  }
  const line = lineForDoc(doc, best.row);
  const clear = best.score >= MATCHED_AT && (!second || best.score - second.score >= MIN_LEAD);
  return { invoiceLineId: line.id, soaId: line.soaId, matchScore: Math.round(best.score * 100) / 100, status: clear ? "MATCHED" : "NEEDS_REVIEW" };
}


/**
 * Save documents read from a scan and link each one to its claim line.
 * docs: output of readDocuments(); lines: candidate InvoiceLine rows.
 */
export async function saveDocuments({ docs, lines, batch, fallbackSoaId, source }) {
  const created = [];
  for (const doc of docs) {
    const match = doc.docType === "OTHER" ? { invoiceLineId: null, soaId: fallbackSoaId, matchScore: null, status: "UNASSIGNED" } : matchDocument(doc, lines);
    const pageFrom = Math.min(...doc.pageNos);
    const pageTo = Math.max(...doc.pageNos);
    created.push(
      await prisma.lineDocument.create({
        data: {
          invoiceLineId: match.invoiceLineId,
          soaId: match.soaId ?? fallbackSoaId ?? null,
          batchId: batch.id,
          pageFrom,
          pageTo,
          docType: doc.docType,
          fileName: `${batch.fileName} · p.${pageFrom}${pageTo !== pageFrom ? `–${pageTo}` : ""}`,
          filePath: batch.filePath,
          loeNumber: doc.refNo ?? null,
          patientName: doc.patientName ?? null,
          amount: doc.amount ?? null,
          docDate: toDate(doc.docDate),
          extracted: doc,
          matchScore: match.matchScore,
          source,
          status: doc.error ? "FLAGGED" : match.status,
        },
      })
    );
  }
  return created;
}

/**
 * Scan na walang sariling SOA (LOE + bill summary + charge slips lang): hanapin ang SOA
 * kung saan nandoon na ang pasyente ng mga documents. Returns { soaId, soaNumber } o null kung wala / hindi sigurado.
 */
export async function findSoaForDocuments(docs) {
  const names = [...new Set(docs.filter((d) => ["LOE", "CHARGE_SLIP"].includes(d.docType) && d.patientName).map((d) => d.patientName))];
  if (!names.length) return null;

  // Kandidato: lines na may parehong apelyido (unang salita bago ang comma)
  const surnames = [...new Set(names.map((n) => n.split(/[,\s]/)[0]).filter((s) => s.length > 1))];
  const lines = await prisma.invoiceLine.findMany({
    where: { OR: surnames.map((s) => ({ patientName: { contains: s } })) },
    select: { soaId: true, patientName: true, rowTotal: true, amountDue: true, soa: { select: { soaNumber: true, createdAt: true } } },
  });

  const bySoa = new Map();
  for (const doc of docs) {
    if (!doc.patientName) continue;
    for (const l of lines) {
      if ((nameScore(doc.patientName, l.patientName) ?? 0) < MATCHED_AT) continue;
      const s = bySoa.get(l.soaId) || { soaId: l.soaId, soaNumber: l.soa.soaNumber, createdAt: l.soa.createdAt, docs: new Set(), amountHits: 0 };
      s.docs.add(doc);
      if (close(doc.amount, l.rowTotal) || close(doc.amount, l.amountDue)) s.amountHits++;
      bySoa.set(l.soaId, s);
    }
  }
  const ranked = [...bySoa.values()].sort((a, b) => b.docs.size - a.docs.size || b.amountHits - a.amountHits || b.createdAt - a.createdAt);
  const [best, second] = ranked;
  if (!best) return null;
  // Dalawang SOA na pareho ang lakas (hal. parehong pasyente sa dalawang SOA) = ipapili sa user
  if (second && second.docs.size === best.docs.size && second.amountHits === best.amountHits) return null;
  return { soaId: best.soaId, soaNumber: best.soaNumber };
}

/** Re-run matching for documents of these SOAs that have no claim line (e.g. after a re-upload). */
export async function rematchUnassigned(soaIds) {
  for (const soaId of soaIds) {
    const [docs, lines] = await Promise.all([
      prisma.lineDocument.findMany({ where: { soaId, invoiceLineId: null, status: { in: ["UNASSIGNED", "NEEDS_REVIEW"] }, docType: { in: ["LOE", "CHARGE_SLIP"] } } }),
      prisma.invoiceLine.findMany({ where: { soaId } }),
    ]);
    for (const d of docs) {
      const ex = d.extracted || {};
      const m = matchDocument({ docType: d.docType, patientName: d.patientName, amount: d.amount === null ? null : Number(d.amount), admissionDate: ex.admissionDate }, lines);
      if (m.invoiceLineId) {
        await prisma.lineDocument.update({ where: { id: d.id }, data: { invoiceLineId: m.invoiceLineId, matchScore: m.matchScore, status: m.status } });
      }
    }
  }
}
