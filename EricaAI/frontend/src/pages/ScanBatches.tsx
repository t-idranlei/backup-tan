import { useEffect, useState, useRef } from "react";
import { formatElapsed } from "../types";
import { usePageTitle } from "../hooks/usePageTitle";

export default function ScanBatches() {
  const [files, setFiles] = useState<File[]>([]);
  const [batchNumber, setBatchNumber] = useState("");
  const [status, setStatus] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [elapsed, setElapsed] = useState(0);
  usePageTitle("Scan batches");

  // Timer habang nag-a-upload, para kita na tumatakbo pa (at hindi na ulitin ang upload)
  useEffect(() => {
    if (!isUploading) return;
    const started = Date.now();
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(t);
  }, [isUploading]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFiles = Array.from(e.dataTransfer.files);
    setFiles((prev) => [...prev, ...droppedFiles]);
  };

  const handleUpload = async () => {
    if (!files.length) return;
    setElapsed(0);
    setIsUploading(true);
    setStatus("Uploading and extracting...");

    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));
    if (batchNumber) formData.append("batchNumber", batchNumber);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data: {
        success: boolean;
        error?: string;
        batches?: {
          fileName?: string;
          extraction: boolean;
          lines?: number;
          error?: string;
          soas?: { soaNumber: string }[];
          documents?: { total: number; matched: number };
          attachedTo?: { soaId: number; soaNumber: string } | null;
          needsSoa?: boolean;
          processingMs?: number;
        }[];
      } = await res.json();
      const results = data.batches ?? [];

      if (data.success) {
        const ok = results.filter((x) => x.extraction);
        const lines = ok.reduce((s, x) => s + (x.lines ?? 0), 0);
        const soas = ok.flatMap((x) => x.soas ?? []).map((s) => s.soaNumber);
        const docs = ok.reduce((s, x) => s + (x.documents?.total ?? 0), 0);
        const matched = ok.reduce((s, x) => s + (x.documents?.matched ?? 0), 0);
        const failed = results.length - ok.length;
        // Scans na walang sariling SOA: na-attach sa existing SOA, o naghihintay na i-attach
        const attached = ok.filter((x) => x.attachedTo).map((x) => `${x.fileName} → SOA ${x.attachedTo!.soaNumber}`);
        const waiting = ok.filter((x) => x.needsSoa).map((x) => x.fileName);
        const tookMs = results.reduce((s, x) => s + (x.processingMs ?? 0), 0);
        setStatus(
          `✅ Extracted ${ok.length} file(s): ${soas.length} SOA(s)${soas.length ? ` (${soas.join(", ")})` : ""}, ${lines} claim line(s), ` +
            `${docs} supporting document(s) (${matched} matched)${failed ? ` — ${failed} failed` : ""}` +
            `${tookMs ? ` in ${formatElapsed(Math.round(tookMs / 1000))}` : ""}.` +
            (attached.length ? ` No SOA in: ${attached.join("; ")} (documents attached there).` : "") +
            (waiting.length
              ? ` No SOA found for: ${waiting.join(", ")} — open the right SOA → Documents tab → "Attach to this SOA".`
              : " Redirecting...")
        );
        if (!waiting.length) setTimeout(() => window.location.href = "/soa-review", 1500);
      } else {
        setStatus(`❌ Failed: ${data.error ?? results.find((x) => x.error)?.error ?? "unknown error"}`);
      }
    } catch {
      setStatus("❌ Network error occurred.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Scan batches</h1>
        <p>One batch is one scan run for one SOA. If an SOA was scanned in two runs, upload both; they are joined by SOA number.</p>
      </div>

      <div className="card">
        <h2>Upload a scanned batch</h2>
        
        <div
          className="dropzone"
          role="button"
          tabIndex={0}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
        >
          <input 
            type="file" multiple hidden 
            ref={fileInputRef} 
            accept=".pdf,.tif,.tiff,.jpg,.jpeg,.png"
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
          />
          <p>Choose Files or drag & drop</p>
          <small>PDF, TIF, JPG, or PNG. Multiple files allowed.</small>
        </div>

        {files.length > 0 && (
          <p className="selected-files">
            <strong>Selected files:</strong> {files.map(f => f.name).join(", ")}
          </p>
        )}

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="batch-number">Batch number (optional)</label>
            <input id="batch-number" value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} placeholder="e.g. 0925-R730156" />
          </div>
        </div>

        <button className="btn-primary" onClick={handleUpload} disabled={files.length === 0 || isUploading}>
          {isUploading ? "Processing..." : "Upload and extract"}
        </button>

        {status && (
          <p className="upload-status" role="status" aria-live="polite">
            {status}
          </p>
        )}
        {isUploading && (
          <p className="small muted upload-timer">
            ⏱ {formatElapsed(elapsed)} — still working (big scans can take a few minutes). Don't close this page or upload the same file again.
          </p>
        )}
      </div>
    </div>
  );
}