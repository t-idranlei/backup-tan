import { round2 } from "./ocr.service.js";

export const CLAIM_LABEL = { IP_HB: "IP HB", OP_HB: "OP HB", IP_PF: "IP PF", OP_PF: "OP PF" };

const isPfLabel = (label) => /\b(pf|prof(essional)?\s*fee|doctor)/i.test(label || "");
const isHbLabel = (label) => /\b(hosp(ital)?\s*bill|hb)\b/i.test(label || "");

/**
 * IP o OP para sa buong statement. Kapag hindi nasabi ng AI, tingnan ang title at ang mga row:
 * may discharge date = inpatient.
 */
export function resolvePatientType(statement) {
  if (statement.patientType) return { value: statement.patientType, guessed: false };
  if (/in[\s-]?patient/i.test(statement.title || "")) return { value: "IP", guessed: false };
  if (/out[\s-]?patient/i.test(statement.title || "")) return { value: "OP", guessed: false };
  const withDischarge = statement.rows.filter((r) => r.dischargeDate).length;
  return { value: withDischarge > statement.rows.length / 2 ? "IP" : "OP", guessed: true };
}

/** HB, PF o HB_PF para sa buong statement, cross-checked against the columns. */
export function resolveBillType(statement) {
  const cols = statement.columns || [];
  const hasPfCol = cols.some(isPfLabel) || statement.rows.some((r) => r.pfBill !== null);
  const hasHbCol = cols.some(isHbLabel) || statement.rows.some((r) => r.hospBill !== null);
  if (statement.billType === "PF" && !hasHbCol) return "PF";
  if (hasPfCol && (hasHbCol || statement.billType !== "PF")) {
    // May PF column pero puro HB charges din (hal. Exam/Supplies + PFAmount) = HB_PF
    const otherMoney = cols.filter((c) => !isPfLabel(c) && !/total|net|amount due|guaranteed/i.test(c));
    if (hasHbCol || otherMoney.length) return "HB_PF";
    return "PF";
  }
  return statement.billType === "PF" ? "PF" : "HB";
}

/**
 * Isang SOA row → isa o dalawang claim lines (HB at/o PF).
 * - HB_PF statements: hiwalay ang HB at PF; walang line para sa ₱0.00 na part.
 * - Kapag hindi tugma ang HB + PF sa row total, HB = total − PF (para tugma pa rin ang SOA total) at naka-flag.
 */
export function toClaimLines(statement) {
  const patientType = resolvePatientType(statement);
  const billType = resolveBillType(statement);
  const claimLines = [];

  for (const row of statement.rows) {
    const total = row.amountDue ?? 0;
    const flags = [];
    if (patientType.guessed) flags.push("Inpatient/outpatient not printed on the SOA — guessed from the dates");

    let parts;
    if (billType === "PF") {
      parts = [{ kind: "PF", amount: row.pfBill ?? total }];
    } else if (billType === "HB") {
      parts = [{ kind: "HB", amount: row.hospBill ?? total }];
    } else {
      const pf = row.pfBill ?? 0;
      let hb = row.hospBill ?? round2(total - pf);
      if (row.hospBill !== null && Math.abs(round2(row.hospBill + pf) - total) >= 0.01) {
        flags.push(`Hosp bill ${row.hospBill.toFixed(2)} + PF ${pf.toFixed(2)} ≠ row total ${total.toFixed(2)}`);
        hb = round2(total - pf);
      }
      parts = [
        { kind: "HB", amount: hb },
        { kind: "PF", amount: pf },
      ].filter((p) => Math.abs(p.amount) >= 0.01);
      if (!parts.length) parts = [{ kind: "HB", amount: total }];
    }

    for (const part of parts) {
      const claimType = `${patientType.value}_${part.kind}`;
      claimLines.push({
        ...row,
        sourceRowNo: row.rowNo,
        claimType,
        lineType: CLAIM_LABEL[claimType],
        rowTotal: total,
        amountDue: round2(part.amount),
        flags,
      });
    }
  }

  claimLines.forEach((l, i) => (l.lineNo = i + 1));
  // Bill type ng SOA = kung anong lines talaga ang lumabas (hal. may PF column pero puro 0.00 = HB lang)
  const hasHb = claimLines.some((l) => l.claimType.endsWith("_HB"));
  const hasPf = claimLines.some((l) => l.claimType.endsWith("_PF"));
  const actualBillType = hasHb && hasPf ? "HB_PF" : hasPf ? "PF" : hasHb ? "HB" : billType;
  return { claimLines, patientType: patientType.value, billType: actualBillType };
}
