import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { SoaListItem } from "../types";
import { STATUS_LABEL, peso, soaTypeLabel } from "../types";
import { usePageTitle } from "../hooks/usePageTitle";

export default function SoaReview() {
  const [soas, setSoas] = useState<SoaListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  // Delete: unang click = confirm, pangalawa = burahin
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  usePageTitle("SOA review");

  useEffect(() => {
    fetch("/api/soa")
      .then((res) => res.json())
      .then((data: SoaListItem[]) => {
        setSoas(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Search: SOA no., provider, batch / control no., type, file name
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return soas;
    return soas.filter((s) =>
      [s.soaNumber, s.provider, s.payorHmo, s.controlNumber, soaTypeLabel(s), ...s.batches.flatMap((b) => [b.batchNumber, b.fileName])]
        .filter(Boolean)
        .join("|")
        .toLowerCase()
        .includes(q),
    );
  }, [soas, query]);

  if (loading) return <div className="page muted" role="status">Loading dashboard...</div>;

  const deleteSoa = async (soa: SoaListItem) => {
    setDeletingId(soa.id);
    try {
      const res = await fetch(`/api/soa/${soa.id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok && data.success) {
        setSoas((prev) => prev.filter((s) => s.id !== soa.id));
        setNotice({
          ok: true,
          text: `Deleted SOA ${soa.soaNumber}${data.scansDeleted ? ` and ${data.scansDeleted} scan(s)` : ""}${data.scansUnlinked ? ` (${data.scansUnlinked} shared scan(s) kept for other SOAs)` : ""}.`,
        });
      } else {
        setNotice({ ok: false, text: `Could not delete SOA ${soa.soaNumber}: ${data.error ?? `HTTP ${res.status}`}` });
      }
    } catch {
      setNotice({ ok: false, text: `Could not delete SOA ${soa.soaNumber}: network error` });
    } finally {
      setDeletingId(null);
      setConfirmId(null);
    }
  };

  const passed = soas.filter((s) => s.status === "CHECKS_PASSED").length;
  const problems = soas.filter((s) => s.status === "WITH_PROBLEMS").length;
  const toCheck = soas.filter((s) => s.status === "NEEDS_CHECKING").length;

  const scanDate = (s: SoaListItem) => {
    const first = s.batches.find((b) => b.purpose !== "SUPPORTING") ?? s.batches[0];
    return first?.createdAt
      ? new Date(first.createdAt).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "—";
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>SOA review</h1>
        <p>
          Every SOA with its batches, invoice lines and check results. Open one
          to compare it with the scan.
        </p>
      </div>

      <div className="status-cards">
        <div className="status-card">
          <p className="status-card-label">All SOAs</p>
          <div className="count">{soas.length}</div>
        </div>
        <div className="status-card">
          <p className="status-card-label">With problems</p>
          <div className="count text-bad">{problems}</div>
        </div>
        <div className="status-card">
          <p className="status-card-label">To check</p>
          <div className="count text-warn">{toCheck}</div>
        </div>
        <div className="status-card">
          <p className="status-card-label">Checks passed</p>
          <div className="count text-ok">{passed}</div>
        </div>
      </div>

      <div className="card">
        {notice && (
          <div className={`notice flush ${notice.ok ? "ok" : "error"}`} role="status">
            {notice.text}
          </div>
        )}
        <input
          className="search-input search-wide"
          type="search"
          aria-label="Search SOAs"
          placeholder="Search SOA no., provider, batch no., type…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="table-wrap">
        <table className="table-cards">
          <thead>
            <tr>
              <th>SOA NO.</th>
              <th>PROVIDER</th>
              <th>TYPE</th>
              <th>DATE OF SCAN</th>
              <th>LINES</th>
              <th>DOCS</th>
              <th className="num">SOA TOTAL</th>
              <th>STATUS</th>
              <th className="actions-col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((soa) => (
              <tr key={soa.id}>
                <td data-label="SOA no.">
                  <Link to={`/soa/${soa.id}`} className="table-link">
                    {soa.soaNumber}
                  </Link>
                  {soa.controlNumber && (
                    <div className="small muted">{soa.controlNumber}</div>
                  )}
                </td>
                <td data-label="Provider" className="wrap-anywhere">{soa.provider || "Unknown"}</td>
                <td data-label="Type">
                  {soaTypeLabel(soa) ? (
                    <span className={`type-badge ${soa.billType === "PF" ? "pf" : ""}`}>{soaTypeLabel(soa)}</span>
                  ) : (
                    "—"
                  )}
                </td>
                <td data-label="Date of scan" className="muted small">
                  {scanDate(soa)}
                </td>
                <td data-label="Lines">
                  {soa.invoiceLines}
                  {soa.linesToCheck > 0 && (
                    <span className="small text-warn">
                      {" "}({soa.linesToCheck} to check)
                    </span>
                  )}
                </td>
                <td data-label="Docs">{soa.documentsCount || "—"}</td>
                <td data-label="SOA total" className="num">{peso(soa.soaTotal)}</td>
                <td data-label="Status">
                  <span className={`badge ${STATUS_LABEL[soa.status].cls}`}>
                    {STATUS_LABEL[soa.status].text}
                  </span>
                </td>
                <td className="actions-col">
                  {confirmId === soa.id ? (
                    <div className="confirm-delete">
                      <span className="small">
                        Delete SOA {soa.soaNumber}? Removes {soa.invoiceLines} line(s), its documents and scans.
                      </span>
                      <button
                        className="btn-danger"
                        onClick={() => deleteSoa(soa)}
                        disabled={deletingId === soa.id}
                        autoFocus
                      >
                        {deletingId === soa.id ? "Deleting…" : "Yes, delete"}
                      </button>
                      <button className="btn-secondary" onClick={() => setConfirmId(null)} disabled={deletingId === soa.id}>
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      className="btn-danger-outline"
                      onClick={() => {
                        setNotice(null);
                        setConfirmId(soa.id);
                      }}
                      aria-label={`Delete SOA ${soa.soaNumber}`}
                    >
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={9} className="empty-row">
                  {soas.length
                    ? `No SOA matches “${query}”.`
                    : "No SOAs uploaded yet. Go to Scan Batches to upload."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
