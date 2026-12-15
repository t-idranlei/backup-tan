import type { InterviewAiSummary } from "../types/application";

export const AI_RECOMMENDATION_LABELS: Record<InterviewAiSummary["recommendation"], { text: string; badge: string }> = {
  proceed: { text: "Proceed", badge: "badge-green" },
  hold: { text: "Hold", badge: "badge-yellow" },
  do_not_proceed: { text: "Do not proceed", badge: "badge-red" },
  unclear: { text: "Unclear", badge: "badge-yellow" },
};

// Plain text for the remarks box ("Add to remarks").
export function aiSummaryToText(s: InterviewAiSummary): string {
  const lines = [
    "AI summary (checked by the interviewer):",
    s.overall,
    s.strengths.length ? `Strengths: ${s.strengths.join("; ")}` : "",
    s.concerns.length ? `Concerns: ${s.concerns.join("; ")}` : "",
    s.communication ? `Communication: ${s.communication}` : "",
    `AI suggestion: ${AI_RECOMMENDATION_LABELS[s.recommendation].text}. ${s.recommendation_reason}`,
  ];
  return lines.filter(Boolean).join("\n");
}
