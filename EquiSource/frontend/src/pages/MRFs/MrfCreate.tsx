import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Send,
  Plus,
  Trash2,
  FileText,
  Paperclip,
  X,
  UploadCloud,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { JdPreview } from '../../components/jd/JdPreview';

export function MrfCreate() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [viewJdId, setViewJdId] = useState<number | null>(null);
  const [positions, setPositions] = useState<any[]>([]);
  const [availableSites, setAvailableSites] = useState<any[]>([]);

  useEffect(() => {
    // Fetch available sites (dynamic from DB)
    api
      .get('/api/sites')
      .then((res) => setAvailableSites(res.data.data))
      .catch((err) => console.error('Failed to load sites:', err));
  }, []);

  const [form, setForm] = useState({
    request_type: 'New Position',
    position_id: '',
    department_id: '',
    date_needed: '',
    reason: '',
    employment_type: '',
    hiring_type: '',
    replaced_employee_id: '',
    replaced_last_day: '',
  });

  const [reasonFiles, setReasonFiles] = useState<File[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<any[]>([]);
  const [sites, setSites] = useState([{ site: 'BND', headcount: 1 }]);

  useEffect(() => {
    if (id) {
      api.get(`/api/mrfs/${id}`).then((res) => {
        const mrf = res.data.data;
        setForm({
          request_type: mrf.request_type,
          position_id: mrf.position_id.toString(),
          department_id: mrf.department_id.toString(),
          date_needed: mrf.date_needed || '',
          reason: mrf.reason || '',
          employment_type: mrf.employment_type || '',
          hiring_type: mrf.hiring_type || '',
          replaced_employee_id: mrf.replaced_employee?.eid || '',
          replaced_last_day: mrf.replaced_last_day || '',
        });
        setSites(mrf.sites.map((s: any) => ({ site: s.site, headcount: s.headcount })));
        if (mrf.reason_attachments && mrf.reason_attachments.length > 0) {
          setExistingAttachments(mrf.reason_attachments);
        }
      });
    }
  }, [id]);

  useEffect(() => {
    const url = user?.department_id
      ? `/api/positions?includeArchived=false&department_id=${user.department_id}&limit=500`
      : `/api/positions?includeArchived=false&limit=500`;

    api
      .get(url)
      .then((res) => {
        setPositions(res.data.data.positions);
        if (!id && user?.department_id) {
          setForm((prev) => ({ ...prev, department_id: String(user.department_id) }));
        }
      })
      .catch(() => setError('Failed to load positions.'));
  }, [id, user?.department_id]);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;

    setForm((prev) => {
      const newForm = { ...prev, [name]: value };

      if (name === 'position_id') {
        const selected = positions.find((p) => p.id.toString() === value);
        if (selected) {
          newForm.department_id = selected.department_id;
        }
      }

      return newForm;
    });
  }

  const handleSiteChange = (index: number, field: string, value: any) => {
    setSites((prev) => {
      const newSites = [...prev];
      newSites[index] = { ...newSites[index], [field]: value };
      return newSites;
    });
  };

  const addSite = () => setSites((prev) => [...prev, { site: '', headcount: 1 }]);
  const removeSite = (index: number) => setSites((prev) => prev.filter((_, i) => i !== index));

  const totalHeadcount = sites.reduce((sum, s) => sum + (Number(s.headcount) || 0), 0);

  const selectedPosition = positions.find((p) => p.id.toString() === form.position_id);

  async function handleSave(submitForApproval: boolean) {
    setError(null);

    if (!form.position_id) return setError('Please select a Position.');
    if (!form.employment_type) return setError('Please select Type of Employment.');
    if (!form.hiring_type) return setError('Please select Hiring Type.');

    const hasReasonText = form.reason.trim() !== '';
    const hasNewFiles = reasonFiles.length > 0;
    const hasExistingFiles = existingAttachments.length > 0;
    if (!hasReasonText && !hasNewFiles && !hasExistingFiles) {
      return setError('Please provide a reason (text or file attachment).');
    }

    if (sites.some((s) => !s.site.trim() || s.headcount < 1))
      return setError('Ensure all sites have a name and at least 1 headcount.');

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('request_type', form.request_type);
      formData.append('position_id', String(Number(form.position_id)));
      formData.append('department_id', String(Number(form.department_id)));
      formData.append('date_needed', form.date_needed || '');
      formData.append('reason', form.reason || '');
      formData.append('employment_type', form.employment_type);
      formData.append('hiring_type', form.hiring_type);
      formData.append(
        'sites',
        JSON.stringify(sites.map((s) => ({ site: s.site, headcount: Number(s.headcount) })))
      );

      if (form.request_type === 'Replacement') {
        formData.append('replaced_employee_eid', form.replaced_employee_id || '');
        formData.append('replaced_last_day', form.replaced_last_day || '');
        formData.append('is_backfill', 'true');
      } else {
        formData.append('is_backfill', 'false');
      }

      if (reasonFiles.length > 0) {
        reasonFiles.forEach((file) => {
          formData.append('reason_attachments', file);
        });
      }

      let mrfId = id;

      if (isEdit) {
        await api.put(`/api/mrfs/${id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        const res = await api.post('/api/mrfs', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        mrfId = res.data.data.id;
      }

      if (submitForApproval) {
        await api.post(`/api/mrfs/${mrfId}/submit`);
      }

      navigate('/mrfs');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save MRF.');
    } finally {
      setLoading(false);
    }
  }

  const approvalSteps =
    form.request_type === 'Replacement'
      ? ['Manager', 'HR Head', 'Recruitment']
      : ['Manager', 'Sales', 'HR Head', 'Finance Head', 'Recruitment'];

  return (
    <AppShell>
      <div className="page-header">
        <div className="jd-header-left">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/mrfs')}>
            <ArrowLeft size={16} />
          </button>
          <div>
            <p className="label-uppercase text-muted">Onboarding › MRF · Manpower requests</p>
            <h1>{isEdit ? 'Revise Manpower Request' : 'Create a Manpower Request'}</h1>
            <p className="text-muted mt-1">
              Request headcount against a position that already exists. Title, rank, business unit
              and hiring track come from the position, so you only fill in what this request needs.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="notice notice-danger mb-6" role="alert">
          {error}
        </div>
      )}

      <div className="layout-split mt-6" style={{ gridTemplateColumns: '1fr 320px' }}>
        <div className="layout-main">
          {/* Request Type */}
          <div className="card mb-6">
            <div className="card-header">
              <h3 className="card-title">Request type</h3>
            </div>
            <div className="card-body radio-cards">
              <label
                className={`radio-card ${form.request_type === 'New Position' ? 'active' : ''}`}
              >
                <input
                  type="radio"
                  name="request_type"
                  value="New Position"
                  checked={form.request_type === 'New Position'}
                  onChange={handleChange}
                />
                <div>
                  <strong>New position or job order</strong>
                  <p className="text-muted text-xs">
                    New headcount from a client job order. Goes to Sales, then HR.
                  </p>
                </div>
              </label>
              <label
                className={`radio-card ${form.request_type === 'Replacement' ? 'active' : ''}`}
              >
                <input
                  type="radio"
                  name="request_type"
                  value="Replacement"
                  checked={form.request_type === 'Replacement'}
                  onChange={handleChange}
                />
                <div>
                  <strong>Replacement</strong>
                  <p className="text-muted text-xs">
                    Fills a seat someone is leaving. Manager, then HR.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Position */}
          <div className="card mb-6">
            <div className="card-header flex justify-between items-start">
              <div>
                <h3 className="card-title">Position</h3>
                <p className="text-muted text-xs mt-1">
                  Only Active positions in your department are listed.
                </p>
              </div>

              {selectedPosition && (
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setViewJdId(selectedPosition.id)}
                >
                  <FileText size={14} /> View JD
                </button>
              )}
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label form-label-required">Position</label>
                <select
                  name="position_id"
                  className="form-select"
                  value={form.position_id}
                  onChange={handleChange}
                >
                  <option value="">Select an active position</option>
                  {positions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.job_id} — {p.job_title}
                    </option>
                  ))}
                </select>
              </div>

              {selectedPosition && (
                <div
                  className="card"
                  style={{
                    background: 'var(--neutral-bg)',
                    border: 'none',
                    marginTop: 'var(--sp-4)',
                  }}
                >
                  <div className="grid-2-col text-xs" style={{ gap: 'var(--sp-4)' }}>
                    <div>
                      <div className="text-muted uppercase font-bold mb-1">Title</div>
                      <div>{selectedPosition.job_title}</div>
                    </div>
                    <div>
                      <div className="text-muted uppercase font-bold mb-1">Department</div>
                      <div>
                        {selectedPosition.department?.name || selectedPosition.department_id || '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted uppercase font-bold mb-1">Business Unit</div>
                      <div>{selectedPosition.business_unit || '—'}</div>
                    </div>
                    <div>
                      <div className="text-muted uppercase font-bold mb-1">Campaign</div>
                      <div>{selectedPosition.campaign || '—'}</div>
                    </div>
                    <div>
                      <div className="text-muted uppercase font-bold mb-1">Rank · Pay Band</div>
                      <div>
                        {selectedPosition.rank || '—'} · {selectedPosition.pay_band || '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted uppercase font-bold mb-1">Hiring Track</div>
                      <div>{selectedPosition.hiring_track || '—'}</div>
                    </div>
                    <div>
                      <div className="text-muted uppercase font-bold mb-1">Equipment Kit</div>
                      <div>{selectedPosition.equipment_kit || 'No kit yet'}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Request Details */}
          <div className="card mb-6">
            <div className="card-header">
              <h3 className="card-title">Request details</h3>
            </div>
            <div className="card-body">
              <label className="form-label form-label-required">Headcount by site</label>
              <div className="table-wrap mb-4">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Site</th>
                      <th>Headcount</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {sites.map((s, i) => (
                      <tr key={i}>
                        <td>
                          <select
                            className="form-select"
                            value={s.site}
                            onChange={(e) => handleSiteChange(i, 'site', e.target.value)}
                          >
                            <option value="">Select site...</option>
                            {availableSites.map((site) => (
                              <option key={site.id} value={site.code}>
                                {site.code} ({site.name})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            type="number"
                            className="form-input"
                            min="1"
                            value={s.headcount}
                            onChange={(e) => handleSiteChange(i, 'headcount', e.target.value)}
                          />
                        </td>
                        <td>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => removeSite(i)}
                            disabled={sites.length === 1}
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={addSite}>
                <Plus size={14} /> Add site
              </button>
              <div className="flex justify-end mt-4 text-sm font-bold">
                Total headcount {totalHeadcount} across {sites.length} sites
              </div>

              <hr className="divider" />

              {/* DATE NEEDED & NEW DROPDOWNS (Internal Movement removed) */}
              <div className="grid-2-col mb-4">
                <div className="form-group">
                  <label className="form-label form-label-required">Date needed</label>
                  <input
                    type="date"
                    name="date_needed"
                    className="form-input"
                    value={form.date_needed}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label form-label-required">Type of Employment</label>
                  <select
                    name="employment_type"
                    className="form-select"
                    value={form.employment_type}
                    onChange={handleChange}
                  >
                    <option value="">Select type...</option>
                    <option value="Probationary">Probationary</option>
                    <option value="Project-based">Project-based</option>
                    <option value="Contractual">Contractual</option>
                    <option value="Reliever">Reliever</option>
                  </select>
                </div>
              </div>

              <div className="grid-2-col mb-4">
                <div className="form-group">
                  <label className="form-label form-label-required">Hiring Type</label>
                  <select
                    name="hiring_type"
                    className="form-select"
                    value={form.hiring_type}
                    onChange={handleChange}
                  >
                    <option value="">Select type...</option>
                    <option value="Direct">Direct</option>
                    <option value="Outsourced">Outsourced</option>
                  </select>
                </div>
                <div className="form-group"></div>
              </div>

              {/* MULTIPLE FILE UPLOAD UI */}
              <div className="mt-2">
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: 'var(--fs-xs)',
                    color: 'var(--text-muted)',
                    marginBottom: 'var(--sp-2)',
                  }}
                >
                  <Paperclip size={12} />
                  Attach files (optional, max 5 files — either text or files is acceptable)
                </label>

                <input
                  type="file"
                  id="reason-file-upload"
                  style={{ display: 'none' }}
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                  multiple // <-- BAGO: payagan multiple
                  onChange={(e) => {
                    const selectedFiles = Array.from(e.target.files || []);
                    // Combine new files with existing, max 5 total
                    const combined = [...reasonFiles, ...selectedFiles].slice(0, 5);
                    setReasonFiles(combined);
                    // Reset input value para pwedeng pumili ulit ng same file kung na-remove
                    e.target.value = '';
                  }}
                />

                {/* List of NEW files */}
                {reasonFiles.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 'var(--sp-2)',
                      marginBottom: 'var(--sp-3)',
                    }}
                  >
                    {reasonFiles.map((file, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: 'var(--sp-3)',
                          background: 'var(--neutral-bg)',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--radius)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                          <FileText style={{ color: 'var(--blue-600)' }} size={20} />
                          <div>
                            <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600 }}>
                              {file.name}
                            </div>
                            <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>
                              {Math.round(file.size / 1024)} KB
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--danger-fg)' }}
                          onClick={() => {
                            setReasonFiles((prev) => prev.filter((_, i) => i !== idx));
                          }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* List of EXISTING attachments (edit mode) */}
                {existingAttachments.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 'var(--sp-2)',
                      marginBottom: 'var(--sp-3)',
                    }}
                  >
                    {existingAttachments.map((att, idx) => (
                      <div
                        key={`existing-${idx}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: 'var(--sp-3)',
                          background: 'var(--neutral-bg)',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--radius)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                          <FileText style={{ color: 'var(--text-muted)' }} size={20} />
                          <div>
                            <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600 }}>
                              {att.original_name}
                            </div>
                            <a
                              href={`/${att.file_path}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                fontSize: 'var(--fs-xs)',
                                color: 'var(--blue-600)',
                                textDecoration: 'underline',
                              }}
                            >
                              View file
                            </a>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Upload Button / Dropzone */}
                {reasonFiles.length < 5 && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 'var(--sp-6)',
                      background: 'var(--neutral-bg)',
                      border: '1px dashed var(--border)',
                      borderRadius: 'var(--radius)',
                      cursor: 'pointer',
                      transition: 'border-color var(--t-fast)',
                    }}
                    onClick={() => document.getElementById('reason-file-upload')?.click()}
                  >
                    <UploadCloud
                      style={{ color: 'var(--text-muted)', marginBottom: 'var(--sp-2)' }}
                      size={24}
                    />
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 600 }}>
                      {reasonFiles.length > 0 ? 'Add more files' : 'Click to upload files'}
                    </div>
                    <div
                      style={{
                        fontSize: 'var(--fs-xs)',
                        color: 'var(--text-muted)',
                        marginTop: '4px',
                      }}
                    >
                      PDF, DOC, DOCX, JPG, PNG, WEBP (max 5 files, 20 MB each)
                    </div>
                  </div>
                )}
              </div>

              {/* Replacement specific fields */}
              {form.request_type === 'Replacement' && (
                <div className="grid-2-col mt-6">
                  <div className="form-group">
                    <label className="form-label form-label-required">
                      Replaced Employee (EID)
                    </label>
                    <input
                      type="text"
                      name="replaced_employee_id"
                      className="form-input"
                      placeholder="Enter EID"
                      value={form.replaced_employee_id}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Day of Work</label>
                    <input
                      type="date"
                      name="replaced_last_day"
                      className="form-input"
                      value={form.replaced_last_day}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: SIDEBAR */}
        <div className="layout-side">
          <div className="card mb-4">
            <div className="card-header">
              <h3 className="card-title text-sm">Approval route</h3>
            </div>
            <div className="card-body">
              <ol className="step-list">
                {approvalSteps.map((role, idx) => (
                  <li key={idx}>
                    <span className="step-number">{idx + 1}</span>
                    <div>
                      <div className="font-bold text-sm">{role}</div>
                      <div className="text-muted text-xs">
                        {role === 'Manager' && 'Prepares and submits'}
                        {role === 'HR Head' && 'Checks the position and pay band'}
                        {role === 'Sales' && 'Approves against the Job Order Request'}
                        {role === 'Finance Head' && 'Budget alignment'}
                        {role === 'Recruitment' && 'Endorses for posting'}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>

      <div className="sticky-footer">
        <button className="btn btn-ghost" onClick={() => navigate('/mrfs')}>
          Cancel
        </button>
        <div className="jd-footer-actions">
          <button
            className="btn btn-secondary"
            onClick={() => handleSave(false)}
            disabled={loading}
          >
            <Save size={16} /> Save draft
          </button>
          <button className="btn btn-primary" onClick={() => handleSave(true)} disabled={loading}>
            <Send size={16} /> Submit MRF
          </button>
        </div>
      </div>
      {viewJdId !== null && <JdPreview jdId={viewJdId} onClose={() => setViewJdId(null)} />}
    </AppShell>
  );
}
