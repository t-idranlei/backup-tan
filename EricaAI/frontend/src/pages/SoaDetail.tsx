import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import DocumentViewer from "../components/DocumentViewer";
import type { InvoiceLine, LineDoc, SoaDetail as Soa, UnattachedBatch, ViewerPage } from "../types";
import { BILL_TYPE_LABEL, DOC_LABEL, DOC_STATUS_LABEL, formatElapsed, pageKey, pageRange, peso, shortDate } from "../types";
import { usePageTitle } from "../hooks/usePageTitle";

function matches(line: InvoiceLine, q: string) {
  if (!q) return true;
  const needle = q.toLowerCase().replace(/[₱,\s]/g, "");
  const hay = [
    line.patientName,
    line.registryNo,
    line.invoiceNo,
    line.lineType,
    line.doctorName,
    line.amountDue,
    Number(line.amountDue).toFixed(2),
  ]
    .filter(Boolean)
    .join("|")
    .toLowerCase()
    .replace(/[,\s]/g, "");
  return hay.includes(needle);
}

const docBadgeClass = (status: LineDoc["status"]) =>
  status === "MATCHED" || status === "SOA_LEVEL" ? "validated" : "pending";

/** Badge sa DOCS column: ilan ang naka-match na LOE / charge slip sa line. */
function DocsBadge({ docs }: { docs: LineDoc[] }) {
  if (!docs.length) return <span className="doc-badge pending">No docs</span>;
  const toCheck = docs.some((d) => d.status !== "MATCHED");
  const loe = docs.some((d) => d.docType === "LOE");
  const cs = docs.some((d) => d.docType === "CHARGE_SLIP");
  const label = [loe && "LOE", cs && "CS"].filter(Boolean).join(" + ") || `${docs.length} doc`;
  return (
    <span className={`doc-badge ${toCheck ? "pending" : "validated"}`} title={toCheck ? "A document needs checking" : "Documents matched"}>
      {toCheck ? "Check " : ""}
      {label}
    </span>
  );
}

export default function SoaDetail() {
  const { id } = useParams();
  const [soa, setSoa] = useState<Soa | null>(null);
  const [error, setError] = useState("");
  const [pageIndex, setPageIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState("claim"); // claim, batch, checks, docs

  // Phase 2 States
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [remarksMsg, setRemarksMsg] = useState("");
  const [elapsed, setElapsed] = useState(0);
  usePageTitle(soa ? `SOA ${soa.soaNumber}` : "SOA");

  // Timer habang binabasa ang supporting documents
  useEffect(() => {
    if (!isUploading) return;
    const started = Date.now();
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(t);
  }, [isUploading]);

  const rowRefs = useRef(new Map<number, HTMLTableRowElement>());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchSoa = useCallback(() => {
    fetch(`/api/soa/${id}`)
      .then((res) =>
        res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`)),
      )
      .then((data: Soa) => setSoa(data))
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    fetchSoa();
  }, [fetchSoa]);

  // Scans na walang sariling SOA (supporting docs lang) — pwedeng i-attach sa SOA na ito
  const [unattached, setUnattached] = useState<UnattachedBatch[]>([]);
  const fetchUnattached = useCallback(() => {
    fetch("/api/batches/unattached")
      .then((res) => (res.ok ? res.json() : []))
      .then((data: UnattachedBatch[]) => setUnattached(data))
      .catch(() => setUnattached([]));
  }, []);

  useEffect(() => {
    if (activeTab === "docs") fetchUnattached();
  }, [activeTab, fetchUnattached]);

  const pages: ViewerPage[] = useMemo(
    () =>
      (soa?.batches ?? []).flatMap((b) =>
        b.pageList.map((p) => ({
          ...p,
          key: pageKey(b.id, p.pageNo),
          batchId: b.id,
          batchLabel: b.batchNumber || b.fileName,
        })),
      ),
    [soa],
  );

  const filtered = useMemo(
    () => (soa?.lines ?? []).filter((l) => matches(l, query.trim())),
    [soa, query],
  );
  const selected = soa?.lines.find((l) => l.id === selectedId) ?? null;

  // Pages ng documents ng napiling line → naka-highlight sa page strip ng viewer
  const docPageKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const d of selected?.documents ?? []) {
      if (d.batchId === null || d.pageFrom === null) continue;
      for (let p = d.pageFrom; p <= (d.pageTo ?? d.pageFrom); p++) keys.add(pageKey(d.batchId, p));
    }
    return keys;
  }, [selected]);

  const goToPage = useCallback(
    (batchId: number | null, pageNo: number | null) => {
      const idx = pages.findIndex((p) => p.key === pageKey(batchId, pageNo));
      if (idx >= 0) setPageIndex(idx);
    },
    [pages],
  );

  const selectLine = useCallback(
    (lineId: number) => {
      setSelectedId(lineId);
      setUploadMsg("");
      setRemarksMsg("");
      const line = soa?.lines.find((l) => l.id === lineId);
      if (!line) return;
      if (!matches(line, query.trim())) setQuery("");
      goToPage(line.batchId, line.pageNo);
      requestAnimationFrame(() =>
        rowRefs.current.get(lineId)?.scrollIntoView({ block: "nearest" }),
      );
    },
    [soa, query, goToPage],
  );

  if (error) return <div className="page notice error" role="alert">Could not load SOA: {error}</div>;
  if (!soa) return <div className="page muted" role="status">Loading...</div>;

  const handleExport = (format: string) =>
    window.open(`/api/export/${id}?format=${format}`, "_blank");

  // Isang upload para sa lahat ng supporting documents; ang backend ang mag-so-sort at mag-ma-match
  const handleSupportingUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    setElapsed(0);
    setIsUploading(true);
    setUploadMsg(`Reading ${files.length} file(s)...`);
    const formData = new FormData();
    Array.from(files).forEach((f) => formData.append("files", f));
    try {
      const res = await fetch(`/api/soa/${id}/documents`, { method: "POST", body: formData });
      const data = await res.json();
      if (data.success) {
        const s = data.summary;
        const tookMs = (data.files ?? []).reduce((sum: number, f: { processingMs?: number }) => sum + (f.processingMs ?? 0), 0);
        setUploadMsg(
          `✅ Found ${s.documents} document(s): ${s.matched} matched${s.toReview ? `, ${s.toReview} to check` : ""}${tookMs ? ` (took ${formatElapsed(Math.round(tookMs / 1000))})` : ""}.`,
        );
        fetchSoa();
      } else {
        setUploadMsg(`❌ Failed: ${data.error ?? data.files?.find((f: { error?: string }) => f.error)?.error ?? "unknown error"}`);
      }
    } catch {
      setUploadMsg("❌ Network error");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const attachScan = async (batch: UnattachedBatch) => {
    setUploadMsg(`Attaching ${batch.fileName}...`);
    try {
      const res = await fetch(`/api/soa/${id}/attach-batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchId: batch.id }),
      });
      const data = await res.json();
      if (data.success) {
        const s = data.summary;
        setUploadMsg(`✅ Attached ${batch.fileName}: ${s.documents} document(s), ${s.matched} matched${s.toReview ? `, ${s.toReview} to check` : ""}.`);
        fetchSoa();
        fetchUnattached();
      } else {
        setUploadMsg(`❌ Failed: ${data.error ?? "unknown error"}`);
      }
    } catch {
      setUploadMsg("❌ Network error");
    }
  };

  const assignDoc = async (docId: number, invoiceLineId: number | null) => {
    const res = await fetch(`/api/documents/${docId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invoiceLineId }),
    });
    if (res.ok) fetchSoa();
  };

  const saveRemarks = async (line: InvoiceLine) => {
    setRemarksMsg("Saving...");
    try {
      const res = await fetch(`/api/lines/${line.id}/remarks`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remarks: line.remarks ?? "" }),
      });
      setRemarksMsg(res.ok ? "Saved" : "❌ Not saved");
    } catch {
      setRemarksMsg("❌ Not saved");
    }
  };

  const toReview = soa.documents.filter((d) => d.status === "UNASSIGNED" || d.status === "NEEDS_REVIEW" || d.status === "FLAGGED");
  const soaLevel = soa.documents.filter((d) => d.status === "SOA_LEVEL");
  const chargeItems = selected?.documents.filter((d) => d.docType === "CHARGE_SLIP" && d.items.length) ?? [];
  const isSplitRow = selected && soa.lines.filter((l) => l.batchId === selected.batchId && l.sourceRowNo === selected.sourceRowNo).length > 1;
  const typeSummary = [soa.patientType === "IP" ? "Inpatient" : soa.patientType === "OP" ? "Outpatient" : null, soa.billType ? BILL_TYPE_LABEL[soa.billType] : null]
    .filter(Boolean)
    .join(" · ");

  const lineLabel = (l: InvoiceLine) => `#${l.lineNo} ${l.patientName ?? "?"} · ${l.lineType ?? ""} · ${peso(l.amountDue)}`;

  const docCard = (d: LineDoc, showAssign = false) => (
    <div className="doc-card" key={d.id}>
      <div className="doc-card-head">
        <strong>{DOC_LABEL[d.docType]}</strong>
        <button className="link-btn" onClick={() => goToPage(d.batchId, d.pageFrom)} title="Show on the scan">
          {pageRange(d)}
        </button>
        <span className={`doc-badge ${docBadgeClass(d.status)}`}>{DOC_STATUS_LABEL[d.status]}</span>
      </div>
      <div className="small muted">
        {d.patientName || "No patient name"}
        {d.loeNumber ? ` · No. ${d.loeNumber}` : ""}
        {d.amount !== null ? ` · ${peso(d.amount)}` : ""}
        {d.matchScore !== null && d.status !== "MATCHED" ? ` · match ${Math.round(d.matchScore * 100)}%` : ""}
      </div>
      {d.missingPages?.length > 0 && (
        <div className="small doc-warning">
          ⚠ Incomplete: page {d.missingPages.join(", ")} of {d.pageTotal} missing from the scan
        </div>
      )}
      {showAssign && (
        <select
          className="search-input"
          aria-label={`Assign ${DOC_LABEL[d.docType]} ${pageRange(d)} to a claim line`}
          value={d.invoiceLineId ?? ""}
          onChange={(e) => assignDoc(d.id, e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">— Not assigned —</option>
          {soa.lines.map((l) => (
            <option key={l.id} value={l.id}>
              {lineLabel(l)}
            </option>
          ))}
        </select>
      )}
      {!showAssign && d.status !== "MATCHED" && d.invoiceLineId && (
        <button className="link-btn small confirm-link" onClick={() => assignDoc(d.id, d.invoiceLineId)}>
          ✓ Confirm match
        </button>
      )}
    </div>
  );

  return (
    <div className="page soa-detail">
      {/* HEADER */}
      <div className="detail-header">
        <div>
          <Link to="/soa-review" className="back-link">
            &larr; All batches
          </Link>
          <h1>
            Batch {soa.batches[0]?.batchNumber}{" "}
            <span
              className={`badge ${soa.status === "CHECKS_PASSED" ? "passed" : soa.status === "WITH_PROBLEMS" ? "problem" : "checking"}`}
            >
              {soa.status === "CHECKS_PASSED" ? "Checks passed" : soa.status === "WITH_PROBLEMS" ? "With problems" : "Needs checking"}
            </span>
          </h1>
          <div className="detail-meta">
            SOA {soa.soaNumber} · {soa.provider} · Billed to {soa.payorHmo}
            {typeSummary && ` · ${typeSummary}`}
          </div>
        </div>
        <div className="export-buttons">
          <button
            className="btn-secondary"
            onClick={() => handleExport("xlsx")}
          >
            Excel
          </button>
          <button className="btn-secondary" onClick={() => handleExport("csv")}>
            CSV
          </button>
          <button
            className="btn-secondary"
            onClick={() => handleExport("json")}
          >
            JSON
          </button>
        </div>
      </div>

      {/* 3-PANEL LAYOUT */}
      <div className="panel-grid">
        {/* LEFT PANEL: Viewer */}
        <div className="panel panel-viewer">
          <DocumentViewer
            pages={pages}
            pageIndex={pageIndex}
            onPageChange={setPageIndex}
            lines={soa.lines}
            selectedId={selectedId}
            onSelectLine={selectLine}
            docPageKeys={docPageKeys}
          />
        </div>

        {/* MIDDLE PANEL: Claim Lines Table */}
        <div className="panel panel-lines">
          <div className="panel-head">
            <h2 className="panel-title">Claim lines ({soa.invoiceLines})</h2>
            <input
              className="search-input"
              type="search"
              aria-label="Search claim lines"
              placeholder="Search patient, type, amount..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="lines-scroll">
            <table className="lines-table claim-table">
              <thead>
                <tr>
                  <th>DOCS</th>
                  <th>SUBMISSION</th>
                  <th>PG</th>
                  <th>PATIENT</th>
                  <th>TYPE</th>
                  <th className="num">AMOUNT ON SOA</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr
                    key={l.id}
                    ref={(el) => {
                      if (el) rowRefs.current.set(l.id, el);
                      else rowRefs.current.delete(l.id);
                    }}
                    onClick={() => selectLine(l.id)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") selectLine(l.id);
                    }}
                    className={`line-row ${l.id === selectedId ? "selected" : ""}`}
                  >
                    <td>
                      <DocsBadge docs={l.documents} />
                    </td>
                    <td className="small">{l.lineType || "—"}</td>
                    <td>{l.pageNo ?? "-"}</td>
                    <td className="line-patient">
                      {l.issues.length > 0 && (
                        <span className="issue-dot" title={l.issues.join("\n")}>
                          <span className="sr-only">Needs checking: </span>
                        </span>
                      )}
                      {l.patientName}
                    </td>
                    <td>
                      <span className={`type-badge ${l.claimType?.endsWith("_PF") ? "pf" : ""}`}>{l.lineType || "—"}</span>
                    </td>
                    <td className="num">{peso(l.amountDue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="lines-footer">
            {query ? `${filtered.length} of ${soa.lines.length} lines` : `${soa.lines.length} lines`}
            <strong>{peso(soa.linesTotal)}</strong>
          </div>
        </div>

        {/* RIGHT PANEL: Tabs & Details */}
        <div className="panel panel-detail">
          {/* TABS NAVIGATION */}
          <div className="tabs-container" role="group" aria-label="Details">
            <button
              className={`tab-btn ${activeTab === "claim" ? "active" : ""}`}
              aria-pressed={activeTab === "claim"}
              onClick={() => setActiveTab("claim")}
            >
              Claim line
            </button>
            <button
              className={`tab-btn ${activeTab === "batch" ? "active" : ""}`}
              aria-pressed={activeTab === "batch"}
              onClick={() => setActiveTab("batch")}
            >
              Batch reg
            </button>
            <button
              className={`tab-btn ${activeTab === "checks" ? "active" : ""}`}
              aria-pressed={activeTab === "checks"}
              onClick={() => setActiveTab("checks")}
            >
              SOA checks
            </button>
            <button
              className={`tab-btn ${activeTab === "docs" ? "active" : ""}`}
              aria-pressed={activeTab === "docs"}
              onClick={() => setActiveTab("docs")}
            >
              Documents ({soa.documents.length})
              {toReview.length > 0 && (
                <span className="issue-dot after-label" title={`${toReview.length} to check`}>
                  <span className="sr-only">, {toReview.length} to check</span>
                </span>
              )}
            </button>
          </div>

          <div className="tab-panel">
            {/* TAB CONTENT: CLAIM LINE */}
            {activeTab === "claim" &&
              (!selected ? (
                <p className="muted hint">
                  Select a claim line to view details.
                </p>
              ) : (
                <>
                  <div className="field-box">
                    <dl className="field-list">
                      <dt>Patient</dt>
                      <dd>{selected.patientName}</dd>
                      <dt>Claim type</dt>
                      <dd>
                        <span className={`type-badge ${selected.claimType?.endsWith("_PF") ? "pf" : ""}`}>{selected.lineType || "—"}</span>
                      </dd>
                      <dt>Registry no.</dt>
                      <dd>{selected.registryNo || "—"}</dd>
                      <dt>Admission</dt>
                      <dd>{shortDate(selected.admissionDate)}</dd>
                      {selected.dischargeDate && (
                        <>
                          <dt>Discharge</dt>
                          <dd>{shortDate(selected.dischargeDate)}</dd>
                        </>
                      )}
                      {selected.doctorName && (
                        <>
                          <dt>Doctor</dt>
                          <dd>{selected.doctorName}</dd>
                        </>
                      )}
                      <dt>SOA row</dt>
                      <dd>
                        Row {selected.sourceRowNo ?? "—"} · page {selected.pageNo ?? "—"}
                        {isSplitRow && <span className="muted"> · split into HB + PF</span>}
                      </dd>
                      {isSplitRow && (
                        <>
                          <dt>Row total</dt>
                          <dd>{peso(selected.rowTotal)}</dd>
                        </>
                      )}
                      <dt>Amount due</dt>
                      <dd className="amount">
                        {peso(selected.amountDue)}
                      </dd>
                    </dl>
                  </div>

                  {selected.issues.length > 0 && (
                    <div className="notice warn flush">
                      <strong>Needs checking</strong>
                      <ul>
                        {selected.issues.map((i) => (
                          <li key={i}>{i}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <h3 className="section-title">SOA breakdown</h3>
                  {selected.breakdown?.length ? (
                    <table className="claim-table compact">
                      <tbody>
                        {selected.breakdown.map((c) => (
                          <tr key={c.label}>
                            <td>{c.label}</td>
                            <td className="num">{peso(c.amount)}</td>
                          </tr>
                        ))}
                        <tr className="total-row">
                          <td>{isSplitRow ? `This line (${selected.lineType})` : "TOTAL"}</td>
                          <td className="num">{peso(selected.amountDue)}</td>
                        </tr>
                      </tbody>
                    </table>
                  ) : (
                    <p className="muted small">No column breakdown was read for this row.</p>
                  )}

                  <h3 className="section-title">Itemized charges</h3>
                  {chargeItems.length ? (
                    chargeItems.map((d) => (
                      <div key={d.id} className="charge-group">
                        <div className="small muted charge-source">
                          From charge slip{" "}
                          <button className="link-btn" onClick={() => goToPage(d.batchId, d.pageFrom)}>
                            {pageRange(d)}
                          </button>
                          {d.loeNumber ? ` · No. ${d.loeNumber}` : ""}
                        </div>
                        <table className="claim-table">
                          <tbody>
                            {d.items.map((it, i) => (
                              <tr key={i}>
                                <td>
                                  {it.description}
                                  {it.qty !== null && it.qty !== 1 && <span className="muted"> × {it.qty}</span>}
                                </td>
                                <td className="num">{peso(it.amount)}</td>
                              </tr>
                            ))}
                            {d.grossAmount !== null && (
                              <tr className="total-row">
                                <td>Total charges</td>
                                <td className="num">{peso(d.grossAmount)}</td>
                              </tr>
                            )}
                            {d.hmoAmount !== null && (
                              <tr className="total-row">
                                <td>
                                  Covered by HMO
                                  {d.hmoHospitalBill !== null && d.hmoProfessionalFee !== null && (
                                    <span className="muted">
                                      {" "}(HB {peso(d.hmoHospitalBill)} + PF {peso(d.hmoProfessionalFee)})
                                    </span>
                                  )}
                                </td>
                                <td className="num">{peso(d.hmoAmount)}</td>
                              </tr>
                            )}
                            {d.grossAmount === null && d.hmoAmount === null && (
                              <tr className="total-row">
                                <td>TOTAL</td>
                                <td className="num">{peso(d.amount)}</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    ))
                  ) : (
                    <p className="muted small">
                      No charge slip matched to this line yet. Upload them in the Documents tab.
                    </p>
                  )}

                  <label htmlFor="line-remarks" className="field-label">
                    Remarks
                  </label>
                  <textarea
                    id="line-remarks"
                    className="search-input"
                    rows={2}
                    placeholder="Add notes..."
                    value={selected.remarks || ""}
                    onChange={(e) => {
                      const newRemarks = e.target.value;
                      setRemarksMsg("");
                      setSoa((prev) =>
                        prev && {
                          ...prev,
                          lines: prev.lines.map((l) =>
                            l.id === selected.id ? { ...l, remarks: newRemarks } : l,
                          ),
                        },
                      );
                    }}
                    onBlur={() => saveRemarks(selected)}
                  />
                  {remarksMsg && (
                    <div className="small muted remarks-status" role="status">
                      {remarksMsg}
                    </div>
                  )}
                </>
              ))}

            {/* TAB CONTENT: DOCUMENTS */}
            {activeTab === "docs" && (
              <>
                <h3 className="section-title">Supporting documents</h3>
                <p className="muted small">
                  Upload all LOEs, charge slips and receipts at once (multiple files, any order). Each page is sorted and matched to its claim line automatically.
                </p>

                <div
                  className="dropzone compact"
                  role="button"
                  tabIndex={0}
                  aria-disabled={isUploading}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === " ") && !isUploading) {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (!isUploading) handleSupportingUpload(e.dataTransfer.files);
                  }}
                  onClick={() => !isUploading && fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    hidden
                    accept=".pdf,.tif,.tiff,.jpg,.jpeg,.png"
                    onChange={(e) => handleSupportingUpload(e.target.files)}
                  />
                  <p>
                    {isUploading ? `Reading documents… ⏱ ${formatElapsed(elapsed)}` : "Choose files or drag & drop"}
                  </p>
                  {isUploading && <small>Big scans can take a few minutes. Don't upload the same file again.</small>}
                  <small>PDF, TIF, JPG or PNG · up to 20 files</small>
                </div>

                {uploadMsg && (
                  <div
                    className={`notice flush ${uploadMsg.startsWith("✅") ? "ok" : uploadMsg.startsWith("❌") ? "error" : "warn"}`}
                    role="status"
                  >
                    {uploadMsg}
                  </div>
                )}

                {selected && (
                  <>
                    <h3 className="section-title">
                      For line #{selected.lineNo} · {selected.patientName}
                    </h3>
                    <div className="doc-checklist">
                      {(["LOE", "CHARGE_SLIP"] as const).map((t) => {
                        const docs = selected.documents.filter((d) => d.docType === t);
                        const ok = docs.some((d) => d.status === "MATCHED");
                        return (
                          <span key={t} className={`doc-check ${ok ? "ok" : docs.length ? "warn" : "missing"}`}>
                            {ok ? "✓" : docs.length ? "?" : "✕"} {DOC_LABEL[t]}
                          </span>
                        );
                      })}
                    </div>
                    {selected.documents.length ? (
                      selected.documents.map((d) => docCard(d))
                    ) : (
                      <p className="muted small">No documents matched to this line.</p>
                    )}
                  </>
                )}

                <h3 className="section-title">To check ({toReview.length})</h3>
                {toReview.length ? (
                  toReview.map((d) => docCard(d, true))
                ) : (
                  <p className="muted small">Every document is matched.</p>
                )}

                {soaLevel.length > 0 && (
                  <>
                    <h3 className="section-title">For the whole SOA</h3>
                    {soaLevel.map((d) => docCard(d))}
                  </>
                )}

                {unattached.length > 0 && (
                  <>
                    <h3 className="section-title">Scans waiting for an SOA ({unattached.length})</h3>
                    <p className="muted small">
                      These scans had no SOA of their own and no SOA with the same patient was found. Attach the ones that belong here.
                    </p>
                    {unattached.map((b) => (
                      <div className="doc-card" key={b.id}>
                        <div className="doc-card-head">
                          <strong title={b.fileName}>{b.fileName.length > 32 ? `${b.fileName.slice(0, 30)}…` : b.fileName}</strong>
                          <span className="small muted">{b.pages} page(s)</span>
                        </div>
                        <div className="small muted">
                          {b.patients.length ? b.patients.join(", ") : "No patient name read"} ·{" "}
                          {b.documents.map((d) => `${DOC_LABEL[d.docType]} ${pageRange(d)}`).join(", ") || "no documents"}
                        </div>
                        <button className="btn-secondary btn-sm" onClick={() => attachScan(b)}>
                          Attach to this SOA
                        </button>
                      </div>
                    ))}
                  </>
                )}
              </>
            )}

            {/* TAB CONTENT: BATCH REG */}
            {activeTab === "batch" && (
              <div className="muted small">
                {soa.batches.map((b) => (
                  <div key={b.id} className="batch-item">
                    <p>
                      {b.purpose === "SUPPORTING" ? "Supporting documents" : "SOA scan"}: <strong>{b.fileName}</strong>
                    </p>
                    <p>
                      Batch Number: <strong>{b.batchNumber || "—"}</strong> · {b.pages} page(s) · {b.status}
                    </p>
                    {b.error && <p className="batch-error">{b.error}</p>}
                  </div>
                ))}
              </div>
            )}

            {/* TAB CONTENT: SOA CHECKS */}
            {activeTab === "checks" && (
              <div className="muted small">
                <p>
                  SOA type: <strong>{typeSummary || "Unknown"}</strong>
                </p>
                <p>
                  SOA Total: <strong>{peso(soa.soaTotal)}</strong>
                </p>
                <p>
                  Lines Total: <strong>{peso(soa.linesTotal)}</strong>
                </p>
                <p>
                  Difference:{" "}
                  <strong>
                    {peso(Number(soa.soaTotal) - Number(soa.linesTotal))}
                  </strong>
                </p>
                <p>
                  Lines to check: <strong>{soa.linesToCheck} of {soa.invoiceLines}</strong>
                </p>
                <p>
                  Documents: <strong>{soa.documents.length}</strong> ({toReview.length} to check)
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
