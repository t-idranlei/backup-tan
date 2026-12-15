export type ApplicationStage =
  | "pooled"
  | "initial_interview"
  | "final_interview"
  | "job_offer"
  | "ready_to_endorse"
  | "endorsed"
  | "hired";

export interface Applicant {
  id: string;
  first_name: string;
  last_name: string;
  mobile: string;
  email?: string;
  source?: string;
  city?: string;
  applicant_number?: string;
  on_file_since: string;
  cv_file_path?: string | null; // relative to the API origin, e.g. uploads/Juan_Cruz_1a2b3c4d/cv-….pdf
  cv_original_name?: string | null;
}

export interface Interview {
  id: string;
  application_id: string;
  type: "initial" | "final";
  scheduled_at: string | null;
  interviewer: string | null;
  mode: "onsite" | "online";
  meeting_link: string | null;
  result: "pending" | "passed" | "not_passed";
  notes: string | null;
  remarks: string | null;
  decided_at: string | null;
  ai_summary?: InterviewAiSummary | null;
  ai_summary_at?: string | null;
}

// Card 25: AI summary of the interview notes. Only a suggestion.
export interface InterviewAiSummary {
  overall: string;
  strengths: string[];
  concerns: string[];
  communication: string;
  recommendation: "proceed" | "hold" | "do_not_proceed" | "unclear";
  recommendation_reason: string;
  model?: string;
}

export interface JobOffer {
  id: string;
  application_id: string;
  basic_pay: string | null;
  rice_allowance: string | null;
  transport_allowance: string | null;
  contract_type: string | null;
  contract_duration_months: number | null;
  sent_at: string | null;
  accepted_at: string | null;
  declined_at: string | null;
}

export interface Application {
  id: string;
  stage: ApplicationStage;
  outcome:
    | "active"
    | "withdrawn"
    | "not_passed"
    | "declined"
    | "moved"
    | "reserve";
  applicant: Applicant;

  mrf_id: string;
  mrf?: {
    id: string;
    mrf_number: string;
    position_name: string;
    requested_headcount: number;
    passed_final_count: number;
    site?: { name: string; code: string };
  };

  // Timeline & relations
  created_at: string;
  stage_entered_at: string;
  counts_toward_mrf: boolean;
  interviews?: Interview[];
  job_offer?: JobOffer | null;
  documents?: { status: "missing" | "received" | "verified" | "rejected" }[];
}
