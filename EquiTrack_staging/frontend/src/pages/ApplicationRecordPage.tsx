import { useEffect, useState } from "react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { getApplication } from "../api/applications";
import { getApplicationDocuments, type Document201 } from "../api/documents";
import { openFile, api } from "../api/client";
import { Upload201Drawer } from "../components/Upload201Drawer";
import { type Application } from "../types/application";
import { Calendar, Mail } from "lucide-react";
import { View201Drawer } from "../components/View201Drawer";
import { MoveToMrfModal } from "../components/MoveToMrfModal";
import { useRemarksPanel } from "../context/RemarksPanelContext";
import { AiSummaryView } from "../components/AiSummaryView";
import { INTERVIEW_UPDATED_EVENT } from "../components/FloatingRemarksPanel";

export function ApplicantRecordPage() {
  const { applicationId } = useParams();
  const [app, setApp] = useState<Application | null>(null);
  const [docs, setDocs] = useState<Document201[]>([]);
  const [loading, setLoading] = useState(true);
  const { openRemarks } = useRemarksPanel();
  const [reloadKey, setReloadKey] = useState(0);

  // Reload when remarks or a verdict are saved in the floating panel.
  useEffect(() => {
    const onUpdated = () => setReloadKey((k) => k + 1);
    window.addEventListener(INTERVIEW_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(INTERVIEW_UPDATED_EVENT, onUpdated);
  }, []);
  const [uploadDocId, setUploadDocId] = useState<string | null>(null);
  const [viewDoc, setViewDoc] = useState<Document201 | null>(null);
  const [uploadDocName, setUploadDocName] = useState("");
  const [isMoving, setIsMoving] = useState(false);
  const [uploadRequiresValidUntil, setUploadRequiresValidUntil] =
    useState(false);

  const [searchParams, setSearchParams] = useSearchParams();
  const focusDocId = searchParams.get("doc");
  const [highlightDocId, setHighlightDocId] = useState<string | null>(null);

  useEffect(() => {
    if (!focusDocId || docs.length === 0) return;
    const doc = docs.find((d) => d.id === focusDocId);
    setSearchParams({}, { replace: true }); // only once, not on every reload
    if (!doc) return;

    setHighlightDocId(doc.id);
    setTimeout(() => setHighlightDocId(null), 3000);
    document
      .getElementById(`doc-${doc.id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });

    if (doc.status === "received" && !doc.is_expired) {
      setViewDoc(doc);
    } else if (doc.status !== "verified" || doc.is_expired) {
      setUploadDocId(doc.id);
      setUploadDocName(doc.document_type?.name || "Document");
      setUploadRequiresValidUntil(
        doc.document_type?.requires_valid_until || false,
      );
    }
  }, [focusDocId, docs, setSearchParams]);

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
  }, [applicationId, reloadKey]);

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
            <button
              type="button"
              className="btn-outline"
              title={app.applicant.cv_original_name || undefined}
              aria-label="View CV (opens in a new tab)"
              onClick={() =>
                openFile(app.applicant!.cv_file_path!).catch((e) =>
                  alert(e.message),
                )
              }
            >
              View CV ↗
            </button>
          )}
          <button className="btn-outline" onClick={() => setIsMoving(true)}>
            Move to another MRF
          </button>
          <button
            className="btn-primary"
            onClick={() => {
              // Hanapin yung first missing document
              const firstMissing = docs.find((d) => d.status === "missing");
              if (firstMissing) {
                setUploadDocId(firstMissing.id);
                setUploadDocName(
                  firstMissing.document_type?.name || "Document",
                );
                setUploadRequiresValidUntil(
                  firstMissing.document_type?.requires_valid_until || false,
                );
              } else {
                // Kung wala nang missing, i-upload sa first received/rejected doc
                const target = docs.find(
                  (d) => d.status === "received" || d.status === "rejected",
                );
                if (target) {
                  setUploadDocId(target.id);
                  setUploadDocName(target.document_type?.name || "Document");
                  setUploadRequiresValidUntil(
                    target.document_type?.requires_valid_until || false,
                  );
                }
              }
            }}
          >
            ↑ Upload 201 document
          </button>

          {/* <button
            className="btn-outline"
            onClick={() => {
              // Scroll to 201 requirements sidebar
              document
                .querySelector(".record-sidebar")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            View 201 Documents
          </button> */}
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
                        {interview.scheduled_at &&
                          (interview.mode === "online"
                            ? " · Google Meet"
                            : " · Onsite")}
                      </div>

                      {/* 👇 IDINAGDAG NA BUTTONS 👇 */}
                      {interview.scheduled_at &&
                        interview.result === "pending" && (
                          <div
                            style={{
                              display: "flex",
                              gap: 8,
                              marginTop: 8,
                              flexWrap: "wrap",
                            }}
                          >
                            <button
                              onClick={() => handleDownloadIcs(app.id)}
                              className="btn-xs btn-outline"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <Calendar size={12} /> Add to Calendar (.ics)
                            </button>

                            <button
                              onClick={async () => {
                                if (
                                  !confirm(
                                    `Send interview invitation to ${app.applicant?.email}?`,
                                  )
                                )
                                  return;
                                try {
                                  await api.post(
                                    `/api/applications/${app.id}/send-email`,
                                  );
                                  alert("Email sent successfully!");
                                } catch (err: any) {
                                  alert(
                                    "Failed to send: " +
                                      (err.response?.data?.error ||
                                        err.message),
                                  );
                                }
                              }}
                              className="btn-xs btn-outline"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <Mail size={12} /> Send Email Invite
                            </button>
                          </div>
                        )}

                      {interview.notes && (
                        <div className="timeline-note">{interview.notes}</div>
                      )}
                      {interview.remarks && (
                        <div className="timeline-note">
                          <strong>Remarks:</strong> {interview.remarks}
                        </div>
                      )}
                      {interview.ai_summary && (
                        <div className="timeline-note">
                          <AiSummaryView summary={interview.ai_summary} at={interview.ai_summary_at} />
                        </div>
                      )}
                      <button
                        className="btn-xs btn-outline"
                        style={{ marginTop: 8 }}
                        onClick={() =>
                          openRemarks({
                            interviewId: interview.id,
                            interviewType: interview.type,
                            applicantName: applicantName.trim(),
                            scheduledAt: interview.scheduled_at,
                            verdict: interview.result,
                            remarks: interview.remarks,
                            aiSummary: interview.ai_summary,
                            aiSummaryAt: interview.ai_summary_at,
                          })
                        }
                      >
                        {interview.remarks ? "Edit remarks" : "Add remarks"}
                      </button>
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
                        {interview.scheduled_at &&
                          (interview.mode === "online"
                            ? " · Google Meet"
                            : " · Onsite")}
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

                      {interview.remarks && (
                        <div className="timeline-note">
                          <strong>Remarks:</strong> {interview.remarks}
                        </div>
                      )}
                      {interview.ai_summary && (
                        <div className="timeline-note">
                          <AiSummaryView summary={interview.ai_summary} at={interview.ai_summary_at} />
                        </div>
                      )}
                      <button
                        className="btn-xs btn-outline"
                        style={{ marginTop: 8 }}
                        onClick={() =>
                          openRemarks({
                            interviewId: interview.id,
                            interviewType: interview.type,
                            applicantName: applicantName.trim(),
                            scheduledAt: interview.scheduled_at,
                            verdict: interview.result,
                            remarks: interview.remarks,
                            aiSummary: interview.ai_summary,
                            aiSummaryAt: interview.ai_summary_at,
                          })
                        }
                      >
                        {interview.remarks ? "Edit remarks" : "Add remarks"}
                      </button>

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
                  id={`doc-${doc.id}`}
                  className={`doc-item ${doc.status === "received" ? "is-actionable" : ""} ${doc.is_expired ? "is-expired" : ""} ${highlightDocId === doc.id ? "is-focused" : ""}`}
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
                      <button
                        className="btn-xs btn-outline"
                        onClick={() => setViewDoc(doc)}
                      >
                        View & Verify
                      </button>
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
      {viewDoc && (
        <View201Drawer
          document={viewDoc}
          onClose={() => setViewDoc(null)}
          onUpdate={() => getApplicationDocuments(applicationId!).then(setDocs)}
        />
      )}
      {isMoving && app && (
        <MoveToMrfModal
          applicationId={app.id}
          currentMrfId={app.mrf_id}
          onCancel={() => setIsMoving(false)}
          onSuccess={(newAppId) => {
            setIsMoving(false);
            window.location.href = `/applications/${newAppId}`;
          }}
        />
      )}
    </div>
  );
}
