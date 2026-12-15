// Controlled form SF-HRD-07-06 (Job Description), rev. 03.
// Update these values only when HR/IMS issues a new revision of the form.
export const JD_FORM = {
  company: 'EQUICOM SERVICES, INC.',
  title: 'JOB DESCRIPTION',
  code: 'SF-HRD-07-06',
  effectivity: '19-Mar-2025',
  revision: '03',
} as const;

// Column widths measured from the official form (logo | code | date | rev | page)
const COLS = ['28%', '22%', '22%', '14%', '14%'];

export function JdDocHeader({ page, total }: { page: number; total: number }) {
  return (
    <header className="jd-doc-header">
      <div className="jd-doc-company">{JD_FORM.company}</div>
      <table className="jd-doc-header-table">
        <colgroup>
          {COLS.map((w, i) => (
            <col key={i} style={{ width: w }} />
          ))}
        </colgroup>
        <tbody>
          <tr>
            <td rowSpan={2} className="jd-doc-logo-cell">
              <img src="/equiserve_blue_logo.png" alt="EquiServe" />
            </td>
            <td colSpan={4} className="jd-doc-title">
              {JD_FORM.title}
            </td>
          </tr>
          <tr>
            <td>
              <span className="jd-doc-meta-label">Document code:</span>
              <span className="jd-doc-meta-value">{JD_FORM.code}</span>
            </td>
            <td>
              <span className="jd-doc-meta-label">Effectivity date:</span>
              <span className="jd-doc-meta-value">{JD_FORM.effectivity}</span>
            </td>
            <td>
              <span className="jd-doc-meta-label">Revision no.:</span>
              <span className="jd-doc-meta-value jd-doc-center">{JD_FORM.revision}</span>
            </td>
            <td>
              <span className="jd-doc-meta-label">Page:</span>
              <span className="jd-doc-meta-value jd-doc-center jd-doc-page-value">
                <strong>{page}</strong> of <strong>{total}</strong>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </header>
  );
}

export function JdDocFooter() {
  return (
    <footer className="jd-doc-footer">
      <strong>CONFIDENTIAL.</strong> This document is not to be reproduced without the
      permission from the IMS Head and/or President.
    </footer>
  );
}