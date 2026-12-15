import { useState } from "react";
import { api, extractError } from "../api/client";

interface Props {
  interviewId: string;
  interviewType: "initial" | "final";
  currentVerdict: string;
  currentRemarks: string | null;
  onClose: () => void;
  onUpdate: () => void;
}

export function InterviewVerdictModal({
  interviewId,
  interviewType,
  currentVerdict,
  currentRemarks,
  onClose,
  onUpdate,
}: Props) {
  const [verdict, setVerdict] = useState(currentVerdict || "pending");
  const [remarks, setRemarks] = useState(currentRemarks || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.patch(`/api/applications/interviews/${interviewId}/verdict`, {
        verdict,
        remarks,
      });
      onUpdate();
      onClose();
    } catch (err: any) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
      <div className="card" style={{ maxWidth: 460, width: "90%", padding: 24 }}>
        <h2 className="card-title-text mb-4">
          {interviewType === "initial" ? "Initial" : "Final"} Interview Verdict
        </h2>

        {error && (
          <div style={{ background: "#fef2f2", color: "#991b1b", padding: "8px 12px", borderRadius: 6, marginBottom: 16, fontSize: 13 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-4">
            <label className="form-label">Verdict</label>
            <select className="form-input" value={verdict} onChange={(e) => setVerdict(e.target.value)}>
              <option value="pending">Pending</option>
              <option value="passed">Passed</option>
              <option value="not_passed">Not Passed</option>
            </select>
          </div>

          <div className="form-group mb-4">
            <label className="form-label">Remarks</label>
            <textarea
              className="form-input"
              rows={4}
              placeholder="Notes about the interview..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
            <button type="button" className="btn-outline" onClick={onClose} disabled={loading}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Saving..." : "Save Verdict"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}