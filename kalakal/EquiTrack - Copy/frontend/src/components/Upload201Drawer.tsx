import { useState } from "react";
import { uploadDocument } from "../api/documents";

interface Upload201DrawerProps {
  documentId: string;
  documentName: string;
  requiresValidUntil: boolean;
  onUpload: () => void;
  onClose: () => void;
}

export function Upload201Drawer({
  documentId,
  documentName,
  requiresValidUntil,
  onUpload,
  onClose,
}: Upload201DrawerProps) {
  const [file, setFile] = useState<File | null>(null);
  const [idNumber, setIdNumber] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [originalSeen, setOriginalSeen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Please select a file");
      return;
    }
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);
    if (idNumber) formData.append("id_number", idNumber);
    if (validUntil) formData.append("valid_until", validUntil);
    formData.append("original_seen", String(originalSeen));

    try {
      await uploadDocument(documentId, formData);
      onUpload();
    } catch (err: any) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h2>Upload {documentName}</h2>
          <button className="drawer-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="drawer-body">
          <label>
            <span>File (PDF, JPG, PNG · max 25MB)</span>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>

          <label>
            <span>ID Number</span>
            <input
              type="text"
              value={idNumber}
              onChange={(e) => setIdNumber(e.target.value)}
              placeholder="Optional"
            />
          </label>

          {requiresValidUntil && (
            <label>
              <span>Valid until</span>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
              />
            </label>
          )}

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={originalSeen}
              onChange={(e) => setOriginalSeen(e.target.checked)}
            />
            <span>Original seen by Recruitment</span>
          </label>

          {error && <div className="error-msg">{error}</div>}

          <div className="drawer-footer">
            <button
              type="button"
              className="btn-outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={loading || !file}
            >
              {loading ? "Uploading..." : "Upload"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}