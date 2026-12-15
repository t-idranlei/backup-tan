export type PageKind = "SOA" | "LOE" | "CHARGE_SLIP" | "RECEIPT" | "OTHER";

export interface BBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PageRef {
  pageNo: number;
  kind: PageKind | null;
  soaNumber?: string | null;
  width?: number;
  height?: number;
  url: string;
}

export interface Batch {
  id: number;
  batchNumber: string | null;
  purpose: "SOA_PACKET" | "SUPPORTING";
  fileName: string;
  pages: number;
  status: "UPLOADED" | "EXTRACTED" | "FAILED";
  error: string | null;
  pageList: PageRef[];
}

export type ClaimType = "IP_HB" | "OP_HB" | "IP_PF" | "OP_PF";
export type DocType = "LOE" | "CHARGE_SLIP" | "RECEIPT" | "OTHER";
export type DocStatus = "PENDING" | "MATCHED" | "NEEDS_REVIEW" | "FLAGGED" | "UNASSIGNED" | "SOA_LEVEL";

export interface ChargeItem {
  date: string | null;
  description: string | null;
  qty: number | null;
  amount: number | null;
}

export interface LineDoc {
  id: number;
  invoiceLineId: number | null;
  soaId: number | null;
  batchId: number | null;
  pageFrom: number | null;
  pageTo: number | null;
  docType: DocType;
  fileName: string;
  loeNumber: string | null;
  patientName: string | null;
  amount: string | null;
  docDate: string | null;
  matchScore: number | null;
  source: "MANUAL" | "PACKET" | "UPLOAD";
  status: DocStatus;
  items: ChargeItem[];
  policyNo: string | null;
  coverage: "IP" | "OP" | null;
  grossAmount: number | null; // charge slip: total charges before deductions
  hmoAmount: number | null; // charge slip: amount guaranteed by the HMO
  hmoHospitalBill: number | null;
  hmoProfessionalFee: number | null;
  missingPages: number[]; // printed "Page X of Y" na wala sa scan (hal. [5])
  pageTotal: number | null;
}

export interface InvoiceLine {
  id: number;
  batchId: number | null;
  lineNo: number | null;
  sourceRowNo: number | null;
  claimType: ClaimType | null;
  pageNo: number | null;
  bbox: BBox | null;
  patientName: string | null;
  registryNo: string | null;
  invoiceNo: string | null;
  admissionDate: string | null;
  dischargeDate: string | null;
  department: string | null;
  doctorName: string | null;
  hospBill: string | null;
  pfBill: string | null;
  rowTotal: string | null;
  amountDue: string;
  breakdown: { label: string; amount: number | null }[] | null;
  lineType?: string | null;
  issues: string[];
  remarks?: string | null;
  documents: LineDoc[];
}

export interface SoaDetail {
  id: number;
  soaNumber: string;
  provider: string | null;
  payorHmo: string | null;
  soaDate: string | null;
  receivedStamp: string | null;
  soaTotal: string;
  linesTotal: string;
  invoiceLines: number;
  linesToCheck: number;
  documentsCount: number;
  status: "CHECKS_PASSED" | "NEEDS_CHECKING" | "WITH_PROBLEMS";
  patientType: "IP" | "OP" | null;
  billType: "HB" | "PF" | "HB_PF" | null;
  columns: string[] | null;
  controlNumber: string | null;
  batches: Batch[];
  lines: InvoiceLine[];
  documents: LineDoc[];
}

/** GET /api/batches/unattached — scan na supporting documents lang, wala pang SOA */
export interface UnattachedBatch {
  id: number;
  fileName: string;
  pages: number;
  createdAt: string;
  patients: string[];
  documents: { id: number; docType: DocType; pageFrom: number | null; pageTo: number | null; patientName: string | null }[];
}

/** One row of GET /api/soa (dashboard). */
export interface SoaListItem {
  id: number;
  soaNumber: string;
  provider: string | null;
  payorHmo: string | null;
  controlNumber: string | null;
  soaTotal: string;
  linesTotal: string;
  invoiceLines: number;
  linesToCheck: number;
  documentsCount: number;
  status: SoaDetail["status"];
  patientType: SoaDetail["patientType"];
  billType: SoaDetail["billType"];
  createdAt: string;
  batches: { id: number; batchNumber: string | null; purpose: Batch["purpose"]; fileName: string; pages: number; status: Batch["status"]; createdAt: string }[];
}

export const STATUS_LABEL: Record<SoaDetail["status"], { text: string; cls: string }> = {
  CHECKS_PASSED: { text: "Checks passed", cls: "passed" },
  NEEDS_CHECKING: { text: "Needs checking", cls: "checking" },
  WITH_PROBLEMS: { text: "With problems", cls: "problem" },
};

/** "IP · HB + PF" — maikling label ng SOA type */
export function soaTypeLabel(s: Pick<SoaDetail, "patientType" | "billType">) {
  const bill = s.billType === "HB_PF" ? "HB + PF" : s.billType;
  return [s.patientType, bill].filter(Boolean).join(" · ");
}

export const DOC_LABEL: Record<DocType, string> = {
  LOE: "LOE",
  CHARGE_SLIP: "Charge slip",
  RECEIPT: "Receipt",
  OTHER: "Other",
};

export const DOC_STATUS_LABEL: Record<DocStatus, string> = {
  PENDING: "Pending",
  MATCHED: "Matched",
  NEEDS_REVIEW: "Check match",
  FLAGGED: "Flagged",
  UNASSIGNED: "Unassigned",
  SOA_LEVEL: "Whole SOA",
};

export const BILL_TYPE_LABEL = { HB: "Hospital bill", PF: "Professional fee", HB_PF: "Hospital bill + PF" } as const;

export const pageRange = (d: Pick<LineDoc, "pageFrom" | "pageTo">) =>
  d.pageFrom === null ? "" : d.pageTo && d.pageTo !== d.pageFrom ? `p.${d.pageFrom}–${d.pageTo}` : `p.${d.pageFrom}`;

/** One page of the viewer, across every batch of the SOA. */
export interface ViewerPage extends PageRef {
  key: string;
  batchId: number;
  batchLabel: string;
}

export const pageKey = (batchId: number | null, pageNo: number | null) =>
  `${batchId ?? 0}:${pageNo ?? 1}`;

export const KIND_LABEL: Record<PageKind, string> = {
  SOA: "SOA",
  LOE: "LOE",
  CHARGE_SLIP: "Charge slip",
  RECEIPT: "Receipt",
  OTHER: "Other",
};

export function peso(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  return `₱${Number(value).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** 83 → "1:23" (para sa upload timer) */
export function formatElapsed(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function shortDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
