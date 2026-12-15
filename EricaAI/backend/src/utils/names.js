// Pag-compare ng pangalan ng tao (pasyente, signatory) — walang database, para magamit kahit saan

const SUFFIXES = new Set(["JR", "SR", "II", "III", "IV", "MA"]);

export function nameTokens(name) {
  return (name || "")
    .toUpperCase()
    .replace(/[^A-Z ,]/g, " ")
    .split(/[\s,]+/)
    .filter((t) => t.length > 1 && !SUFFIXES.has(t));
}

const surname = (name) => (name || "").split(",")[0].toUpperCase().replace(/[^A-Z]/g, "");

/** 0..1 — "BACAOCO, GERARDO" vs "BACAOCO, GERARDO ORTEGA" = 1. null kapag walang pangalan. */
export function nameScore(a, b) {
  const ta = new Set(nameTokens(a));
  const tb = new Set(nameTokens(b));
  if (!ta.size || !tb.size) return null;
  const common = [...ta].filter((t) => tb.has(t)).length;
  let score = common / Math.min(ta.size, tb.size);
  if (a.includes(",") && b.includes(",") && surname(a) && surname(b) && surname(a) !== surname(b)) score *= 0.5;
  return score;
}

/** Kapag ang "pasyente" ay isa palang signatory ng dokumento (Certified correct, Prepared by, Cashier...). */
export function isSignatory(name, signatories = []) {
  if (!name) return false;
  return signatories.some((s) => (nameScore(name, s) ?? 0) >= 0.75 && nameTokens(s).length >= 2);
}

// Pangalan ng kompanya / ospital / HMO, hindi tao
const ORG_WORDS = /\b(HEALTH\s*CARE|HEALTHCARE|CORP(ORATION)?|INC|HOSPITAL|MEDICAL\s+CENTER|INSURANCE|MAXICARE|PHILHEALTH|GUARANTOR)\b/i;
export const isOrganization = (name) => ORG_WORDS.test(name || "");
