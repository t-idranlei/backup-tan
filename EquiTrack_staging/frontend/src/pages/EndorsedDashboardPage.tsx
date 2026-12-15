// frontend/src/pages/EndorsedDashboardPage.tsx
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  getEndorsedDashboard,
  type EndorsedRow,
  type EndorsedSummary,
} from "../api/dashboard";

const TZ = "Asia/Manila";
const dateText = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const daysSince = (iso: string) =>
  Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));

const REASON_LABEL = {
  missing: "Missing",
  rejected: "Rejected",
  expired: "Expired",
  unverified: "To verify",
};
const OUTCOME_BADGE: Record<string, string> = {
  pending: "badge-yellow",
  passed: "badge-green",
  failed: "badge-red",
  dropped: "badge-red",
  awol: "badge-red",
};

type Tab = "lacking" | "all";

export function EndorsedDashboardPage() {
  const [rows, setRows] = useState<EndorsedRow[]>([]);
  const [summary, setSummary] = useState<EndorsedSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    getEndorsedDashboard()
      .then((d) => {
        setRows(d.rows);
        setSummary(d.summary);
      })
      .catch((err) =>
        setError(err.response?.data?.error || "Couldn't load the dashboard."),
      )
      .finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (tab === "lacking" && r.lacking.length === 0) return false;
      if (!q) return true;
      return [
        r.applicant_name,
        r.applicant_number,
        r.mrf?.mrf_number,
        r.mrf?.position_name,
      ]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q));
    });
  }, [rows, tab, search]);

  if (loading) return <div className="p-6">Loading dashboard…</div>;
  if (error) return <div className="p-6">{error}</div>;

  const stats = [
    { label: "Endorsed / hired", value: summary?.endorsed ?? 0 },
    { label: "Incomplete 201", value: summary?.lacking ?? 0 },
    {
      label: "Missing, rejected or expired",
      value: (summary?.missing_docs ?? 0) + (summary?.expired_docs ?? 0),
    },
    { label: "Docs to verify", value: summary?.unverified_docs ?? 0 },
  ];

  return (
    <div
      className="page-container"
      style={{ maxWidth: "100%", padding: "0 32px" }}
    >
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Endorsed applicants: 201 status</h1>
          <p className="page-subtitle">
            Endorsed and hired applicants, the 201 documents they still lack,
            and their endorsement batch.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        {stats.map((s) => (
          <div className="stat-card" key={s.label}>
            <div className="dash-stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="dash-toolbar">
        <div
          className="topbar-search"
          style={{
            width: 350,
            background: "#fff",
            border: "1px solid #e2e8f0",
          }}
        >
          <input
            type="text"
            placeholder="Search name, applicant no., MRF"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="tabs" style={{ background: "#f1f5f9" }}>
          <button
            className={`tab ${tab === "all" ? "is-active" : ""}`}
            onClick={() => setTab("all")}
          >
            All endorsed ({summary?.endorsed ?? 0})
          </button>
          <button
            className={`tab ${tab === "lacking" ? "is-active" : ""}`}
            onClick={() => setTab("lacking")}
          >
            Incomplete 201 ({summary?.lacking ?? 0})
          </button>
        </div>
      </div>

      <div
        className="card"
        style={{ border: "none", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}
      >
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr style={{ background: "#f8fafc" }}>
                <th>APPLICANT</th>
                <th>MRF</th>
                <th>SITE</th>
                <th>ENDORSED</th>
                <th>BATCH / TRAINING</th>
                <th>201</th>
                <th>LACKING</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="text-muted"
                    style={{ textAlign: "center", padding: 32 }}
                  >
                    {rows.length === 0
                      ? "No endorsed applicants yet. They appear here after Endorse batch on an MRF."
                      : tab === "lacking"
                        ? "Every endorsed applicant has all 201 documents verified."
                        : "No applicants match your search."}
                  </td>
                </tr>
              )}
              {visible.map((r) => (
                <tr key={r.application_id}>
                  <td>
                    <Link
                      to={`/applications/${r.application_id}`}
                      className="mrf-link"
                    >
                      {r.applicant_name}
                    </Link>
                    <div className="text-muted text-sm">
                      {r.applicant_number} ·{" "}
                      {r.stage === "hired" ? "Hired" : "Endorsed"}
                    </div>
                  </td>
                  <td>
                    {r.mrf ? (
                      <>
                        <Link
                          to={`/mrfs/${r.mrf.id}/pool`}
                          className="mrf-link"
                        >
                          {r.mrf.mrf_number}
                        </Link>
                        <div className="text-muted text-sm">
                          {r.mrf.position_name}
                        </div>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="text-sm">{r.site_code || "—"}</td>
                  <td className="text-sm">
                    {dateText(r.endorsed_at)}
                    <div className="text-muted">
                      {daysSince(r.endorsed_at)} days ago
                    </div>
                  </td>
                  <td className="text-sm">
                    {r.training_outcome ? (
                      <span
                        className={`badge ${OUTCOME_BADGE[r.training_outcome] || ""}`}
                      >
                        {r.training_outcome === "awol"
                          ? "AWOL"
                          : r.training_outcome[0].toUpperCase() +
                            r.training_outcome.slice(1)}
                      </span>
                    ) : (
                      <span className="text-muted">No batch</span>
                    )}
                    <div className="text-muted">
                      {r.batch_start
                        ? `Starts ${dateText(r.batch_start)}`
                        : "Start date not set"}
                      {r.trainer ? ` · ${r.trainer}` : ""}
                    </div>
                  </td>
                  <td className="text-sm">
                    {r.docs.verified} of {r.docs.total} verified
                    {/* {r.docs.received > 0 && (
                      <div className="text-muted">
                        {r.docs.received} to verify
                      </div>
                    )} */}
                  </td>
                  <td>
                    {r.lacking.length === 0 ? (
                      <span className="badge badge-green">Complete</span>
                    ) : (
                      <ul className="dash-lacking">
                        {r.lacking.map((l) => (
                          <li key={l.id}>
                            <Link
                              to={`/applications/${r.application_id}?doc=${l.id}`}
                              className="dash-doc-link"
                              title={`Open ${l.name} on ${r.applicant_name}'s record`}
                            >
                              <span
                                className={`badge ${l.reason === "missing" || l.reason === "rejected" ? "badge-red" : "badge-yellow"}`}
                              >
                                {REASON_LABEL[l.reason]}
                              </span>{" "}
                              {l.name}
                              {l.valid_until
                                ? ` (${dateText(l.valid_until)})`
                                : ""}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
