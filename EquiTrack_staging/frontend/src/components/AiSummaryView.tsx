import type { InterviewAiSummary } from "../types/application";
import { AI_RECOMMENDATION_LABELS as LABELS } from "../utils/aiSummary";

export function AiSummaryView({
  summary,
  at,
}: {
  summary: InterviewAiSummary;
  at?: string | null;
}) {
  const label = LABELS[summary.recommendation] ?? LABELS.unclear;
  return (
    <div className="ai-summary">
      <div className="ai-summary-head">
        <strong>AI summary</strong>
        <span className={`badge ${label.badge}`}>AI suggests: {label.text}</span>
      </div>
      <p>{summary.overall}</p>
      {summary.strengths.length > 0 && (
        <>
          <div className="ai-summary-label">Strengths</div>
          <ul>{summary.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </>
      )}
      {summary.concerns.length > 0 && (
        <>
          <div className="ai-summary-label">Concerns</div>
          <ul>{summary.concerns.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </>
      )}
      {summary.communication && (
        <p><span className="ai-summary-label">Communication:</span> {summary.communication}</p>
      )}
      <p className="ai-summary-reason">{summary.recommendation_reason}</p>
      <div className="ai-summary-foot">
        AI-generated from the interview notes. The interviewer makes the decision.
        {at &&
          ` · ${new Date(at).toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" })}`}
      </div>
    </div>
  );
}
