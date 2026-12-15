import prisma from "../db.js";

const round2 = (n) => Math.round(n * 100) / 100;
const has = (v) => v !== null && v !== undefined;

/**
 * Per-line checks na kayang i-verify nang walang ibang dokumento.
 * Returns a list of problems (empty = OK).
 */
export function lineIssues(line) {
  const issues = [];
  const amount = has(line.amountDue) ? Number(line.amountDue) : null;
  if (!line.patientName) issues.push("Patient name not read");
  if (amount === null || amount === 0) issues.push("Amount not read");
  if (!line.claimType) issues.push("Claim type (IP/OP, HB/PF) unknown");
  // Flags set when the SOA row was split into HB / PF lines
  for (const f of line.rawJson?.flags || []) issues.push(f);
  // Breakdown columns should add up to the row's final amount
  const parts = (line.breakdown || []).filter((c) => has(c.amount));
  const total = has(line.rowTotal) ? Number(line.rowTotal) : amount;
  if (parts.length > 1 && total !== null) {
    const last = parts[parts.length - 1];
    const isTotalCol = /total|net|due|guaranteed/i.test(last.label) && Math.abs(Number(last.amount) - total) < 0.01;
    const components = isTotalCol ? parts.slice(0, -1) : parts;
    const sum = round2(components.reduce((s, c) => s + Number(c.amount), 0));
    if (components.length > 1 && Math.abs(sum - total) >= 0.01 && !components.some((c) => /total|net|due/i.test(c.label))) {
      issues.push(`Breakdown adds up to ${sum.toFixed(2)}, row total is ${total.toFixed(2)}`);
    }
  }
  if (!line.bbox) issues.push("Not located on the scan");
  return issues;
}

/**
 * Ilang lines ang kailangang i-check: may sariling issue, o kulang ang page ng LOE / charge slip
 * ng SOA row nila (HB at PF lines ng iisang row = parehong documents).
 * docs: [{ invoiceLineId, extracted }]
 */
export function countLinesToCheck(lines, docs) {
  const rowKey = (l) => `${l.batchId}:${l.sourceRowNo ?? `line${l.id}`}`;
  const lineById = new Map(lines.map((l) => [l.id, l]));
  const incompleteRows = new Set(
    docs
      .filter((d) => d.extracted?.missingPages?.length && lineById.has(d.invoiceLineId))
      .map((d) => rowKey(lineById.get(d.invoiceLineId))),
  );
  return lines.filter((l) => lineIssues(l).length > 0 || incompleteRows.has(rowKey(l))).length;
}

export async function reconcileSoa(soaId) {
  const [soa, lines, documentsCount, lineDocs] = await Promise.all([
    prisma.soa.findUnique({ where: { id: soaId } }),
    prisma.invoiceLine.findMany({ where: { soaId } }),
    prisma.lineDocument.count({ where: { OR: [{ soaId }, { invoiceLine: { soaId } }] } }),
    prisma.lineDocument.findMany({ where: { invoiceLine: { soaId } }, select: { invoiceLineId: true, extracted: true } }),
  ]);
  if (!soa) return null;

  const linesTotal = round2(lines.reduce((s, l) => s + Number(l.amountDue), 0));
  const totalsMatch = Math.abs(linesTotal - Number(soa.soaTotal)) < 0.01;
  const linesToCheck = countLinesToCheck(lines, lineDocs);

  let status = "CHECKS_PASSED";
  if (!totalsMatch || lines.length === 0) status = "WITH_PROBLEMS";
  else if (linesToCheck > 0) status = "NEEDS_CHECKING";

  return prisma.soa.update({
    where: { id: soaId },
    data: { linesTotal, invoiceLines: lines.length, linesToCheck, documentsCount, status },
  });
}
