import { useEffect, useState } from "react";
import { Minus, NotebookPen, X } from "lucide-react";
import { api, extractError } from "../api/client";
import type { InterviewAiSummary } from "../types/application";
import { AiSummaryView } from "./AiSummaryView";
import { aiSummaryToText } from "../utils/aiSummary";

export type RemarksTarget = {
  interviewId: string;
  interviewType: "initial" | "final";
  applicantName: string;
  scheduledAt: string | null;
  verdict: "pending" | "passed" | "not_passed";
  remarks: string | null;
  aiSummary?: InterviewAiSummary | null;
  aiSummaryAt?: string | null;
};

// Pages listen for this and reload, so the board / record shows the new remarks.
export const INTERVIEW_UPDATED_EVENT = "equitrack:interview-updated";

const draftKey = (id: string) => `equitrack:remarks-draft:${id}`;

const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "medium",
    timeStyle: "short",
  });

export function FloatingRemarksPanel({
  target,
  onClose,
}: {
  target: RemarksTarget;
  onClose: () => void;
}) {
  const { interviewId } = target;
  const [baseline, setBaseline] = useState({
    remarks: target.remarks ?? "",
    verdict: target.verdict,
  });
  const [draftRestored] = useState(
    () => localStorage.getItem(draftKey(interviewId)) !== null,
  );
  const [remarks, setRemarks] = useState(
    () => localStorage.getItem(draftKey(interviewId)) ?? target.remarks ?? "",
  );
  const [verdict, setVerdict] = useState(target.verdict);
  const [minimized, setMinimized] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  // Card 25: AI summary from pasted notes or a transcript (the pasted text is not stored).
  const [aiOpen, setAiOpen] = useState(false);
  const [aiNotes, setAiNotes] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState(target.aiSummary ?? null);
  const [aiSummaryAt, setAiSummaryAt] = useState(target.aiSummaryAt ?? null);

  const summarize = async () => {
    if (aiBusy || aiNotes.trim().length < 30) return;
    setAiBusy(true);
    setAiError(null);
    try {
      const res = await api.post(`/api/applications/interviews/${interviewId}/summarize`, {
        notes: aiNotes,
      });
      setAiSummary(res.data.data.ai_summary);
      setAiSummaryAt(res.data.data.ai_summary_at);
      setAiNotes("");
      window.dispatchEvent(new CustomEvent(INTERVIEW_UPDATED_EVENT, { detail: { interviewId } }));
    } catch (err) {
      setAiError(extractError(err));
    } finally {
      setAiBusy(false);
    }
  };

  const addSummaryToRemarks = () => {
    if (!aiSummary) return;
    const text = aiSummaryToText(aiSummary);
    setRemarks((r) => (r.trim() ? `${r.trimEnd()}\n\n${text}` : text));
  };

  const dirty = remarks !== baseline.remarks || verdict !== baseline.verdict;

  // Keep unsaved remarks on this computer, so a refresh or a closed panel loses nothing.
  useEffect(() => {
    const t = setTimeout(() => {
      if (remarks === baseline.remarks) localStorage.removeItem(draftKey(interviewId));
      else localStorage.setItem(draftKey(interviewId), remarks);
    }, 400);
    return () => clearTimeout(t);
  }, [remarks, baseline.remarks, interviewId]);

  const save = async () => {
    if (!dirty || saving) return;
    setSaving(true);
    setError(null);
    try {
      if (verdict !== baseline.verdict) {
        await api.patch(`/api/applications/interviews/${interviewId}/verdict`, { verdict, remarks });
      } else {
        await api.patch(`/api/applications/interviews/${interviewId}/remarks`, { remarks });
      }
      const clean = remarks.trim();
      localStorage.removeItem(draftKey(interviewId));
      setRemarks(clean);
      setBaseline({ remarks: clean, verdict });
      setSavedAt(new Date());
      window.dispatchEvent(new CustomEvent(INTERVIEW_UPDATED_EVENT, { detail: { interviewId } }));
    } catch (err) {
      setError(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  const close = () => {
    if (
      dirty &&
      !confirm("Close without saving? Your remarks stay as a draft on this computer.")
    )
      return;
    onClose();
  };

  const typeLabel = target.interviewType === "initial" ? "Initial" : "Final";

  if (minimized) {
    return (
      <button
        type="button"
        className="remarks-pill"
        onClick={() => setMinimized(false)}
        title="Open interview remarks"
      >
        <NotebookPen size={16} />
        <span>Remarks · {target.applicantName}</span>
        {dirty && <span className="remarks-pill-dot" aria-label="Unsaved changes" />}
      </button>
    );
  }

  return (
    <section
      className="remarks-panel"
      role="dialog"
      aria-label={`${typeLabel} interview remarks for ${target.applicantName}`}
    >
      <header className="remarks-panel-header">
        <div>
          <div className="remarks-panel-title">{typeLabel} interview remarks</div>
          <div className="remarks-panel-sub">
            {target.applicantName}
            {target.scheduledAt && ` · ${formatWhen(target.scheduledAt)}`}
          </div>
        </div>
        <div className="remarks-panel-icons">
          <button type="button" onClick={() => setMinimized(true)} aria-label="Minimize" title="Minimize (Esc)">
            <Minus size={16} />
          </button>
          <button type="button" onClick={close} aria-label="Close" title="Close">
            <X size={16} />
          </button>
        </div>
      </header>

      {draftRestored && baseline.remarks !== remarks && (
        <div className="remarks-panel-note">Restored your unsaved draft.</div>
      )}
      {error && <div className="remarks-panel-error">{error}</div>}

      <textarea
        className="form-input remarks-panel-text"
        rows={8}
        autoFocus
        maxLength={5000}
        placeholder="Communication, attitude, strengths, concerns..."
        value={remarks}
        onChange={(e) => setRemarks(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            save();
          } else if (e.key === "Escape") {
            setMinimized(true);
          }
        }}
      />

      <div className="remarks-panel-footer">
        <label className="remarks-panel-verdict">
          Verdict
          <select
            className="form-input"
            value={verdict}
            onChange={(e) => setVerdict(e.target.value as RemarksTarget["verdict"])}
          >
            <option value="pending">Pending</option>
            <option value="passed">Passed</option>
            <option value="not_passed">Not Passed</option>
          </select>
        </label>
        <span className="remarks-panel-status" aria-live="polite">
          {saving
            ? "Saving..."
            : dirty
              ? "Not saved yet"
              : savedAt
                ? `Saved ${savedAt.toLocaleTimeString("en-PH", { timeZone: "Asia/Manila", timeStyle: "short" })}`
                : ""}
        </span>
        <button type="button" className="btn-primary" onClick={save} disabled={!dirty || saving}>
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
      <div className="remarks-panel-hint">Ctrl+Enter to save · Esc to minimize</div>

      <div className="remarks-ai">
        <button
          type="button"
          className="btn-xs btn-outline"
          onClick={() => setAiOpen((o) => !o)}
          aria-expanded={aiOpen}
        >
          {aiOpen ? "Hide AI summary" : aiSummary ? "AI summary" : "Summarize notes with AI"}
        </button>

        {aiOpen && (
          <div className="remarks-ai-body">
            {aiSummary && (
              <>
                <AiSummaryView summary={aiSummary} at={aiSummaryAt} />
                <button type="button" className="btn-xs btn-outline" onClick={addSummaryToRemarks}>
                  Add to remarks
                </button>
              </>
            )}
            <label className="form-label" htmlFor={`ai-notes-${interviewId}`}>
              {aiSummary ? "Summarize again from new notes" : "Paste the transcript or your interview notes"}
            </label>
            <textarea
              id={`ai-notes-${interviewId}`}
              className="form-input"
              rows={5}
              maxLength={50000}
              placeholder="Paste here. The pasted text is sent to the AI and not stored; only the summary is saved."
              value={aiNotes}
              onChange={(e) => setAiNotes(e.target.value)}
            />
            {aiError && <div className="remarks-panel-error">{aiError}</div>}
            <button
              type="button"
              className="btn-primary"
              onClick={summarize}
              disabled={aiBusy || aiNotes.trim().length < 30}
            >
              {aiBusy ? "Summarizing..." : "Summarize"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
