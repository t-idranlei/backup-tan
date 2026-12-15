import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getApplication } from "../api/applications";
import { getApplicationDocuments, type Document201 } from "../api/documents";
import { fileUrl, api } from "../api/client";
import { Upload201Drawer } from "../components/Upload201Drawer";
import { type Application } from "../types/application";
import { Calendar } from "lucide-react";

export function ApplicantRecordPage() {
  const { applicationId } = useParams();
  const [app, setApp] = useState<Application | null>(null);
  const [docs, setDocs] = useState<Document201[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadDocId, setUploadDocId] = useState<string | null>(null);
  const [uploadDocName, setUploadDocName] = useState("");
  const [uploadRequiresValidUntil, setUploadRequiresValidUntil] =
    useState(false);

  useEffect(() => {
    if (!applicationId) return;

    Promise.all([
      getApplication(applicationId),
      getApplicationDocuments(applicationId),
    ])
      .then(([appData, docsData]) => {
        setApp(appData);
        setDocs(docsData);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching record:", err);
        setLoading(false);
      });
  }, [applicationId]);

  if (loading) return <div className="p-6">Loading record...</div>;
  if (!app)
    return (
      <div className="p-6">
        Application not found. <Link to="/mrfs">Go back</Link>
      </div>
    );

  const applicantName = `${app.applicant?.first_name || ""} ${app.applicant?.last_name || ""}`;
  const initials = `${app.applicant?.first_name?.charAt(0) || ""}${app.applicant?.last_name?.charAt(0) || ""}`;

  // Bilang ng mga verified at missing docs
  const verifiedCount = docs.filter((d) => d.status === "verified").length;
  const missingCount = docs.filter((d) => d.status === "missing").length;

  function formatDate(dateStr: string | null | undefined): string {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  }

  function formatResult(result: string): string {
    switch (result) {
      case "passed":
        return "Passed";
      case "not_passed":
        return "Not passed";
      case "pending":
        return "Pending";
      default:
        return result;
    }
  }

  function getNextStep(stage: string, mrfNumber?: string): string {
    switch (stage) {
      case "pooled":
        return "Next: initial interview";
      case "initial_interview":
        return "Next: final interview with Operations";
      case "final_interview":
        return "Next: job offer";
      case "job_offer":
        return "Next: ready to endorse";
      case "ready_to_endorse":
        return `Next: endorsed to trainer with the ${mrfNumber || "MRF"} batch`;
      case "endorsed":
        return "Next: training";
      case "hired":
        return "Hired ✓";
      default:
        return "—";
    }
  }

  function getNextStepNote(stage: string): string {
    switch (stage) {
      case "ready_to_endorse":
        return "Goes when Recruitment endorses the whole MRF batch, not on their own. The campaign is assigned at department endorsement, after training.";
      case "final_interview":
        return "Passing this step counts toward the MRF's requested headcount.";
      default:
        return "";
    }
  }

  const handleDownloadIcs = async (appId: string) => {
    try {
      const res = await api.get(`/api/applications/${appId}/interview.ics`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `interview-${appId}.ics`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert("No pending interview scheduled yet, or failed to download.");
    }
  };

  return (
    <div className="record-page">
      {/* Breadcrumb */}
      <div className="kanban-breadcrumb">
        <Link to="/mrfs" className="mrf-link">
          Open MRFs
        </Link>
        <span> / </span>
        <Link to={`/mrfs/${app.mrf_id}/pool`} className="mrf-link">
          {app.mrf?.mrf_number || "MRF"}
        </Link>
        <span> / </span>
        <span>{applicantName}</span>
      </div>

      {/* Profile Header */}
      <div className="profile-header">
        <div className="profile-left">
          <div className="profile-avatar">{initials}</div>
          <div className="profile-info">
            <div className="profile-sub">
              APP-{app.id.substring(0, 4).toUpperCase()} · on file
            </div>
            <h1 className="profile-name">{applicantName}</h1>
            <div className="profile-tags">
              <span className="tag tag-blue">{app.stage}</span>
              <span className="tag tag-green">
                ✓ Counts toward {app.mrf?.mrf_number || "MRF"}
              </span>
              {missingCount > 0 && (
                <span className="tag tag-yellow">
                  201 · {missingCount} missing
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="profile-actions">
          {app.applicant?.cv_file_path && (
            <a
              className="btn-outline"
              href={fileUrl(app.applicant.cv_file_path)}
              target="_blank"
              rel="noopener noreferrer"
              title={app.applicant.cv_original_name || undefined}
              aria-label="View CV (opens in a new tab)"
            >
              View CV ↗
            </a>
          )}
          <button className="btn-outline">Move to another MRF</button>
          <button className="btn-primary">↑ Upload 201 document</button>
        </div>
      </div>

      {/* Main Grid Layout */}
      <div className="record-grid">
        {/* Left Column (Wide) */}
        <div className="record-main">
          {/* Pooled Against Card */}
          <div className="card mb-4">
            <div className="card-header-flex">
              <div>
                <span
                  className="meta-label"
                  style={{ letterSpacing: "0.5px", fontWeight: 600 }}
                >
                  POOLED AGAINST
                </span>
                <h2 className="card-title-text" style={{ marginTop: "4px" }}>
                  {app.mrf?.mrf_number || "MRF"} ·{" "}
                  {app.mrf?.position_name || "Position"}
                </h2>
                <p className="text-sm text-muted">
                  {app.mrf?.site?.name || "Site"} · with training · passer{" "}
                  {app.mrf?.passed_final_count || 0} against the{" "}
                  {app.mrf?.requested_headcount || 0} requested, since 8 Oct
                </p>
              </div>
              <Link
                to={`/mrfs/${app.mrf_id}/pool`}
                className="btn-outline"
                style={{ textDecoration: "none", height: "fit-content" }}
              >
                Open pool
              </Link>
            </div>
          </div>

          {/* Screening History */}
          <div className="card mb-4">
            <h2 className="card-title-text mb-4">Screening history</h2>
            <div className="timeline">
              {/* 1. Pooled */}
              <div className="timeline-item">
                <div className="timeline-dot"></div>
                <div className="timeline-content">
                  <div className="timeline-title">
                    Pooled to {app.mrf?.mrf_number || "MRF"}
                  </div>
                  <div className="timeline-date">
                    {formatDate(app.created_at)} ·{" "}
                    {app.applicant?.source || "Walk-in"}
                  </div>
                </div>
              </div>

              {/* 2. Initial interview (if exists) */}
              {app.interviews
                ?.filter((i) => i.type === "initial")
                .map((interview) => (
                  <div
                    key={interview.id}
                    className={`timeline-item ${interview.result === "pending" ? "is-active" : ""}`}
                  >
                    <div className="timeline-dot"></div>
                    <div className="timeline-content">
                      <div className="timeline-title">
                        Initial interview · {formatResult(interview.result)}
                      </div>
                      <div className="timeline-date">
                        {interview.scheduled_at
                          ? formatDate(interview.scheduled_at)
                          : "Not yet scheduled"}
                        {interview.interviewer && ` · ${interview.interviewer}`}
                      </div>

                      {/* 👇 IDINAGDAG NA BUTTON 👇 */}
                      {interview.scheduled_at &&
                        interview.result === "pending" && (
                          <button
                            onClick={() => handleDownloadIcs(app.id)}
                            className="btn-xs btn-outline"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              marginTop: 8,
                            }}
                          >
                            <Calendar size={12} /> Add to Calendar (.ics)
                          </button>
                        )}

                      {interview.notes && (
                        <div className="timeline-note">{interview.notes}</div>
                      )}
                    </div>
                  </div>
                ))}

              {app.interviews
                ?.filter((i) => i.type === "final")
                .map((interview) => (
                  <div
                    key={interview.id}
                    className={`timeline-item ${interview.result === "pending" ? "is-active" : ""}`}
                  >
                    <div className="timeline-dot"></div>
                    <div className="timeline-content">
                      <div className="timeline-title">
                        Final interview · {formatResult(interview.result)}
                      </div>
                      <div className="timeline-date">
                        {interview.scheduled_at
                          ? formatDate(interview.scheduled_at)
                          : "Not yet scheduled"}
                        {interview.interviewer && ` · ${interview.interviewer}`}
                      </div>

                      {/* 👇 IDINAGDAG NA BUTTON PARA SA FINAL INTERVIEW 👇 */}
                      {interview.scheduled_at &&
                        interview.result === "pending" && (
                          <button
                            onClick={() => handleDownloadIcs(app.id)}
                            className="btn-xs btn-outline"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              marginTop: 8,
                            }}
                          >
                            <Calendar size={12} /> Add to Calendar (.ics)
                          </button>
                        )}

                      {interview.result === "passed" && (
                        <div className="timeline-note">
                          Passing this step counts toward the{" "}
                          {app.mrf?.requested_headcount || 0} requested. The MRF
                          can take more passers than it requested.
                        </div>
                      )}
                    </div>
                  </div>
                ))}

              {/* 4. Job offer (if exists) */}
              {app.job_offer && (
                <div
                  className={`timeline-item ${app.job_offer.accepted_at ? "is-active" : ""}`}
                >
                  <div className="timeline-dot"></div>
                  <div className="timeline-content">
                    <div className="timeline-title">
                      {app.job_offer.accepted_at
                        ? "Job offer sent, then accepted"
                        : app.job_offer.declined_at
                          ? "Job offer declined"
                          : "Job offer sent"}
                    </div>
                    <div className="timeline-date">
                      {app.job_offer.sent_at &&
                        `${formatDate(app.job_offer.sent_at)} sent`}
                      {app.job_offer.accepted_at &&
                        ` · ${formatDate(app.job_offer.accepted_at)} accepted`}
                      {app.job_offer.declined_at &&
                        ` · ${formatDate(app.job_offer.declined_at)} declined`}
                    </div>
                  </div>
                </div>
              )}

              {/* 5. Next step (dynamic) */}
              <div className="timeline-item">
                <div className="timeline-dot"></div>
                <div className="timeline-content">
                  <div className="timeline-title">
                    {getNextStep(app.stage, app.mrf?.mrf_number)}
                  </div>
                  {getNextStepNote(app.stage) && (
                    <div className="timeline-note">
                      {getNextStepNote(app.stage)}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Job Offer Card (NEW) */}
          <div className="card">
            <div className="card-header-flex mb-4">
              <h2 className="card-title-text">Job offer</h2>
              <span className="badge badge-green">✓ Accepted 11 Oct</span>
            </div>

            <div className="offer-grid">
              <div className="offer-field">
                <span className="meta-label">Basic pay</span>
                <div className="offer-value">[L1 PAY BAND]</div>
              </div>
              <div className="offer-field">
                <span className="meta-label">Rice allowance</span>
                <div className="offer-value">[AMOUNT]</div>
              </div>
              <div className="offer-field">
                <span className="meta-label">Transport allowance</span>
                <div className="offer-value">[AMOUNT]</div>
              </div>
            </div>

            <div className="offer-footer">
              <span className="meta-label">Contract</span>
              <div className="offer-value">Probationary, 6 months</div>
            </div>
          </div>
        </div>

        {/* Right Column (201 Sidebar) */}
        <div className="record-sidebar">
          <div className="card">
            <div className="card-header-flex mb-4">
              <h2 className="card-title-text">201 requirements</h2>
              <span className="text-sm text-muted font-bold">
                {verifiedCount} of {docs.length}
              </span>
            </div>

            <div className="doc-list">
              {docs.map((doc) => (
                <div
                  key={doc.id}
                  className={`doc-item ${doc.status === "received" ? "is-actionable" : ""} ${doc.is_expired ? "is-expired" : ""}`}
                >
                  <div className="doc-info">
                    <div className="doc-name">
                      {doc.document_type?.name ||
                        doc.document_type?.code ||
                        "Document"}
                      {doc.is_expired && (
                        <span
                          className="badge badge-red"
                          style={{ marginLeft: 8 }}
                        >
                          Expired
                        </span>
                      )}
                    </div>
                    <div className="doc-sub" title={doc.file_path || ""}>
                      {doc.file_path
                        ? doc.file_path.split("/").pop()
                        : "No file uploaded"}
                      {doc.id_number && ` · ${doc.id_number}`}
                      {doc.valid_until && ` · valid until ${doc.valid_until}`}
                    </div>
                  </div>

                  <div className="doc-actions">
                    {doc.status === "verified" && (
                      <span className="badge badge-green">Verified</span>
                    )}
                    {doc.status === "missing" && (
                      <>
                        <span className="badge badge-yellow">Missing</span>
                        <button
                          className="btn-xs btn-outline"
                          onClick={() => {
                            setUploadDocId(doc.id);
                            setUploadDocName(
                              doc.document_type?.name || "Document",
                            );
                            setUploadRequiresValidUntil(
                              doc.document_type?.requires_valid_until || false,
                            );
                          }}
                        >
                          Upload
                        </button>
                      </>
                    )}
                    {doc.status === "received" && (
                      <>
                        <button className="btn-xs btn-outline">Verify</button>
                        <button className="btn-xs btn-danger-text">
                          Reject
                        </button>
                      </>
                    )}
                    {doc.status === "rejected" && (
                      <>
                        <span
                          className="badge"
                          style={{ background: "#fecaca", color: "#991b1b" }}
                        >
                          Rejected
                        </span>
                        <button
                          className="btn-xs btn-outline"
                          onClick={() => {
                            setUploadDocId(doc.id);
                            setUploadDocName(
                              doc.document_type?.name || "Document",
                            );
                            setUploadRequiresValidUntil(
                              doc.document_type?.requires_valid_until || false,
                            );
                          }}
                        >
                          Re-upload
                        </button>
                      </>
                    )}
                    {uploadDocId && (
                      <Upload201Drawer
                        documentId={uploadDocId}
                        documentName={uploadDocName}
                        requiresValidUntil={uploadRequiresValidUntil}
                        onUpload={() => {
                          setUploadDocId(null);
                          getApplicationDocuments(applicationId!).then(setDocs);
                        }}
                        onClose={() => setUploadDocId(null)}
                      />
                    )}
                  </div>
                </div>
              ))}

              {docs.length === 0 && (
                <p className="text-sm text-muted">
                  No documents found for this applicant.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
