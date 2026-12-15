import { useEffect, useState, useRef } from 'react';
import { Printer, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import api from '../../api/axios';
import { JdDocHeader, JdDocFooter } from './JdDocHeader';
import { reportsToLabel } from '../../utils/jd';

interface JdPreviewProps {
  jdId: number;
  onClose: () => void;
}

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

export function JdPreview({ jdId, onClose }: JdPreviewProps) {
  const [jd, setJd] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const modalRef = useRef<HTMLDivElement>(null);

  // M20: Handle Escape key to close the modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // M20: Trap focus inside the modal
  useEffect(() => {
    if (!modalRef.current) return;
    const focusableElements = modalRef.current.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0] as HTMLElement;
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          lastElement.focus();
          e.preventDefault();
        }
      } else {
        if (document.activeElement === lastElement) {
          firstElement.focus();
          e.preventDefault();
        }
      }
    };

    firstElement?.focus();
    document.addEventListener('keydown', handleTab);
    return () => document.removeEventListener('keydown', handleTab);
  }, [loading]);

  useEffect(() => {
    api
      .get(`/api/jds/${jdId}`)
      .then((res) => setJd(res.data.data))
      .catch(() => alert('Failed to load JD'))
      .finally(() => setLoading(false));
  }, [jdId]);

  if (loading || !jd) {
    return createPortal(
      <div className="modal-overlay">
        <div className="modal-content jd-preview-modal" role="dialog" aria-modal="true">
          <div className="modal-header">
            <h3>{loading ? 'Loading...' : 'JD not found'}</h3>
            <button className="btn btn-ghost" onClick={onClose} aria-label="Close dialog">
              <X size={20} />
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  const basicFunctions = jd.role_summary ? jd.role_summary.split('\n') : [];
  const duties = jd.key_responsibilities ? jd.key_responsibilities.split('\n') : [];
  const skills = jd.skills ? jd.skills.split('\n') : [];

  return createPortal(
    <div className="modal-overlay">
      <div
        className="modal-content jd-preview-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="jd-modal-title"
        ref={modalRef}
      >
        <div className="modal-header">
          <h3 id="jd-modal-title">Job Description — {jd.job_title}</h3>
          <div className="flex gap-2">
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                const originalTitle = document.title;
                document.title = `${jd.job_id} - ${jd.job_title}`;
                window.print();
                document.title = originalTitle;
              }}
            >
              <Printer size={14} /> Download PDF
            </button>
            <button className="btn btn-ghost" onClick={onClose} aria-label="Close dialog">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="jd-pages" style={{ overflowY: 'auto', maxHeight: '80vh' }}>
          {/* PAGE 1 */}
          <div className="jd-page">
            <JdDocHeader page={1} total={2} />
            <section className="jd-section">
              <h3 className="jd-section-title jd-section-title-underline">Identification</h3>
              <JdFields
                rows={[
                  ['Position Title', jd.job_title],
                  ['Department', jd.department?.name],
                  ['Section', jd.campaign],
                  ['Number of Position', jd.quantity?.toString()],
                ]}
              />
            </section>
            <section className="jd-section">
              <h3 className="jd-section-title jd-section-title-underline">
                Organizational Relationships
              </h3>
              <JdFields
                rows={[
                  ['Reports To', reportsToLabel(jd.endorser, jd.immediate_supervisor)],
                  ['Supervises', jd.supervises],
                  ['Coordinates with', jd.coordinates_with],
                  ['Equipment Kit', jd.equipment_kit || 'No kit yet'],
                ]}
              />
            </section>
            <section className="jd-section">
              <h3 className="jd-section-title">Basic Functions</h3>
              {basicFunctions.map((f: string, i: number) => (
                <p key={`bf-${i}`} className="jd-paragraph">
                  {f}
                </p>
              ))}
            </section>
            <section className="jd-section">
              <h3 className="jd-section-title">Primary Duties and Responsibilities</h3>
              <ol className="jd-ol">
                {duties.map((d: string, i: number) => (
                  <li key={`duty-${i}`}>{d}</li>
                ))}
              </ol>
            </section>
            <JdDocFooter />
          </div>

          {/* PAGE 2 */}
          <div className="jd-page">
            <JdDocHeader page={2} total={2} />
            <section className="jd-section">
              <h3 className="jd-section-title">Qualifications:</h3>
              <JdFields
                rows={[
                  ['Education', jd.min_education],
                  ['Experience', jd.experience],
                ]}
              />
              <h4 className="jd-subsection-title">Skills:</h4>
              <ul className="jd-ul">
                {skills.map((s: string, i: number) => (
                  <li key={`skill-${i}`}>{s}</li>
                ))}
              </ul>
            </section>
            <section className="jd-signatures">
              <div className="jd-sig-row">
                <div>
                  <div className="jd-sig-caption">Endorsed by:</div>
                  <div className="jd-sig-name">
                    {jd.endorser === 'Immediate Supervisor'
                      ? jd.immediate_supervisor || 'NAME'
                      : jd.department?.head?.name || 'NAME'}
                  </div>
                  <div>Immediate Supervisor</div>
                </div>
                <div>
                  <div className="jd-sig-caption">Approved by:</div>
                  <div className="jd-sig-name">{jd.department?.head?.name || 'NAME'}</div>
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
    </div>,
    document.body
  );
}
