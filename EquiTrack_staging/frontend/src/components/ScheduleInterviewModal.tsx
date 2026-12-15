import { useState, useEffect } from "react";
import { api } from "../api/client";
// import { LoaderCircle } from 'lucide-react';

interface Interviewer {
  id: string;
  full_name: string;
  role: string;
}

interface Props {
  applicationId: string;
  interviewType: "initial" | "final";
  onClose: () => void;
  onSuccess: () => void;
}

export function ScheduleInterviewModal({
  applicationId,
  interviewType,
  onClose,
  onSuccess,
}: Props) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [interviewer, setInterviewer] = useState("");
  const [mode, setMode] = useState<"onsite" | "online">("onsite");
  const [meetingLink, setMeetingLink] = useState("");
  const [interviewers, setInterviewers] = useState<Interviewer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch interviewers on mount
  useEffect(() => {
    api
      .get("/api/auth/interviewers")
      .then((res) => {
        setInterviewers(res.data.data);
        // Auto-fill with current user (from localStorage)
        const currentUser = JSON.parse(
          localStorage.getItem("equitrack.user") || "{}",
        );
        if (currentUser.first_name) {
          setInterviewer(`${currentUser.first_name} ${currentUser.last_name}`);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !time) return setError("Date and time are required");
    if (mode === "online" && !/^https:\/\/\S+$/.test(meetingLink.trim())) {
      return setError("Paste the Google Meet link (it starts with https://)");
    }

    setLoading(true);
    setError(null);
    try {
      const scheduledAt = new Date(`${date}T${time}`).toISOString();
      await api.post(`/api/applications/${applicationId}/schedule-interview`, {
        type: interviewType,
        scheduled_at: scheduledAt,
        interviewer,
        mode,
        meeting_link: mode === "online" ? meetingLink.trim() : null,
      });
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
      }}
    >
      <div
        className="card"
        style={{ width: "100%", maxWidth: 400, padding: 24 }}
      >
        <h2 className="card-title-text mb-4">
          Book {interviewType === "initial" ? "Initial" : "Final"} Interview
        </h2>

        {error && <div className="error-msg mb-4">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-3">
            <label className="form-label">Date *</label>
            <input
              type="date"
              className="form-input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div className="form-group mb-3">
            <label className="form-label">Time *</label>
            <input
              type="time"
              className="form-input"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
            />
          </div>
          <fieldset className="form-group mb-3" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="form-label" style={{ marginBottom: 6 }}>Where *</legend>
            <div style={{ display: "flex", gap: 8 }}>
              {(
                [
                  ["onsite", "Onsite"],
                  ["online", "Google Meet"],
                ] as const
              ).map(([value, label]) => (
                <label
                  key={value}
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 44,
                    padding: "0 12px",
                    border: `1px solid ${mode === value ? "#4f46e5" : "#cbd5e1"}`,
                    borderRadius: 6,
                    background: mode === value ? "#eef2ff" : "#ffffff",
                    fontWeight: mode === value ? 600 : 400,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="radio"
                    name="interview-mode"
                    value={value}
                    checked={mode === value}
                    onChange={() => setMode(value)}
                  />
                  {label}
                </label>
              ))}
            </div>
            <p className="text-sm text-muted" style={{ marginTop: 6 }}>
              {mode === "onsite"
                ? "The invite email includes the site's office address."
                : "The invite email includes this meeting link."}
            </p>
          </fieldset>
          {mode === "online" && (
            <div className="form-group mb-3">
              <label className="form-label" htmlFor="meeting-link">
                Google Meet link *
              </label>
              <input
                id="meeting-link"
                type="url"
                className="form-input"
                placeholder="https://meet.google.com/abc-defg-hij"
                value={meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
                required
              />
            </div>
          )}
          <div className="form-group mb-4">
            <label className="form-label">Interviewer</label>
            <select
              className="form-input"
              value={interviewer}
              onChange={(e) => setInterviewer(e.target.value)}
            >
              <option value="">— Select interviewer —</option>
              {interviewers.map((i) => (
                <option key={i.id} value={i.full_name}>
                  {i.full_name} ({i.role.replace("_", " ")})
                </option>
              ))}
            </select>
            {interviewers.length === 0 && (
              <p className="text-sm text-muted mt-1">Loading interviewers...</p>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
            <button
              type="button"
              className="btn-outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Booking..." : "Book Interview"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
