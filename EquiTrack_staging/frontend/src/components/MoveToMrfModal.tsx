import { useState, useEffect } from "react";
import { api } from "../api/client";

interface Props {
  applicationId: string;
  currentMrfId: string;
  onSuccess: (newAppId: string) => void;
  onCancel: () => void;
}

interface Mrf {
  id: string;
  mrf_number: string;
  position_name: string;
}

export function MoveToMrfModal({
  applicationId,
  currentMrfId,
  onSuccess,
  onCancel,
}: Props) {
  const [mrfs, setMrfs] = useState<Mrf[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get("/api/mrfs", { params: { status: "Approved" } })
      .then((res) => {
        setMrfs(res.data.data.filter((m: Mrf) => m.id !== currentMrfId));
      })
      .catch((err) => setError(err.message));
  }, [currentMrfId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return setError("Please select an MRF");
    setLoading(true);
    setError(null);
    try {
      const res = await api.post(`/api/applications/${applicationId}/move`, {
        mrf_id: selected,
      });
      onSuccess(res.data.data.id);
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
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
    >
      <div
        className="card"
        style={{
          width: "100%",
          maxWidth: 420,
          padding: 24,
          background: "#fff",
          borderRadius: 8,
          boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
        }}
      >
        <h2 className="card-title-text mb-4">Move to another MRF</h2>

        {error && (
          <div
            style={{
              background: "#fef2f2",
              color: "#991b1b",
              padding: "8px 12px",
              borderRadius: 6,
              marginBottom: 16,
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-4">
            <label className="form-label">Select MRF</label>
            <select
              className="form-input"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              required
            >
              <option value="">— Choose an MRF —</option>
              {mrfs.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.mrf_number} - {m.position_name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
            <button
              type="button"
              className="btn-outline"
              onClick={onCancel}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={loading || !selected}
            >
              {loading ? "Moving..." : "Move Applicant"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
