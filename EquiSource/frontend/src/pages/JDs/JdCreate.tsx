import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Send, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { JdDocHeader, JdDocFooter } from '../../components/jd/JdDocHeader';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { IMMEDIATE_SUPERVISOR, reportsToLabel } from '../../utils/jd';

type ListSetter = React.Dispatch<React.SetStateAction<string[]>>;

const L4_POSITIONS = ['Manager', 'Senior Manager', 'Recruitment Head', 'SysAd'];

const splitLines = (text?: string | null) => (text ? text.split('\n') : ['']);

function JdFields({ rows }: { rows: [string, string | undefined][] }) {
  return (
    <table className="jd-fields">
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td className="jd-colon">:</td>
            <td>{value || '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function JdCreate() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const isL4 = L4_POSITIONS.includes(user?.position || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jdStatus, setJdStatus] = useState('Draft');

  const [campaigns, setCampaigns] = useState<{ id: number; name: string }[]>([]);
  const [departments, setDepartments] = useState<
    { id: number; name: string; head?: { id: number; name: string; position: string } }[]
  >([]);

  useEffect(() => {
    const onLoadError = () => setError('Failed to load form options. Please refresh the page.');

    Promise.all([api.get('/api/campaigns'), api.get('/api/departments')])
      .then(([campaignRes, deptRes]) => {
        setCampaigns(campaignRes.data.data);
        const depts = deptRes.data.data;
        setDepartments(depts);

        if (!id && user?.department_id) {
          setForm((prev) => {
            const updatedForm = { ...prev, department_id: String(user.department_id) };
            const selected = depts.find((d: any) => d.id === user.department_id);

            if (selected) {
              if (selected.name === 'Operations') {
                updatedForm.business_unit = 'Operations';
                updatedForm.hiring_track = 'With training';
              } else {
                updatedForm.business_unit = 'Operations Support';
                updatedForm.hiring_track = 'No training';
                updatedForm.campaign = '';
              }
            }
            return updatedForm;
          });
        }
      })
      .catch(onLoadError);
  }, [id, user?.department_id]);

  const [form, setForm] = useState({
    job_title: '',
    department_id: '',
    endorser: '',
    immediate_supervisor: '',
    business_unit: 'Operations',
    services: '',
    campaign: '',
    rank: 'L1',
    pay_band: 'B1',
    hiring_track: 'With training',
    number_of_positions: '',
    supervises: '',
    coordinates_with: '',
    min_education: '',
    experience: '',
    equipment_kit: '',
  });

  const [basicFunctions, setBasicFunctions] = useState<string[]>(['']);
  const [duties, setDuties] = useState<string[]>(['']);
  const [skills, setSkills] = useState<string[]>(['']);

  useEffect(() => {
    if (!id) return;
    api
      .get(`/api/jds/${id}`)
      .then((res) => {
        const jd = res.data.data;
        setForm((prev) => ({
          ...prev,
          job_title: jd.job_title || '',
          department_id: jd.department_id ? String(jd.department_id) : '',
          business_unit: jd.business_unit || prev.business_unit,
          services: jd.services || '',
          campaign: jd.campaign || '',
          rank: jd.rank || prev.rank,
          pay_band: jd.pay_band || prev.pay_band,
          hiring_track: jd.hiring_track || prev.hiring_track,
          number_of_positions: jd.quantity ? String(jd.quantity) : '',
          min_education: jd.min_education || '',
          experience: jd.experience || '',
          equipment_kit: jd.equipment_kit || '',
          supervises: jd.supervises || '',
          coordinates_with: jd.coordinates_with || '',
          endorser: jd.endorser || '',
          immediate_supervisor: jd.immediate_supervisor || '',
        }));
        setBasicFunctions(splitLines(jd.role_summary));
        setDuties(splitLines(jd.key_responsibilities));
        setSkills(splitLines(jd.skills));
        setJdStatus(jd.jd_status);
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load JD'));
  }, [id]);

  function applyDepartmentRules(deptId: string, currentForm: any) {
    const newForm = { ...currentForm };
    const selectedDept = departments.find((d) => d.id.toString() === deptId);
    if (selectedDept) {
      if (selectedDept.name === 'Operations') {
        newForm.business_unit = 'Operations';
        newForm.hiring_track = 'With training';
      } else {
        newForm.business_unit = 'Operations Support';
        newForm.hiring_track = 'No training';
        newForm.campaign = '';
      }
    }
    return newForm;
  }

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    setForm((prev) => {
      let newForm = { ...prev, [name]: value };

      if (name === 'department_id') {
        newForm.endorser = '';
        newForm = applyDepartmentRules(value, newForm);
      }
      return newForm;
    });
  }

  const handleListChange = (setter: ListSetter, index: number, value: string) => {
    setter((prev) => {
      const newList = [...prev];
      newList[index] = value;
      return newList;
    });
  };
  const addListItem = (setter: ListSetter) => setter((prev) => [...prev, '']);
  const removeListItem = (setter: ListSetter, index: number) => {
    setter((prev) => prev.filter((_, i) => i !== index));
  };

  async function handleSave(submitForApproval: boolean) {
    setError(null);
    if (!form.job_title.trim()) {
      setError('Please enter a Position title.');
      return;
    }
    if (!form.department_id) {
      setError('Please select a Department.');
      return;
    }
    if (form.endorser === IMMEDIATE_SUPERVISOR && !form.immediate_supervisor.trim()) {
      setError("Please enter the Immediate Supervisor's name.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...form,
        department_id: Number(form.department_id),
        immediate_supervisor:
          form.endorser === IMMEDIATE_SUPERVISOR ? form.immediate_supervisor.trim() : '',
        quantity: Number(form.number_of_positions) || 1,
        role_summary: basicFunctions.filter(Boolean).join('\n'),
        key_responsibilities: duties.filter(Boolean).join('\n'),
        skills: skills.filter(Boolean).join('\n'),
        submit: submitForApproval,
      };

      if (isEdit) {
        await api.put(`/api/jds/${id}`, payload);
      } else {
        await api.post('/api/jds', payload);
      }
      navigate('/positions');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save JD');
    } finally {
      setLoading(false);
    }
  }

  const selectedDept = departments.find((d) => d.id.toString() === form.department_id);
  const selectedDeptHead = selectedDept?.head;

  return (
    <AppShell>
      <div className="page-header">
        <div className="jd-header-left">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => navigate('/positions')}
            aria-label="Go back"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <p className="label-uppercase text-muted">
              Position catalog › {isEdit ? 'Edit position' : 'New position'}
            </p>
            <h1>{isEdit ? 'Update job description' : 'Create a job description'}</h1>
          </div>
        </div>
      </div>

      {error && (
        <div className="notice notice-danger mb-6" role="alert">
          {error}
        </div>
      )}

      <div className="jd-top-cards mt-6">
        <div className="card">
          <h4 className="text-sm font-bold mb-4">ON THIS PAGE</h4>
          <ol className="step-list">
            <li>
              <span className="step-number">1</span> Position
            </li>
            <li>
              <span className="step-number">2</span> Job description
            </li>
            <li>
              <span className="step-number">3</span> Set up by other teams
            </li>
          </ol>
        </div>

        <div className="card">
          <h4 className="text-sm font-bold mb-4">What happens next</h4>
          <ol className="step-list">
            <li>
              <span className="step-number">1</span> Submit
            </li>
            {isL4 ? (
              <>
                <li>
                  <span className="step-number">2</span> Review and approval <br />
                  <span className="text-muted text-xs">
                    {user?.position === 'Senior Manager'
                      ? 'Self-approved'
                      : 'Senior Manager (if exists)'}
                  </span>
                </li>
                <li>
                  <span className="step-number">3</span> Position goes Active
                </li>
                <li>
                  <span className="step-number">4</span> MRF for headcount
                </li>
              </>
            ) : (
              <>
                <li>
                  <span className="step-number">2</span> Review and approval <br />
                  <span className="text-muted text-xs">Manager</span>
                </li>
                <li>
                  <span className="step-number">3</span> Position goes Active
                </li>
                <li>
                  <span className="step-number">4</span> MRF for headcount
                </li>
              </>
            )}
          </ol>
        </div>
      </div>

      <div className="jd-layout-split mt-6">
        <div className="layout-main">
          <div className="card mb-6">
            <div className="card-header">
              <h3 className="card-title">Identification & Organization</h3>
            </div>
            <div className="card-body grid-2-col">
              <div className="form-group jd-full-width">
                <label htmlFor="job_title" className="form-label form-label-required">
                  Position title
                </label>
                <input
                  id="job_title"
                  type="text"
                  name="job_title"
                  className="form-input"
                  value={form.job_title}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="department_id" className="form-label form-label-required">
                  Department
                </label>
                <select
                  id="department_id"
                  name="department_id"
                  className="form-select"
                  value={form.department_id}
                  onChange={handleChange}
                >
                  <option value="">Select Department</option>
                  {departments.map((d, i) => (
                    <option key={`${d.id}-${i}`} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="business_unit" className="form-label">
                  Business unit
                </label>
                <select
                  id="business_unit"
                  name="business_unit"
                  className="form-select"
                  value={form.business_unit}
                  onChange={handleChange}
                  disabled
                >
                  <option value="Operations">Operations</option>
                  <option value="Operations Support">Operations Support</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="campaign" className="form-label">
                  Section (Campaign)
                </label>
                <select
                  id="campaign"
                  name="campaign"
                  className="form-select"
                  value={form.campaign}
                  onChange={handleChange}
                  disabled={form.business_unit === 'Operations Support'}
                >
                  <option value="">
                    {form.business_unit === 'Operations Support' ? 'N/A' : 'Select Campaign'}
                  </option>
                  {form.business_unit === 'Operations' &&
                    campaigns.map((c, i) => (
                      <option key={`${c.id}-${i}`} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="number_of_positions" className="form-label">
                  Number of Position
                </label>
                <input
                  id="number_of_positions"
                  type="number"
                  name="number_of_positions"
                  className="form-input"
                  value={form.number_of_positions}
                  onChange={handleChange}
                  min="1"
                />
              </div>

              <div className="form-group">
                <label htmlFor="endorser" className="form-label">
                  Reports to
                </label>
                <select
                  id="endorser"
                  name="endorser"
                  className="form-select"
                  value={form.endorser}
                  onChange={handleChange}
                >
                  <option value="">Select who to report to</option>
                  <option value={IMMEDIATE_SUPERVISOR}>Immediate Supervisor</option>
                  {selectedDeptHead && (
                    <option value={`${selectedDeptHead.name} (Dept. Head)`}>
                      {selectedDeptHead.name} (Dept. Head)
                    </option>
                  )}
                  {!selectedDeptHead && form.department_id && (
                    <option value="Department Head">Department Head (TBD)</option>
                  )}
                </select>
              </div>

              {form.endorser === IMMEDIATE_SUPERVISOR && (
                <div className="form-group jd-full-width">
                  <label htmlFor="immediate_supervisor" className="form-label form-label-required">
                    Supervisor's Name
                  </label>
                  <input
                    id="immediate_supervisor"
                    type="text"
                    name="immediate_supervisor"
                    className="form-input"
                    value={form.immediate_supervisor}
                    onChange={handleChange}
                    placeholder="Enter Immediate Supervisor's name"
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="supervises" className="form-label">
                  Supervises
                </label>
                <input
                  id="supervises"
                  type="text"
                  name="supervises"
                  className="form-input"
                  value={form.supervises}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="coordinates_with" className="form-label">
                  Coordinates with
                </label>
                <input
                  id="coordinates_with"
                  type="text"
                  name="coordinates_with"
                  className="form-input"
                  value={form.coordinates_with}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="rank" className="form-label">
                  Rank
                </label>
                <select
                  id="rank"
                  name="rank"
                  className="form-select"
                  value={form.rank}
                  onChange={handleChange}
                >
                  <option value="L1">L1</option>
                  <option value="L2">L2</option>
                  <option value="L3">L3</option>
                  <option value="L4">L4</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="pay_band" className="form-label">
                  Pay band
                </label>
                <select
                  id="pay_band"
                  name="pay_band"
                  className="form-select"
                  value={form.pay_band}
                  onChange={handleChange}
                >
                  <option value="B1">B1</option>
                  <option value="B2">B2</option>
                  <option value="B3">B3</option>
                  <option value="B4">B4</option>
                </select>
              </div>
            </div>
          </div>

          <div className="card mb-6">
            <div className="card-header">
              <h3 className="card-title">Basic Functions</h3>
            </div>
            <div className="card-body">
              {basicFunctions.map((func, i) => (
                <div key={`basic-${i}`} className="jd-list-item">
                  <textarea
                    className="form-textarea"
                    value={func}
                    onChange={(e) => handleListChange(setBasicFunctions, i, e.target.value)}
                    rows={2}
                    aria-label={`Basic Function ${i + 1}`}
                  />
                  <button
                    className="btn btn-ghost"
                    onClick={() => removeListItem(setBasicFunctions, i)}
                    disabled={basicFunctions.length === 1}
                    aria-label="Remove Function"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <button
                className="btn btn-secondary btn-sm jd-btn-add"
                onClick={() => addListItem(setBasicFunctions)}
              >
                <Plus size={14} /> Add Function
              </button>
            </div>
          </div>

          <div className="card mb-6">
            <div className="card-header">
              <h3 className="card-title">Primary Duties and Responsibilities</h3>
            </div>
            <div className="card-body">
              {duties.map((duty, i) => (
                <div key={`duty-${i}`} className="jd-list-item">
                  <textarea
                    className="form-textarea"
                    value={duty}
                    onChange={(e) => handleListChange(setDuties, i, e.target.value)}
                    rows={2}
                    aria-label={`Duty ${i + 1}`}
                  />
                  <button
                    className="btn btn-ghost"
                    onClick={() => removeListItem(setDuties, i)}
                    disabled={duties.length === 1}
                    aria-label="Remove Duty"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <button
                className="btn btn-secondary btn-sm jd-btn-add"
                onClick={() => addListItem(setDuties)}
              >
                <Plus size={14} /> Add Duty
              </button>
            </div>
          </div>

          <div className="card mb-6">
            <div className="card-header">
              <h3 className="card-title">Qualifications</h3>
            </div>
            <div className="card-body">
              <div className="grid-2-col mb-4">
                <div className="form-group">
                  <label htmlFor="min_education" className="form-label">
                    Minimum education
                  </label>
                  <input
                    id="min_education"
                    type="text"
                    name="min_education"
                    className="form-input"
                    value={form.min_education}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="experience" className="form-label">
                    Experience
                  </label>
                  <input
                    id="experience"
                    type="text"
                    name="experience"
                    className="form-input"
                    value={form.experience}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <label className="form-label mb-2 block">Skills and competencies</label>
              {skills.map((skill, i) => (
                <div key={`skill-${i}`} className="jd-list-item">
                  <textarea
                    className="form-textarea"
                    value={skill}
                    onChange={(e) => handleListChange(setSkills, i, e.target.value)}
                    rows={2}
                    aria-label={`Skill ${i + 1}`}
                  />
                  <button
                    className="btn btn-ghost"
                    onClick={() => removeListItem(setSkills, i)}
                    disabled={skills.length === 1}
                    aria-label="Remove Skill"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <button
                className="btn btn-secondary btn-sm jd-btn-add"
                onClick={() => addListItem(setSkills)}
              >
                <Plus size={14} /> Add Skill
              </button>
            </div>
          </div>

          <div className="card mb-6">
            <div className="card-header">
              <h3 className="card-title">Set up by other teams</h3>
            </div>
            <div className="card-body grid-2-col">
              <div className="form-group">
                <label htmlFor="equipment_kit" className="form-label">
                  Equipment kit
                </label>
                <select
                  id="equipment_kit"
                  name="equipment_kit"
                  className="form-select"
                  value={form.equipment_kit}
                  onChange={handleChange}
                >
                  <option value="">No kit yet (Admin to set up)</option>
                  <option value="CSR onsite (6 items)">CSR onsite (6 items)</option>
                  <option value="Back office (5 items)">Back office (5 items)</option>
                  <option value="Team lead (7 items)">Team lead (7 items)</option>
                  <option value="Manager (7 items)">Manager (7 items)</option>
                  <option value="Analyst (5 items)">Analyst (5 items)</option>
                  <option value="Office (5 items)">Office (5 items)</option>
                  <option value="Trainer (6 items)">Trainer (6 items)</option>
                  <option value="IT tech (8 items)">IT tech (8 items)</option>
                </select>
                <p className="form-helper">If none applies, Admin will set this up later.</p>
              </div>

              <div className="form-group">
                <label className="form-label">ERP access</label>
                <input
                  type="text"
                  className="form-input"
                  value="From rank and department"
                  disabled
                  style={{ background: 'var(--blue-50)', color: 'var(--blue-800)' }}
                />
                <p className="form-helper">Automatically assigned based on Rank and Department.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="layout-side">
          <div className="card mb-4 jd-preview-card">
            <div className="card-header jd-preview-card-header">
              <h3 className="card-title text-sm">JD document</h3>
              <span className="badge badge-warning">{jdStatus}</span>
            </div>

            <div className="jd-pages">
              <div className="jd-page">
                <JdDocHeader page={1} total={2} />

                <section className="jd-section">
                  <h3 className="jd-section-title jd-section-title-underline">Identification</h3>
                  <JdFields
                    rows={[
                      ['Position Title', form.job_title],
                      ['Department', selectedDept?.name],
                      ['Section', form.campaign],
                      ['Number of Position', form.number_of_positions],
                    ]}
                  />
                </section>

                <section className="jd-section">
                  <h3 className="jd-section-title jd-section-title-underline">
                    Organizational Relationships
                  </h3>
                  <JdFields
                    rows={[
                      ['Reports To', reportsToLabel(form.endorser, form.immediate_supervisor)],
                      ['Supervises', form.supervises],
                      ['Coordinates with', form.coordinates_with],
                      ['Equipment Kit', form.equipment_kit || 'No kit yet'],
                    ]}
                  />
                </section>

                <section className="jd-section">
                  <h3 className="jd-section-title">Basic Functions</h3>
                  {basicFunctions.filter(Boolean).map((f, i) => (
                    <p key={`preview-basic-${i}`} className="jd-paragraph">
                      {f}
                    </p>
                  ))}
                </section>

                <section className="jd-section">
                  <h3 className="jd-section-title">Primary Duties and Responsibilities</h3>
                  <ol className="jd-ol">
                    {duties.filter(Boolean).map((d, i) => (
                      <li key={`preview-duty-${i}`}>{d}</li>
                    ))}
                  </ol>
                </section>

                <JdDocFooter />
              </div>

              <div className="jd-page">
                <JdDocHeader page={2} total={2} />

                <section className="jd-section">
                  <h3 className="jd-section-title">Qualifications:</h3>
                  <JdFields
                    rows={[
                      ['Education', form.min_education],
                      ['Experience', form.experience],
                    ]}
                  />
                  <h4 className="jd-subsection-title">Skills:</h4>
                  <ul className="jd-ul">
                    {skills.filter(Boolean).map((s, i) => (
                      <li key={`preview-skill-${i}`}>{s}</li>
                    ))}
                  </ul>
                </section>

                <section className="jd-signatures">
                  <div className="jd-sig-row">
                    <div>
                      <div className="jd-sig-caption">Endorsed by:</div>
                      <div className="jd-sig-name">
                        {form.immediate_supervisor
                          ? form.immediate_supervisor
                          : selectedDeptHead?.name || 'NAME'}
                      </div>
                      <div>Immediate Supervisor</div>
                    </div>
                    <div>
                      <div className="jd-sig-caption">Approved by:</div>
                      <div className="jd-sig-name">{selectedDeptHead?.name || 'NAME'}</div>
                      <div>Department Head</div>
                    </div>
                  </div>

                  <div className="jd-sig-ack">
                    <div className="jd-sig-caption">Acknowledged by:</div>
                    <div className="jd-sig-line">Signature over Printed Name</div>
                  </div>
                </section>

                <JdDocFooter />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="sticky-footer">
        <button className="btn btn-ghost" onClick={() => navigate('/positions')}>
          Cancel
        </button>
        <div className="jd-footer-actions">
          <button className="btn btn-primary" onClick={() => handleSave(true)} disabled={loading}>
            <Send size={16} /> {isL4 ? 'Save and approve JD' : 'Submit JD for approval'}
          </button>
        </div>
      </div>
    </AppShell>
  );
}
