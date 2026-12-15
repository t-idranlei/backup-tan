import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getMrf, endorseBatch } from "../api/mrfs";
import { listApplicationsByMrf } from "../api/applications";
import { type Mrf } from "../types/mrf";
import { BatchEndorsementDialog } from "../components/BatchEndorsementDialog";
import { ScheduleInterviewModal } from "../components/ScheduleInterviewModal";
import { type Application, type ApplicationStage } from "../types/application";

const STAGES: { id: ApplicationStage; label: string; sub: string }[] = [
  { id: "pooled", label: "Pooled", sub: "Screen and book" },
  { id: "initial_interview", label: "Initial Interview", sub: "Recruitment" },
  { id: "final_interview", label: "Final Interview", sub: "Operations" },
  { id: "job_offer", label: "Job Offer", sub: "Seat held" },
  { id: "ready_to_endorse", label: "Ready to Endorse", sub: "Offer accepted" },
  { id: "endorsed", label: "Endorsed", sub: "Waiting for batch" },
  { id: "hired", label: "Hired", sub: "Onboarding" },
];

const getDaysInStage = (dateString: string) => {
  if (!dateString) return "1 day";
  const entered = new Date(dateString);
  const today = new Date();
  const diffDays = Math.ceil(
    Math.abs(today.getTime() - entered.getTime()) / (1000 * 60 * 60 * 24),
  );
  return diffDays <= 1 ? "1 day" : `${diffDays} days`;
};

export function KanbanPage() {
  const { mrfId } = useParams<{ mrfId: string }>();
  const [mrf, setMrf] = useState<Mrf | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [showBatchDialog, setShowBatchDialog] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [isBooking, setIsBooking] = useState(false);

  useEffect(() => {
    if (!mrfId) return;
    Promise.all([getMrf(mrfId), listApplicationsByMrf(mrfId)])
      .then(([mrfData, appsData]) => {
        setMrf(mrfData);
        setApplications(appsData);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, [mrfId]);

  if (loading) return <div className="p-6">Loading Kanban...</div>;
  if (!mrf)
    return (
      <div className="p-6">
        MRF not found. <Link to="/mrfs">Go back</Link>
      </div>
    );

  const active = applications.filter((a) => a.outcome === "active");
  const ready = active.filter((a) => a.stage === "ready_to_endorse");
  const atOffer = active.filter((a) => a.stage === "job_offer").length;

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
                            {stage.id === "initial_interview" && (
                              <span>Today, 2:00 PM</span>
                            )}
                            {stage.id === "final_interview" && (
                              <span>To schedule with Ops</span>
                            )}
                            {stage.id === "job_offer" && (
                              <span>Offer to prepare</span>
                            )}
                            {stage.id === "ready_to_endorse" && (
                              <span>Offer accepted 11 Oct</span>
                            )}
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

              <div className="drawer-actions">
                {selectedApp.stage === "pooled" && (
                  <button
                    className="btn-expand-primary"
                    onClick={() => setIsBooking(true)} // 👈 IDINAGDAG ITO
                  >
                    Book Initial Interview
                  </button>
                )}
                <Link
                  to={`/applications/${selectedApp.id}`}
                  className="btn-expand-outline"
                  style={{ textDecoration: "none", textAlign: "center" }}
                >
                  Open full record
                </Link>
                <button className="btn-expand-danger">Mark withdrawn</button>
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
          jobOfferCount={atOffer}
          onConfirm={handleEndorseBatch}
          onCancel={() => setShowBatchDialog(false)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}

      {isBooking && selectedApp && (
        <ScheduleInterviewModal
          applicationId={selectedApp.id}
          interviewType="initial"
          onClose={() => setIsBooking(false)}
          onSuccess={() => {
            setIsBooking(false);
            getMrf(mrfId!).then(setMrf);
            listApplicationsByMrf(mrfId!).then(setApplications);
            setToast("Interview booked successfully!");
            setTimeout(() => setToast(null), 3000);
          }}
        />
      )}
    </div>
  );
}
