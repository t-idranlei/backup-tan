import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Download,
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
} from "lucide-react";
import { FileDrop } from "../components/FileDrop";
import {
  downloadImportTemplate,
  checkImportCsv,
  commitImportCsv,
  type ImportCheckResponse,
  type ImportRowResult,
} from "../api/applicants";

// Helper para makuha yung initials or short site name
const getSiteLabel = (siteName: string) => siteName || "Unknown Site";

export function ImportPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [file, setFile] = useState<File | null>(null);
  const [checkResult, setCheckResult] = useState<ImportCheckResponse | null>(
    null,
  );

  // Decisions for "on_file" rows: { "rowNumber": "same_person" | "different_person" }
  const [decisions, setDecisions] = useState<
    Record<string, "same_person" | "different_person">
  >({});

  // Filter state: 'all' | 'ready' | 'on_file' | 'fix_needed' | 'already_pooled'
  const [filter, setFilter] = useState<string>("all");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const handleCheck = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const res = await checkImportCsv(file);
      setCheckResult(res);
      setStep(2);
    } catch (err: any) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = async () => {
    if (!file || !checkResult) return;
    setLoading(true);
    setError(null);
    try {
      const res = await commitImportCsv(file, decisions);
      setSuccessMsg(res.message);
      setStep(3);
    } catch (err: any) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  // Compute site groups
  const siteGroups = useMemo(() => {
    if (!checkResult) return {};
    const groups: Record<string, ImportRowResult[]> = {};
    checkResult.data.forEach((row) => {
      const site = row.site_name || "Unknown Site";
      if (!groups[site]) groups[site] = [];
      groups[site].push(row);
    });
    return groups;
  }, [checkResult]);

  // Compute filtered rows
  const filteredData = useMemo(() => {
    if (!checkResult) return [];
    if (filter === "all") return checkResult.data;
    return checkResult.data.filter((r) => r.status === filter);
  }, [checkResult, filter]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filter]);

  return (
    <div
      className="page-container"
      style={{ maxWidth: 1000, margin: "0 auto", paddingBottom: 80 }}
    >
      {/* Header Breadcrumbs & Title */}
      <div style={{ marginBottom: 24 }}>
        <div className="text-sm text-muted mb-2">
          <span
            style={{ color: "#2b4fc7", cursor: "pointer" }}
            onClick={() => navigate("/mrfs")}
          >
            Open MRFs
          </span>
          <span style={{ margin: "0 8px" }}>›</span>
          <span
            style={{ color: "#2b4fc7", cursor: "pointer" }}
            onClick={() => navigate("/pool")}
          >
            Pool an applicant
          </span>
          <span style={{ margin: "0 8px" }}>›</span>
          <span>Import from a file</span>
        </div>
        <h1 className="page-title">Import applicants from a file</h1>
        <p className="text-muted mt-1" style={{ maxWidth: 600 }}>
          One file can hold applicants from every site. Each row names its site
          and the MRF to pool into. Nothing is saved until you import.
        </p>
      </div>

      {/* Stepper Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 24,
          marginBottom: 32,
          paddingBottom: 16,
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            color: step >= 1 ? "#2b4fc7" : "#94a3b8",
            fontWeight: step === 1 ? 600 : 400,
          }}
        >
          <CheckCircle2
            size={18}
            fill={step > 1 ? "#2b4fc7" : "none"}
            color={step >= 1 ? "#2b4fc7" : "#cbd5e1"}
          />
          <span>1 · Upload file</span>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            color: step >= 2 ? "#2b4fc7" : "#94a3b8",
            fontWeight: step === 2 ? 600 : 400,
          }}
        >
          <div
            style={{
              width: 18,
              height: 18,
              borderRadius: "50%",
              background: step >= 2 ? "#2b4fc7" : "#cbd5e1",
              color: "white",
              fontSize: 11,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            2
          </div>
          <span>2 · Check rows</span>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            color: step >= 3 ? "#2b4fc7" : "#94a3b8",
            fontWeight: step === 3 ? 600 : 400,
          }}
        >
          <div
            style={{
              width: 18,
              height: 18,
              borderRadius: "50%",
              background: step >= 3 ? "#2b4fc7" : "#cbd5e1",
              color: "white",
              fontSize: 11,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            3
          </div>
          <span>3 · Import</span>
        </div>
      </div>

      {/* STEP 1: UPLOAD */}
      {step === 1 && (
        <div className="card" style={{ maxWidth: 800 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 24,
            }}
          >
            <h2 className="card-title-text">1 · Upload file</h2>
            <button
              type="button"
              className="btn-outline btn-sm"
              onClick={downloadImportTemplate}
            >
              <Download size={16} style={{ marginRight: 8 }} /> Template columns
            </button>
          </div>

          <FileDrop
            label="Spreadsheet"
            extensions={[".csv", ".xlsx"]}
            maxBytes={5 * 1024 * 1024}
            hint="CSV or Excel file (.csv, .xlsx), up to 5 MB"
            file={file}
            onChange={setFile}
            disabled={loading}
          />

          {error && (
            <div className="error-msg mt-4" style={{ display: "flex", gap: 8 }}>
              <AlertCircle size={18} /> {error}
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: 24,
              gap: 12,
            }}
          >
            <button className="btn-outline" onClick={() => navigate("/mrfs")}>
              Cancel
            </button>
            <button
              className="btn-primary"
              onClick={handleCheck}
              disabled={!file || loading}
            >
              {loading ? "Checking..." : "Check file"}
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: REVIEW & DECISIONS */}
      {step === 2 && checkResult && (
        <div>
          {/* File Info Bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              background: "#f8fafc",
              padding: "12px 16px",
              borderRadius: 8,
              border: "1px solid #e2e8f0",
              marginBottom: 24,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <FileSpreadsheet size={24} color="#16a34a" />
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>
                  {file?.name}
                </div>
                <div className="text-sm text-muted">
                  {checkResult.summary.total} rows ·{" "}
                  {file?.size ? Math.round(file.size / 1024) : 0} KB · just now
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="btn-outline btn-sm"
                onClick={downloadImportTemplate}
              >
                Template columns
              </button>
              <button
                className="btn-outline btn-sm"
                onClick={() => {
                  setStep(1);
                  setFile(null);
                  setCheckResult(null);
                }}
              >
                Replace file
              </button>
            </div>
          </div>

          {/* Rows by Site */}
          <h3 className="text-sm font-semibold mb-2">Rows by site</h3>
          <div
            style={{
              display: "flex",
              gap: 16,
              marginBottom: 32,
              overflowX: "auto",
              paddingBottom: 8,
            }}
          >
            <div
              style={{
                flex: 1,
                minWidth: 180,
                padding: 16,
                background: "#eff6ff",
                border: "2px solid #2b4fc7",
                borderRadius: 8,
              }}
            >
              <div className="text-sm text-muted">All sites</div>
              <div
                style={{
                  fontSize: 24,
                  fontWeight: 700,
                  color: "#1e3a8a",
                  margin: "8px 0",
                }}
              >
                {checkResult.summary.total}
              </div>
              <div className="text-sm text-muted">
                {checkResult.summary.ready} ready ·{" "}
                {checkResult.summary.total - checkResult.summary.ready} to check
              </div>
            </div>
            {Object.entries(siteGroups).map(([site, rows]) => {
              const ready = rows.filter((r) => r.status === "ready").length;
              return (
                <div
                  key={site}
                  style={{
                    flex: 1,
                    minWidth: 180,
                    padding: 16,
                    background: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 8,
                  }}
                >
                  <div className="text-sm text-muted">{getSiteLabel(site)}</div>
                  <div
                    style={{
                      fontSize: 24,
                      fontWeight: 700,
                      color: "#334155",
                      margin: "8px 0",
                    }}
                  >
                    {rows.length}
                  </div>
                  <div className="text-sm text-muted">
                    {ready} ready · {rows.length - ready} to check
                  </div>
                </div>
              );
            })}
          </div>

          {/* Filters */}
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            {[
              { id: "all", label: "All", count: checkResult.summary.total },
              { id: "ready", label: "Ready", count: checkResult.summary.ready },
              {
                id: "on_file",
                label: "On file",
                count: checkResult.summary.on_file,
              },
              {
                id: "fix_needed",
                label: "Fix needed",
                count: checkResult.summary.fix_needed,
              },
              {
                id: "already_pooled",
                label: "Already pooled",
                count: checkResult.summary.already_pooled,
              },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                style={{
                  padding: "6px 12px",
                  borderRadius: 16,
                  fontSize: 13,
                  border: "1px solid",
                  borderColor: filter === f.id ? "#2b4fc7" : "#e2e8f0",
                  background: filter === f.id ? "#2b4fc7" : "#fff",
                  color: filter === f.id ? "#fff" : "#475569",
                  cursor: "pointer",
                }}
              >
                {f.label} {f.count}
              </button>
            ))}
          </div>

          {/* Table */}
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 13,
              }}
            >
              <thead>
                <tr
                  style={{
                    background: "#f8fafc",
                    borderBottom: "1px solid #e2e8f0",
                    textAlign: "left",
                    color: "#64748b",
                  }}
                >
                  <th style={{ padding: "12px 16px", fontWeight: 600 }}>Row</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600 }}>
                    Applicant
                  </th>
                  <th style={{ padding: "12px 16px", fontWeight: 600 }}>
                    Site
                  </th>
                  <th style={{ padding: "12px 16px", fontWeight: 600 }}>
                    Source
                  </th>
                  <th style={{ padding: "12px 16px", fontWeight: 600 }}>MRF</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600 }}>
                    Result
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedData.map((row) => (
                  <tr
                    key={row.row}
                    style={{ borderBottom: "1px solid #e2e8f0" }}
                  >
                    <td style={{ padding: "12px 16px", color: "#64748b" }}>
                      {row.row}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ fontWeight: 600 }}>
                        {row.data.first_name} {row.data.last_name}
                      </div>
                      <div className="text-sm text-muted">
                        {row.data.mobile || "No mobile"}
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      {row.site_name || "-"}
                    </td>
                    <td
                      style={{
                        padding: "12px 16px",
                        textTransform: "capitalize",
                      }}
                    >
                      {row.data.source?.replace("_", " ") || "-"}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      {row.data.mrf_number}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      {/* Status Renderers */}
                      {row.status === "ready" && (
                        <div>
                          <span className="badge badge-green">Ready</span>
                          <div className="text-sm text-muted mt-1">
                            New applicant
                          </div>
                        </div>
                      )}
                      {row.status === "fix_needed" && (
                        <div>
                          <span className="badge badge-red">Fix needed</span>
                          <div
                            className="text-sm"
                            style={{ color: "#ef4444", marginTop: 4 }}
                          >
                            {row.errors?.join(", ")}
                          </div>
                        </div>
                      )}
                      {row.status === "already_pooled" && (
                        <div>
                          <span
                            className="badge badge-gray"
                            style={{ background: "#e2e8f0", color: "#475569" }}
                          >
                            Already pooled
                          </span>
                          <div className="text-sm text-muted mt-1">
                            Already in MRF {row.existing_mrf_number} as{" "}
                            {row.existing_applicant_number}. This row is
                            skipped.
                          </div>
                        </div>
                      )}
                      {row.status === "on_file" && (
                        <div>
                          <span className="badge badge-blue">
                            On file · decide
                          </span>
                          <div className="text-sm text-muted mt-1 mb-2">
                            Same mobile as {row.existing_applicant_number}.
                          </div>
                          <div style={{ display: "flex", gap: 8 }}>
                            <button
                              className={`btn-sm ${decisions[row.row] === "same_person" ? "btn-primary" : "btn-outline"}`}
                              onClick={() =>
                                setDecisions((prev) => ({
                                  ...prev,
                                  [row.row]: "same_person",
                                }))
                              }
                            >
                              Same person
                            </button>
                            <button
                              className={`btn-sm ${decisions[row.row] === "different_person" ? "btn-primary" : "btn-outline"}`}
                              onClick={() =>
                                setDecisions((prev) => ({
                                  ...prev,
                                  [row.row]: "different_person",
                                }))
                              }
                            >
                              Different person
                            </button>
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "16px",
                  borderTop: "1px solid #e2e8f0",
                  background: "#f8fafc",
                }}
              >
                <div className="text-sm text-muted">
                  Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                  {Math.min(currentPage * itemsPerPage, filteredData.length)} of{" "}
                  {filteredData.length} entries
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    className="btn-outline btn-sm"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </button>
                  <button
                    className="btn-outline btn-sm"
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="error-msg mt-4" style={{ display: "flex", gap: 8 }}>
              <AlertCircle size={18} /> {error}
            </div>
          )}

          {/* Sticky Footer */}
          <div
            style={{
              position: "fixed",
              bottom: 0,
              left: 0,
              right: 0,
              background: "#fff",
              borderTop: "1px solid #e2e8f0",
              padding: "16px 24px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              zIndex: 10,
            }}
          >
            <div className="text-sm text-muted">
              {checkResult.summary.ready} ready to import.{" "}
              {checkResult.summary.total - checkResult.summary.ready} rows still
              need a fix or decision and will be left out.
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <button
                className="btn-outline"
                onClick={() => setStep(1)}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                className="btn-primary"
                onClick={handleCommit}
                disabled={checkResult.summary.ready === 0 || loading}
              >
                {loading
                  ? "Importing..."
                  : `Import ${checkResult.summary.ready} applicants`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: SUCCESS */}
      {step === 3 && (
        <div
          className="card"
          style={{
            textAlign: "center",
            padding: 48,
            maxWidth: 600,
            margin: "40px auto",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              background: "#dcfce7",
              padding: 16,
              borderRadius: "50%",
              marginBottom: 16,
            }}
          >
            <CheckCircle2 size={48} color="#16a34a" />
          </div>
          <h2 className="card-title-text mb-2">Import Successful!</h2>
          <p className="text-muted mb-6">{successMsg}</p>
          <div style={{ display: "flex", justifyContent: "center", gap: 12 }}>
            <button
              className="btn-outline"
              onClick={() => {
                setStep(1);
                setFile(null);
                setCheckResult(null);
                setSuccessMsg(null);
                setDecisions({});
              }}
            >
              Import Another
            </button>
            <button className="btn-primary" onClick={() => navigate("/mrfs")}>
              Go to MRFs
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
