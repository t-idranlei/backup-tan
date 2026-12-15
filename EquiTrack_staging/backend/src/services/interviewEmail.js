// The interview invitation email and the interview's location text.
// Email clients ignore <style> blocks, so every style is inline and layout uses tables.

const { escapeHtml } = require('./emailService');
const { SITE_ADDRESSES, SIGNATURE } = require('../config/recruitmentContact');

// A public https URL for the EquiServe logo. Recipients' mail clients load it from the
// internet, so an address on the office network (10.x) will not show. Empty = text logo.
const LOGO_URL = process.env.EMAIL_LOGO_URL || '';
// Optional: a URL of the recruitment team's whole signature as one picture. When set,
// it replaces the HTML signature below. Same rule as the logo: the address must be
// reachable from the recipient's mail client.
const SIGNATURE_IMAGE_URL = process.env.EMAIL_SIGNATURE_IMAGE_URL || '';

const BLUE = '#1C3488';
const LINK_BLUE = '#0B79D0';
const GRAY = '#7F7F7F';
const FONT = 'Arial, Helvetica, sans-serif';

const siteAddress = (site) => (site?.code && SITE_ADDRESSES[site.code]) || null;

// One-line location for calendar files.
function interviewLocationText(app, interview) {
  if (interview.mode === 'online') return `Google Meet: ${interview.meeting_link || 'link to follow'}`;
  const addr = siteAddress(app.mrf?.site);
  if (!addr) return app.mrf?.site?.name || 'TBD';
  return [addr.label, ...addr.lines].join(', ');
}

function whereHtml(app, interview) {
  if (interview.mode === 'online') {
    const link = interview.meeting_link;
    return link
      ? `Online via Google Meet<br><a href="${escapeHtml(link)}" style="color:${LINK_BLUE};">${escapeHtml(link)}</a>`
      : 'Online via Google Meet (the link will be sent separately)';
  }
  const addr = siteAddress(app.mrf?.site);
  if (!addr) return escapeHtml(app.mrf?.site?.name || 'TBD');
  return [
    `<strong>${escapeHtml(addr.label)}</strong>`,
    ...addr.lines.map(escapeHtml),
    `Contact No: ${escapeHtml(addr.contact)}`,
  ].join('<br>');
}

function detailRow(label, valueHtml) {
  return `
        <tr>
          <td valign="top" style="padding:6px 16px 6px 0;vertical-align:top;font-family:${FONT};font-size:14px;font-weight:bold;white-space:nowrap;">${label}</td>
          <td valign="top" style="padding:6px 0;vertical-align:top;font-family:${FONT};font-size:14px;">${valueHtml}</td>
        </tr>`;
}

function signatureHtml() {
  if (SIGNATURE_IMAGE_URL) {
    // The alt text keeps the contact details readable when images are blocked.
    const alt = `${SIGNATURE.title} · ${SIGNATURE.email}`;
    return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;border-top:1px solid #D9D9D9;padding-top:16px;">
      <tr>
        <td>
          <a href="mailto:${escapeHtml(SIGNATURE.email)}" style="text-decoration:none;border:0;">
            <img src="${escapeHtml(SIGNATURE_IMAGE_URL)}" alt="${escapeHtml(alt)}" width="560" style="display:block;width:560px;max-width:100%;height:auto;border:0;">
          </a>
        </td>
      </tr>
    </table>`;
  }

  const logo = LOGO_URL
    ? `<img src="${escapeHtml(LOGO_URL)}" alt="EquiServe" width="220" style="display:block;width:220px;max-width:100%;height:auto;border:0;">`
    : `<span style="font-family:${FONT};font-size:34px;font-weight:bold;color:${BLUE};letter-spacing:-0.5px;">EquiServe</span>`;

  const offices = SIGNATURE.offices
    .map((o) => `
            <div style="margin-top:6px;">
              <strong>${escapeHtml(o.name)}</strong><br>
              ${escapeHtml(o.phone)}<br>
              ${escapeHtml(o.address)}
            </div>`)
    .join('');

  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;border-top:1px solid #D9D9D9;padding-top:16px;font-family:${FONT};">
      <tr>
        <td valign="top" style="vertical-align:top;padding:8px 24px 0 0;">${logo}</td>
        <td valign="top" style="vertical-align:top;font-family:${FONT};font-size:13px;line-height:1.45;color:${GRAY};">
          <div style="font-size:16px;font-weight:bold;color:${LINK_BLUE};">${escapeHtml(SIGNATURE.title)}</div>
          <a href="mailto:${escapeHtml(SIGNATURE.email)}" style="color:${LINK_BLUE};">${escapeHtml(SIGNATURE.email)}</a>
          ${offices}
        </td>
      </tr>
    </table>`;
}

/**
 * The invitation for one interview. `app` must include applicant and mrf (with site).
 * @returns {{to: string, subject: string, html: string}}
 */
function buildInviteEmail(app, interview) {
  const typeLabel = interview.type === 'initial' ? 'Initial' : 'Final';
  const position = app.mrf?.position_name || 'Position';
  const when = new Date(interview.scheduled_at).toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    dateStyle: 'full',
    timeStyle: 'short',
  });

  const html = `
  <div style="font-family:${FONT};font-size:14px;line-height:1.5;color:#222222;">
    <p>Dear ${escapeHtml(app.applicant.first_name)},</p>
    <p>You are invited for an <strong>${typeLabel} Interview</strong> for the position of <strong>${escapeHtml(position)}</strong>.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="font-family:${FONT};font-size:14px;line-height:1.5;color:#222222;">
      ${detailRow('When:', escapeHtml(when))}
      ${detailRow('Where:', whereHtml(app, interview))}
      ${detailRow('Interviewer:', escapeHtml(interview.interviewer || 'TBD'))}
    </table>
    <p>Please be on time. You may reply to this email if you need to reschedule.</p>
    <p>Thank you,<br>EquiServe Recruitment Team</p>
    ${signatureHtml()}
  </div>`;

  return {
    to: app.applicant.email,
    subject: `${typeLabel} Interview Invitation · ${position}`,
    html,
  };
}

module.exports = { buildInviteEmail, interviewLocationText };
