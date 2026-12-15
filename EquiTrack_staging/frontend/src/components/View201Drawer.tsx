import { useState } from "react";
import { api, openFile } from "../api/client";
import { type Document201 } from "../api/documents";

interface Props {
  document: Document201;
  onClose: () => void;
  onUpdate: () => void;
}

export function View201Drawer({ document, onClose, onUpdate }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAction = async (status: "verified" | "rejected") => {
    setLoading(true);
    setError(null);
    try {
      await api.patch(`/api/documents/${document.id}`, { status });
      onUpdate();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: "fixed", top: 0, right: 0, bottom: 0, width: 400,
      background: "#fff", boxShadow: "-4px 0 16px rgba(0,0,0,0.15)",
      display: "flex", flexDirection: "column", zIndex: 100,
    }}>
      {/* Header */}
      <div style={{
        padding: "16px 24px", borderBottom: "1px solid #e2e8f0",
        display: "flex", justifyContent: "space-between", alignItems: "center",
      }}>
        <h2 style={{ fontSize: 16, fontWeight: 600 }}>
          {document.document_type?.name || "Document"}
        </h2>
        <button onClick={onClose} style={{
          background: "transparent", border: "none", fontSize: 20, cursor: "pointer",
        }}>×</button>
      </div>

      {/* Body */}
      <div style={{ flex: 1, padding: 24, overflow: "auto" }}>
        {error && <div className="error-msg mb-4">{error}</div>}

        <div className="form-group mb-4">
          <label className="form-label">Status</label>
          <div>
            <span className={`badge ${
              document.status === "verified" ? "badge-green" :
              document.status === "received" ? "badge-yellow" :
              document.status === "rejected" ? "badge-red" : "badge-yellow"
            }`}>
              {document.status}
            </span>
          </div>
        </div>

        {document.id_number && (
          <div className="form-group mb-4">
            <label className="form-label">ID Number</label>
            <div>{document.id_number}</div>
          </div>
        )}

        {document.valid_until && (
          <div className="form-group mb-4">
            <label className="form-label">Valid Until</label>
            <div>{document.valid_until}</div>
          </div>
        )}

        <div className="form-group mb-4">
          <label className="form-label">File</label>
          {document.file_path ? (
            <button
              className="btn-outline"
              onClick={() => openFile(document.file_path!).catch((e) => alert(e.message))}
            >
              Open File ↗
            </button>
          ) : (
            <p className="text-sm text-muted">No file uploaded.</p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div style={{
        padding: "16px 24px", borderTop: "1px solid #e2e8f0",
        display: "flex", justifyContent: "flex-end", gap: 12,
      }}>
        <button className="btn-outline" onClick={onClose} disabled={loading}>
          Cancel
        </button>
        {document.status === "received" && (
          <>
            <button
              className="btn-outline"
              onClick={() => handleAction("rejected")}
              disabled={loading}
              style={{ color: "#dc2626", borderColor: "#dc2626" }}
            >
              Reject
            </button>
            <button
              className="btn-primary"
              onClick={() => handleAction("verified")}
              disabled={loading}
            >
              {loading ? "Saving..." : "Verify"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}