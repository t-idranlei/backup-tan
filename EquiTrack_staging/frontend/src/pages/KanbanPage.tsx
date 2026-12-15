import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getMrf, endorseBatch } from "../api/mrfs";
import {
  listApplicationsByMrf,
  releaseApplication,
  advanceStage,
} from "../api/applications";
import { type Mrf } from "../types/mrf";
import { BatchEndorsementDialog } from "../components/BatchEndorsementDialog";
import { ScheduleInterviewModal } from "../components/ScheduleInterviewModal";
import { type Application, type ApplicationStage } from "../types/application";
import { WithdrawModal } from "../components/WithdrawModal";
import { MoveToMrfModal } from "../components/MoveToMrfModal";
import { useRemarksPanel } from "../context/RemarksPanelContext";
import { INTERVIEW_UPDATED_EVENT } from "../components/FloatingRemarksPanel";

const STAGES: { id: ApplicationStage; label: string; sub: string }[] = [
  { id: "pooled", label: "Pooled", sub: "Screen and book" },
  { id: "initial_interview", label: "Initial Interview", sub: "Recruitment" },
  { id: "final_interview", label: "Final Interview", sub: "Operations" },
  // { id: "job_offer", label: "Job Offer", sub: "Seat held" },
  { id: "ready_to_endorse", label: "Ready to Endorse", sub: "Offer accepted" },
  { id: "endorsed", label: "Endorsed", sub: "Waiting for batch" },
  { id: "hired", label: "Hired", sub: "Onboarding" },
];

const NEXT_STAGE: Partial<Record<ApplicationStage, ApplicationStage>> = {
  initial_interview: "final_interview",
  final_interview: "ready_to_endorse",
  job_offer: "ready_to_endorse",
};

const NO_MRF_MOVE: ApplicationStage[] = ["endorsed", "hired"];

const getDaysInStage = (dateString: string) => {
  if (!dateString) return "1 day";
  const entered = new Date(dateString);
  const today = new Date();
  const diffDays = Math.ceil(
    Math.abs(today.getTime() - entered.getTime()) / (1000 * 60 * 60 * 24),
  );
  return diffDays <= 1 ? "1 day" : `${diffDays} days`;
};

const TZ = "Asia/Manila";
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD
const timeText = (d: Date) =>
  d.toLocaleTimeString("en-PH", {
    timeZone: TZ,
    hour: "numeric",
    minute: "2-digit",
  });
const dateText = (d: Date) =>
  d.toLocaleDateString("en-GB", {
    timeZone: TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
  });

type InterviewInfo = { text: string; tone?: "late" | "done"; title?: string };

// One line for the card, based on that stage's interview
function interviewSummary(
  app: Application,
  type: "initial" | "final",
): InterviewInfo {
  const iv = app.interviews?.find((i) => i.type === type);
  if (!iv || !iv.scheduled_at) {
    return {
      text:
        type === "initial" ? "Interview not booked" : "To schedule with Ops",
    };
  }
  const title = iv.interviewer ? `Interviewer: ${iv.interviewer}` : undefined;

  if (iv.result === "passed")
    return { text: "Passed · ready to move", tone: "done", title };
  if (iv.result === "not_passed")
    return { text: "Not passed", tone: "late", title };

  const when = new Date(iv.scheduled_at);
  const now = new Date();
  const day = dayKey(when);
  const today = dayKey(now);
  const tomorrow = dayKey(new Date(now.getTime() + 24 * 60 * 60 * 1000));
  const where = iv.mode === "online" ? " · Meet" : "";

  // Time has passed and there's no verdict yet
  if (when < now) {
    const label = day === today ? `Today, ${timeText(when)}` : dateText(when);
    return { text: `${label} · awaiting verdict`, tone: "late", title };
  }

  const label =
    day === today
      ? `Today, ${timeText(when)}`
      : day === tomorrow
        ? `Tomorrow, ${timeText(when)}`
        : `${dateText(when)}, ${timeText(when)}`;
  return { text: label + where, title };
}

export function KanbanPage() {
  const { mrfId } = useParams<{ mrfId: string }>();
  const [mrf, setMrf] = useState<Mrf | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [showBatchDialog, setShowBatchDialog] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [bookingType, setBookingType] = useState<"initial" | "final" | null>(
    null,
  );
  const [withdrawApp, setWithdrawApp] = useState<Application | null>(null);
  const [movingApp, setMovingApp] = useState<Application | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const { openRemarks } = useRemarksPanel();
  const [reloadKey, setReloadKey] = useState(0);

  // Reload when remarks or a verdict are saved in the floating panel.
  useEffect(() => {
    const onUpdated = () => setReloadKey((k) => k + 1);
    window.addEventListener(INTERVIEW_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(INTERVIEW_UPDATED_EVENT, onUpdated);
  }, []);

  useEffect(() => {
    if (!mrfId) return;
    Promise.all([getMrf(mrfId), listApplicationsByMrf(mrfId)])
      .then(([mrfData, appsData]) => {
        setMrf(mrfData);
        setApplications(appsData);
        setSelectedApp((cur) =>
          cur ? (appsData.find((a) => a.id === cur.id) ?? null) : null,
        );
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, [mrfId, reloadKey]);

  if (loading) return <div className="p-6">Loading Kanban...</div>;
  if (!mrf)
    return (
      <div className="p-6">
        MRF not found. <Link to="/mrfs">Go back</Link>
      </div>
    );

  const active = applications.filter((a) => a.outcome === "active");
  const ready = active.filter((a) => a.stage === "ready_to_endorse");
  // const atOffer = active.filter((a) => a.stage === "job_offer").length;

  const reloadBoard = async () => {
    if (!mrfId) return;
    const [mrfData, appsData] = await Promise.all([
      getMrf(mrfId),
      listApplicationsByMrf(mrfId),
    ]);
    setMrf(mrfData);
    setApplications(appsData);
    setSelectedApp((cur) =>
      cur ? (appsData.find((a) => a.id === cur.id) ?? null) : null,
    );
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleMoveNext = async (app: Application) => {
    const next = NEXT_STAGE[app.stage];
    if (!next) return;
    const nextLabel = STAGES.find((s) => s.id === next)?.label ?? next;
    const name =
      `${app.applicant?.first_name ?? ""} ${app.applicant?.last_name ?? ""}`.trim();
    if (!confirm(`Move ${name} to ${nextLabel}? Cards can't be moved back.`))
      return;

    setBusyId(app.id);
    try {
      await advanceStage(app.id, next);
      if (selectedApp?.id === app.id) setSelectedApp(null);
      await reloadBoard();
      showToast(`${name} moved to ${nextLabel}`);
    } catch (err: any) {
      alert("Failed to move: " + (err.response?.data?.error || err.message));
    } finally {
      setBusyId(null);
    }
  };

  const handleEndorseBatch = async (payload: {
    batch_start?: string;
    batch_end?: string;
    trainer?: string;
    notes?: string;
  }) => {
    if (!mrfId) return;
    try {
      const result = await endorseBatch(mrfId, payload);
      setShowBatchDialog(false);
      setToast(
        `Batch endorsed: ${result.data.count} applicants. Refreshing...`,
      );
      const [mrfData, appsData] = await Promise.all([
        getMrf(mrfId),
        listApplicationsByMrf(mrfId),
      ]);
      setMrf(mrfData);
      setApplications(appsData);
      setTimeout(() => setToast(null), 4000);
    } catch (err: any) {
      alert(err.response?.data?.error || err.message);
    }
  };

  return (
    <div className="kanban-page">
      {/* Breadcrumb */}
      <div className="kanban-breadcrumb">
        <Link to="/mrfs" className="mrf-link">
          Open MRFs
        </Link>
        <span> / </span>
        <span>{mrf.mrf_number}</span>
      </div>

      {/* MRF Header Card */}
      <div className="mrf-header-card">
        <div className="mrf-header-top">
          <div className="mrf-tags">
            <span className="tag">{mrf.mrf_number}</span>
            <span className="tag tag-blue">{mrf.hiring_track}</span>
            <span className="tag">{mrf.request_type}</span>
            <span className="tag tag-green">{mrf.status}</span>
          </div>
        </div>
        <div className="mrf-header-content">
          <div className="mrf-info">
            <h1 className="mrf-title">{mrf.position_name}</h1>
            <div className="mrf-meta-grid">
              <div>
                <span className="meta-label">Needed by</span> <br />{" "}
                {mrf.date_needed || "TBD"}
              </div>
              <div>
                <span className="meta-label">Site</span> <br />{" "}
                {mrf.site?.name || "N/A"}
              </div>
              <div>
                <span className="meta-label">Requested</span> <br />{" "}
                {mrf.requested_headcount} headcount
              </div>
            </div>
          </div>
          <div className="mrf-progress-panel">
            <div className="progress-header">
              <span className="meta-label">Passed final interview</span>
              <span className="progress-fraction">
                <strong>{mrf.passed_final_count}</strong> of{" "}
                {mrf.requested_headcount} requested
              </span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${(mrf.passed_final_count / mrf.requested_headcount) * 100 || 0}%`,
                }}
              ></div>
            </div>
          </div>

          {/* Batch Endorse Card - Fixed to use ready.length */}
          {ready.length > 0 && (
            <div className="mrf-batch-card">
              <div>
                <strong>Endorse batch to trainer · {ready.length}</strong>
                <p className="mrf-batch-sub">
                  The whole MRF goes to the trainer as one batch.
                </p>
              </div>
              <button
                className="btn-primary"
                onClick={() => setShowBatchDialog(true)}
              >
                Endorse batch to trainer · {ready.length}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Kanban Board Area */}
      <div className="kanban-board-wrapper">
        <div className="kanban-tabs">
          <button className="kanban-tab active">
            Pipeline {applications.filter((a) => a.outcome === "active").length}
          </button>
          <button className="kanban-tab">
            Released and not passed{" "}
            {applications.filter((a) => a.outcome !== "active").length}
          </button>
        </div>

        <div
          className="kanban-board-container"
          style={{ display: "flex", gap: "20px", flex: 1, minHeight: 0 }}
        >
          {/* Columns */}
          <div className="kanban-board" style={{ flex: 1 }}>
            {STAGES.map((stage) => {
              const stageApps = applications.filter(
                (app) => app.stage === stage.id && app.outcome === "active",
              );

              return (
                <div key={stage.id} className="kanban-column">
                  <div className="kanban-column-header">
                    <div className="column-title-group">
                      <h3>{stage.label}</h3>
                      <span className="column-sub">{stage.sub}</span>
                    </div>
                    <span className="column-count">{stageApps.length}</span>
                  </div>

                  <div className="kanban-cards">
                    {stageApps.map((app) => {
                      const isSelected = selectedApp?.id === app.id;

                      const pendingInterview = app.interviews?.find(
                        (i: any) =>
                          i.result === "pending" &&
                          ((stage.id === "initial_interview" &&
                            i.type === "initial") ||
                            (stage.id === "final_interview" &&
                              i.type === "final")),
                      );

                      const interviewInfo =
                        stage.id === "initial_interview"
                          ? interviewSummary(app, "initial")
                          : stage.id === "final_interview"
                            ? interviewSummary(app, "final")
                            : null;

                      const finalInterview = app.interviews?.find(
                        (i) => i.type === "final",
                      );
                      // Book when there's no final yet; rebook when it was not passed
                      const canBookFinal =
                        stage.id === "final_interview" &&
                        (!finalInterview ||
                          finalInterview.result === "not_passed");

                      return (
                        <div
                          key={app.id}
                          className={`kanban-card ${isSelected ? "is-selected" : ""}`}
                          onClick={() => setSelectedApp(app)}
                        >
                          <div className="card-name">
                            {app.applicant?.first_name}{" "}
                            {app.applicant?.last_name}
                          </div>
                          <div className="card-sub">
                            {(app as any).source || "Walk-in"}
                          </div>

                          <div className="card-details">
                            {stage.id === "pooled" && <span>Screen CV</span>}
                            {interviewInfo && (
                              <span
                                className={
                                  interviewInfo.tone
                                    ? `is-${interviewInfo.tone}`
                                    : undefined
                                }
                                title={interviewInfo.title}
                              >
                                {interviewInfo.text}
                              </span>
                            )}
                            {/* {stage.id === "ready_to_endorse" && (
                              <span>Offer accepted 11 Oct</span>
                            )} */}
                          </div>

                          <div className="card-footer">
                            <span className="card-days">
                              {getDaysInStage((app as any).stage_entered_at)}
                            </span>
                            {stage.id !== "pooled" &&
                              stage.id !== "initial_interview" && (
                                <span className="card-201">201 - 4 of 8</span>
                              )}
                          </div>

                          <div
                            className="card-actions"
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: 4,
                              marginTop: 8,
                            }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {stage.id === "pooled" && (
                              <button
                                className="btn-xs btn-primary"
                                onClick={() => {
                                  setSelectedApp(app);
                                  setBookingType("initial");
                                }}
                              >
                                Book interview →
                              </button>
                            )}

                            {canBookFinal && (
                              <button
                                className="btn-xs btn-primary"
                                onClick={() => {
                                  setSelectedApp(app);
                                  setBookingType("final");
                                }}
                              >
                                {finalInterview
                                  ? "Rebook final interview"
                                  : "Book final interview →"}
                              </button>
                            )}

                            {pendingInterview && (
                              <button
                                className="btn-xs btn-primary"
                                onClick={() =>
                                  openRemarks({
                                    interviewId: pendingInterview.id,
                                    interviewType: pendingInterview.type,
                                    applicantName: `${app.applicant?.first_name ?? ""} ${app.applicant?.last_name ?? ""}`.trim(),
                                    scheduledAt: pendingInterview.scheduled_at,
                                    verdict: pendingInterview.result,
                                    remarks: pendingInterview.remarks,
                                    aiSummary: pendingInterview.ai_summary,
                                    aiSummaryAt: pendingInterview.ai_summary_at,
                                  })
                                }
                              >
                                Remarks & verdict
                              </button>
                            )}

                            {NEXT_STAGE[stage.id] && (
                              <button
                                className="btn-xs btn-primary"
                                disabled={busyId === app.id}
                                onClick={() => handleMoveNext(app)}
                              >
                                {busyId === app.id
                                  ? "Moving…"
                                  : `Move to ${STAGES.find((s) => s.id === NEXT_STAGE[stage.id])?.label} →`}
                              </button>
                            )}

                            <Link
                              to={`/applications/${app.id}`}
                              className="btn-xs btn-outline"
                              style={{ textDecoration: "none" }}
                            >
                              View
                            </Link>

                            {!NO_MRF_MOVE.includes(stage.id) && (
                              <button
                                className="btn-xs btn-outline"
                                onClick={() => setMovingApp(app)}
                              >
                                Move to another MRF
                              </button>
                            )}

                            <button
                              className="btn-xs btn-outline"
                              onClick={() => setWithdrawApp(app)}
                            >
                              Withdraw
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Side Drawer (Right Panel) */}
          {selectedApp && (
            <div className="side-drawer">
              <div className="drawer-header">
                <span className="drawer-id">
                  APP-{selectedApp.id.substring(0, 4).toUpperCase()}
                </span>
                <button
                  className="drawer-close"
                  onClick={() => setSelectedApp(null)}
                >
                  ×
                </button>
              </div>

              <h2 className="drawer-name">
                {selectedApp.applicant?.first_name}{" "}
                {selectedApp.applicant?.last_name}
              </h2>

              <div className="drawer-tags">
                <span className="tag tag-blue">
                  {STAGES.find((s) => s.id === selectedApp.stage)?.label}
                </span>
              </div>

              <div className="drawer-grid">
                <span className="meta-label">Source</span>
                <span>{(selectedApp as any).source || "JobStreet"}</span>

                <span className="meta-label">Now</span>
                <span>
                  {STAGES.find((s) => s.id === selectedApp.stage)?.sub}
                </span>

                <span className="meta-label">In this stage</span>
                <span>
                  {getDaysInStage((selectedApp as any).stage_entered_at)}
                </span>
              </div>

              {(selectedApp.interviews?.length ?? 0) > 0 && (
                <div style={{ marginTop: 16 }}>
                  <span className="meta-label">Interviews</span>
                  {[...(selectedApp.interviews ?? [])]
                    .sort((a, b) =>
                      a.type === "initial" ? -1 : b.type === "initial" ? 1 : 0,
                    )
                    .map((i) => (
                      <div
                        key={i.id}
                        style={{
                          marginTop: 8,
                          padding: 10,
                          border: "1px solid #e2e8f0",
                          borderRadius: 8,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          <strong style={{ fontSize: 13 }}>
                            {i.type === "initial" ? "Initial" : "Final"}{" "}
                            interview
                          </strong>
                          <span
                            className={`badge ${
                              i.result === "passed"
                                ? "badge-green"
                                : i.result === "not_passed"
                                  ? "badge-red"
                                  : "badge-yellow"
                            }`}
                          >
                            {i.result === "passed"
                              ? "Passed"
                              : i.result === "not_passed"
                                ? "Not passed"
                                : "Pending"}
                          </span>
                        </div>

                        {i.remarks && (
                          <p
                            style={{
                              margin: "6px 0 0",
                              fontSize: 13,
                              whiteSpace: "pre-wrap",
                            }}
                          >
                            {i.remarks}
                          </p>
                        )}
                        {i.decided_at && (
                          <div
                            className="text-sm text-muted"
                            style={{ marginTop: 4 }}
                          >
                            Decided{" "}
                            {new Date(i.decided_at).toLocaleDateString(
                              "en-PH",
                              {
                                dateStyle: "medium",
                              },
                            )}
                          </div>
                        )}

                        <button
                          className="btn-xs btn-outline"
                          style={{ marginTop: 8 }}
                          onClick={() =>
                            openRemarks({
                              interviewId: i.id,
                              interviewType: i.type,
                              applicantName: `${selectedApp.applicant?.first_name ?? ""} ${selectedApp.applicant?.last_name ?? ""}`.trim(),
                              scheduledAt: i.scheduled_at,
                              verdict: i.result,
                              remarks: i.remarks,
                              aiSummary: i.ai_summary,
                              aiSummaryAt: i.ai_summary_at,
                            })
                          }
                        >
                          {i.result === "pending" && !i.remarks
                            ? "Remarks & verdict"
                            : "Edit remarks & verdict"}
                        </button>
                      </div>
                    ))}
                </div>
              )}

              <div className="drawer-actions">
                {selectedApp.stage === "pooled" && (
                  <button
                    className="btn-expand-primary"
                    onClick={() => setBookingType("initial")}
                  >
                    Book Initial Interview
                  </button>
                )}

                {selectedApp.stage === "final_interview" &&
                  !selectedApp.interviews?.some(
                    (i) => i.type === "final" && i.result !== "not_passed",
                  ) && (
                    <button
                      className="btn-expand-primary"
                      onClick={() => setBookingType("final")}
                    >
                      Book Final Interview
                    </button>
                  )}
                  
                <Link
                  to={`/applications/${selectedApp.id}`}
                  className="btn-expand-outline"
                  style={{ textDecoration: "none", textAlign: "center" }}
                >
                  Open full record
                </Link>
                <button
                  className="btn-expand-danger"
                  onClick={() => setWithdrawApp(selectedApp)}
                >
                  Mark withdrawn
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dialog at Toast should be outside the header card */}
      {showBatchDialog && mrf && (
        <BatchEndorsementDialog
          mrf={mrf}
          ready={ready}
          onConfirm={handleEndorseBatch}
          onCancel={() => setShowBatchDialog(false)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}

      {bookingType && selectedApp && (
        <ScheduleInterviewModal
          applicationId={selectedApp.id}
          interviewType={bookingType}
          onClose={() => setBookingType(null)}
          onSuccess={async () => {
            const type = bookingType;
            setBookingType(null);
            await reloadBoard();
            showToast(
              type === "final"
                ? "Final interview booked!"
                : "Interview booked successfully!",
            );
          }}
        />
      )}

      {withdrawApp && (
        <WithdrawModal
          applicantName={`${withdrawApp.applicant?.first_name} ${withdrawApp.applicant?.last_name}`}
          onCancel={() => setWithdrawApp(null)}
          onConfirm={async (reason) => {
            try {
              await releaseApplication(
                withdrawApp.id,
                "withdrawn",
                reason || undefined,
              );
              setWithdrawApp(null);
              setSelectedApp(null);
              // Reload board
              if (!mrfId) return;
              const [mrfData, appsData] = await Promise.all([
                getMrf(mrfId),
                listApplicationsByMrf(mrfId),
              ]);
              setMrf(mrfData);
              setApplications(appsData);
            } catch (err: any) {
              alert(
                "Failed to mark withdrawn: " +
                  (err.response?.data?.error || err.message),
              );
            }
          }}
        />
      )}

      {movingApp && (
        <MoveToMrfModal
          applicationId={movingApp.id}
          currentMrfId={movingApp.mrf_id}
          onCancel={() => setMovingApp(null)}
          onSuccess={async () => {
            const name =
              `${movingApp.applicant?.first_name ?? ""} ${movingApp.applicant?.last_name ?? ""}`.trim();
            if (selectedApp?.id === movingApp.id) setSelectedApp(null);
            setMovingApp(null);
            await reloadBoard();
            showToast(`${name} moved to another MRF`);
          }}
        />
      )}

    </div>
  );
}
