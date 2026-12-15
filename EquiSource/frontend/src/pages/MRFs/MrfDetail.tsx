import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  RotateCcw,
  AlertCircle,
  FileText,
  Pencil,
  Send,
  Paperclip, // <-- IDINAGDAG
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { JdPreview } from '../../components/jd/JdPreview';

export function MrfDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mrf, setMrf] = useState<any>(null);
  const [viewJdId, setViewJdId] = useState<number | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  // Decision panel state
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchMrf = async () => {
    try {
      const res = await api.get(`/api/mrfs/${id}`);
      setMrf(res.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load MRF');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMrf();
  }, [id]);

  if (loading)
    return (
      <AppShell>
        <div style={{ padding: 40 }}>Loading...</div>
      </AppShell>
    );
  if (error)
    return (
      <AppShell>
        <div className="notice notice-danger m-6">{error}</div>
      </AppShell>
    );
  if (!mrf) return null;

  const latestCycle = mrf.approvals?.length
    ? Math.max(...mrf.approvals.map((a: any) => a.cycle ?? 1))
    : 1;

  const visibleApprovals = showHistory
    ? mrf.approvals
    : mrf.approvals?.filter((a: any) => (a.cycle ?? 1) === latestCycle);

  const currentStep = mrf.approvals?.find(
    (a: any) => a.cycle === latestCycle && a.step === mrf.current_step && a.decision === 'Pending'
  );
  const isOpen = mrf.status === 'Submitted' || mrf.status === 'In Review';

  // H6/C3 Fix: Guard against SysAdmin and Requestors seeing buttons they can't use
  const isSysAdmin = user?.roles?.includes('SysAdmin');
  const isRequestor = user?.id === mrf.requestor_id;
  const isSelfApprover =
    isRequestor &&
    user?.department_id === mrf.department_id &&
    ['Manager', 'Senior Manager'].includes(user?.position || '');

  const canDecide =
    isOpen &&
    !!currentStep &&
    !(isSysAdmin && !isRequestor) &&
    (!isRequestor || isSelfApprover) &&
    ((currentStep.role === 'Manager' &&
      (user?.position === 'Manager' || user?.position === 'Senior Manager') &&
      (user as any)?.department_id === mrf.department_id) ||
      // Sales step
      (currentStep.role === 'Sales' &&
        user?.position === 'Manager' &&
        (user as any)?.department_id === 10) ||
      // HR Head step
      (currentStep.role === 'HR Head' &&
        user?.position === 'Manager' &&
        (user as any)?.department_id === 5) ||
      // Finance Head step
      (currentStep.role === 'Finance Head' &&
        user?.position === 'Manager' &&
        (user as any)?.department_id === 4) ||
      // Recruitment step
      (currentStep.role === 'Recruitment' &&
        (user?.position === 'Manager' || user?.position === 'Recruitment Head') &&
        (user as any)?.department_id === 9));

  async function handleDecision(decision: 'Approved' | 'Returned' | 'Rejected') {
    if ((decision === 'Returned' || decision === 'Rejected') && !remarks.trim()) {
      alert('Please provide remarks for this action.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/api/mrfs/${mrf.id}/decide`, { decision, remarks });
      await fetchMrf();
      setRemarks('');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to submit decision');
    } finally {
      setSubmitting(false);
    }
  }

  const stepBadge =
    mrf.status === 'Submitted' || mrf.status === 'In Review'
      ? 'Waiting on ' + currentStep?.role
      : mrf.status;

  async function handleSubmitDraft() {
    if (!confirm('Submit this MRF for approval? You cannot edit it after submitting.')) return;
    setSubmitting(true);
    try {
      await api.post(`/api/mrfs/${mrf.id}/submit`);
      await fetchMrf();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to submit MRF');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell>
      <div className="page-header">
        <div className="jd-header-left">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/mrfs')}>
            <ArrowLeft size={16} />
          </button>
          <div>
            <p className="label-uppercase text-muted">MRF · Request Details</p>
            <div></div>
            <h1 className="mono">{mrf.mrf_number}</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="badge badge-warning">{stepBadge}</span>
              <span className="text-muted text-sm">
                {mrf.request_type} ·{' '}
                {mrf.sites?.reduce((sum: number, s: any) => sum + s.headcount, 0)} seats
              </span>
            </div>
          </div>
        </div>

        {/* EDIT BUTTON — Show only if Returned and Requestor */}
        {mrf.status === 'Returned' && mrf.requestor_id === user?.id && (
          <button className="btn btn-primary" onClick={() => navigate(`/mrfs/${mrf.id}/edit`)}>
            <RotateCcw size={16} /> Revise & Resubmit
          </button>
        )}

        {/* SUBMIT BUTTON — Show only if Draft and Requestor */}
        {mrf.status === 'Draft' && mrf.requestor_id === user?.id && (
          <div className="flex gap-2">
            <button className="btn btn-secondary" onClick={() => navigate(`/mrfs/${mrf.id}/edit`)}>
              <Pencil size={16} /> Edit Draft
            </button>
            <button className="btn btn-primary" onClick={handleSubmitDraft} disabled={submitting}>
              <Send size={16} /> Submit for Approval
            </button>
          </div>
        )}
      </div>

      {error && <div className="notice notice-danger mb-6">{error}</div>}

      <div className="layout-split mt-6">
        {/* LEFT COLUMN */}
        <div className="layout-main">
          {/* Request Card */}
          <div
            className="card mb-6"
            style={{ background: 'var(--blue-50)', borderColor: 'var(--blue-100)' }}
          >
            <div className="card-header flex justify-between">
              <h3 className="card-title">Request</h3>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setViewJdId(mrf.position?.id)}
              >
                <FileText size={14} /> View JD
              </button>
            </div>

            <div className="card-body grid-2-col">
              <div>
                <div className="text-muted text-xs">Request Type</div>
                <div className="font-bold">{mrf.request_type}</div>
              </div>
              <div>
                <div className="text-muted text-xs">Position</div>
                <div className="font-bold">
                  {mrf.position?.job_id} — {mrf.position?.job_title}
                </div>
              </div>
              <div>
                <div className="text-muted text-xs">Department</div>
                <div>{mrf.department?.name || '—'}</div>
              </div>
              <div>
                <div className="text-muted text-xs">Business Unit</div>
                <div>{mrf.business_unit || '—'}</div>
              </div>
              <div>
                <div className="text-muted text-xs">Campaign</div>
                <div>{mrf.campaign || '—'}</div>
              </div>
              <div>
                <div className="text-muted text-xs">Rank · Pay Band</div>
                <div>
                  {mrf.rank || '—'} · {mrf.pay_band || '—'}
                </div>
              </div>
              <div>
                <div className="text-muted text-xs">Hiring Track</div>
                <div>{mrf.hiring_track || '—'}</div>
              </div>
              <div>
                <div className="text-muted text-xs">Equipment Kit</div>
                <div>{mrf.equipment_kit || 'No kit yet'}</div>
              </div>
              <div>
                <div className="text-muted text-xs">Date Needed</div>
                <div>{mrf.date_needed ? new Date(mrf.date_needed).toLocaleDateString() : '—'}</div>
              </div>

              {/* BAGONG FIELDS: Type of Employment at Hiring Type */}
              <div>
                <div className="text-muted text-xs">Type of Employment</div>
                <div>{mrf.employment_type || '—'}</div>
              </div>
              <div>
                <div className="text-muted text-xs">Hiring Type</div>
                <div>{mrf.hiring_type || '—'}</div>
              </div>

              {/* REASON & ATTACHMENTS */}
              <div className="jd-full-width">
                <div className="text-muted text-xs">Reason</div>
                <div>{mrf.reason || '—'}</div>

                {/* Listahan ng multiple attachments */}
                {mrf.reason_attachments && mrf.reason_attachments.length > 0 && (
                  <div className="mt-4">
                    <div className="text-muted text-xs mb-2">Attachments</div>
                    <div className="flex flex-col gap-2">
                      {mrf.reason_attachments.map((att: any) => (
                        <div
                          key={att.id}
                          className="file-upload-item"
                          style={{ width: 'fit-content', padding: 'var(--sp-2) var(--sp-3)' }}
                        >
                          <div className="file-upload-item-info">
                            <Paperclip className="file-upload-item-icon" size={16} />
                            <div>
                              <div
                                className="file-upload-item-name"
                                style={{ fontSize: 'var(--fs-sm)' }}
                              >
                                {att.original_name}
                              </div>
                              <a
                                href={`${import.meta.env.VITE_API_URL}/${att.file_path}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="file-upload-item-link"
                              >
                                View file
                              </a>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {mrf.request_type === 'Replacement' && mrf.replaced_employee && (
                <>
                  <div>
                    <div className="text-muted text-xs">Replaced Employee</div>
                    <div>
                      {mrf.replaced_employee.name} ({mrf.replaced_employee.eid})
                    </div>
                  </div>
                  <div>
                    <div className="text-muted text-xs">Last Day</div>
                    <div>
                      {mrf.replaced_last_day
                        ? new Date(mrf.replaced_last_day).toLocaleDateString()
                        : '—'}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Approval Trail */}
          <div className="card mb-6">
            <div
              className="card-header"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <h3 className="card-title" style={{ margin: 0 }}>
                Approval trail
              </h3>
              {latestCycle > 1 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowHistory((v) => !v)}
                  data-shortcut="cancel"
                >
                  {showHistory ? 'Hide previous cycles' : `Show previous cycles`}
                </button>
              )}
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Step</th>
                    <th>Role</th>
                    <th>Approver</th>
                    <th>Decision</th>
                    <th>When</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleApprovals?.map((approval: any) => (
                    <tr key={approval.id}>
                      <td>{approval.step}</td>
                      <td>{approval.role}</td>
                      <td>{approval.approver?.name || '—'}</td>
                      <td>
                        {approval.decision === 'Pending' && (
                          <span className="badge badge-warning">Pending</span>
                        )}
                        {approval.decision === 'Approved' && (
                          <span className="badge badge-success">Approved</span>
                        )}
                        {approval.decision === 'Returned' && (
                          <span className="badge badge-warning">Returned</span>
                        )}
                        {approval.decision === 'Rejected' && (
                          <span className="badge badge-danger">Rejected</span>
                        )}
                      </td>
                      <td>
                        {approval.decided_at ? new Date(approval.decided_at).toLocaleString() : '—'}
                      </td>
                      <td>{approval.remarks || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="layout-side">
          {/* DECISION PANEL OR STATUS NOTICES */}
          {canDecide ? (
            <div className="card mb-4">
              <div className="card-header">
                <h3 className="card-title text-sm">Your decision</h3>
              </div>
              <div className="card-body">
                <div className="form-group mb-4">
                  <label className="form-label text-sm">Remarks</label>
                  <textarea
                    className="form-textarea"
                    rows={3}
                    placeholder="Required to return or reject."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    className="btn btn-primary"
                    onClick={() => handleDecision('Approved')}
                    disabled={submitting}
                  >
                    <CheckCircle2 size={16} /> Approve MRF
                  </button>
                  <button
                    className="btn btn-secondary"
                    onClick={() => handleDecision('Returned')}
                    disabled={submitting}
                  >
                    <RotateCcw size={16} /> Return for changes
                  </button>
                  <button
                    className="btn btn-danger-outline"
                    onClick={() => handleDecision('Rejected')}
                    disabled={submitting}
                  >
                    <XCircle size={16} /> Reject
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* STATUS ALERTS FOR NON-APPROVERS OR CLOSED STATES */
            <>
              {mrf.status === 'Draft' && (
                <div className="notice notice-warning mb-4">
                  <AlertCircle size={18} />
                  <div>
                    <strong>This MRF is a Draft.</strong> Submit it to start the approval flow.
                  </div>
                </div>
              )}

              {mrf.status === 'Approved' && (
                <div className="notice notice-success mb-4">
                  <CheckCircle2 size={18} />
                  <div>
                    <strong>Fully Approved.</strong> This MRF is now closed and ready for
                    recruitment.
                  </div>
                </div>
              )}

              {mrf.status === 'Rejected' && (
                <div className="notice notice-danger mb-4">
                  <XCircle size={18} />
                  <div>
                    <strong>This MRF was Rejected.</strong> No further action is needed.
                  </div>
                </div>
              )}

              {mrf.status === 'Returned' && (
                <div className="notice notice-warning mb-4">
                  <RotateCcw size={18} />
                  <div>
                    <strong>This MRF was Returned for revision.</strong>
                    {mrf.requestor_id === user?.id
                      ? ' Please click "Revise & Resubmit" at the top.'
                      : ' Waiting for the requestor to resubmit.'}
                  </div>
                </div>
              )}

              {(mrf.status === 'Submitted' || mrf.status === 'In Review') && (
                <div className="notice notice-info mb-4">
                  <AlertCircle size={18} />
                  <div>
                    Waiting for{' '}
                    <strong>
                      {currentStep?.role === 'Manager'
                        ? `${mrf.department?.name || ''} Manager`
                        : currentStep?.role}
                    </strong>{' '}
                    approval. You can't decide on this step.
                  </div>
                </div>
              )}
            </>
          )}

          {/* Seats by site */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title text-sm">Seats by site</h3>
            </div>
            <div className="card-body">
              {mrf.sites?.map((site: any) => (
                <div key={site.id} className="mb-3">
                  <div className="flex justify-between text-sm mb-1">
                    <span>{site.site}</span>
                    <span>
                      {site.filled} / {site.headcount} filled
                    </span>
                  </div>
                  <div style={{ background: 'var(--neutral-bg)', height: 6, borderRadius: 3 }}>
                    <div
                      style={{
                        background: 'var(--blue-600)',
                        height: 6,
                        borderRadius: 3,
                        width: `${(site.filled / site.headcount) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {viewJdId && <JdPreview jdId={viewJdId} onClose={() => setViewJdId(null)} />}
    </AppShell>
  );
}
