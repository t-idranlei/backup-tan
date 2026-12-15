// frontend/src/api/dashboard.ts
import { api } from "./client";

export interface LackingDoc {
  id: string;
  name: string;
  reason: "missing" | "rejected" | "expired" | "unverified";
  valid_until?: string;
}

export interface EndorsedRow {
  application_id: string;
  applicant_name: string;
  applicant_number: string | null;
  mobile: string | null;
  stage: "endorsed" | "hired";
  mrf: { id: string; mrf_number: string; position_name: string } | null;
  site_code: string | null;
  endorsed_at: string;
  batch_start: string | null;
  trainer: string | null;
  training_outcome: "pending" | "passed" | "failed" | "dropped" | "awol" | null;
  docs: { total: number; verified: number; received: number };
  lacking: LackingDoc[];
}

export interface EndorsedSummary {
  endorsed: number;
  lacking: number;
  missing_docs: number;
  expired_docs: number;
  unverified_docs: number;
}

export async function getEndorsedDashboard(): Promise<{
  summary: EndorsedSummary;
  rows: EndorsedRow[];
}> {
  const { data } = await api.get<{
    data: { summary: EndorsedSummary; rows: EndorsedRow[] };
  }>("/api/dashboard/endorsed");
  return data.data;
}
