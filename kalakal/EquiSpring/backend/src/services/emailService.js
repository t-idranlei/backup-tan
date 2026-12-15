const EMAIL_API_URL = process.env.EMAIL_API_URL || 'http://10.11.1.135/emailAPI/send.php';
const { LOGO_ICON_B64 } = require('./emailAssets');
const EMAIL_API_KEY = process.env.EMAIL_API_KEY || '';
const SMTP_FROM_EMAIL = process.env.SMTP_FROM_EMAIL || '';
const EMAIL_API_TIMEOUT_MS = Number(process.env.EMAIL_API_TIMEOUT_MS || 8000);

async function sendEmail({ to, subject, html, from }) {
  if (!EMAIL_API_KEY) {
    throw new Error('EMAIL_API_KEY is not set — see backend/.env');
  }

  const recipients = Array.isArray(to) ? to : [to];
  const effectiveFrom = from || SMTP_FROM_EMAIL || undefined;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), EMAIL_API_TIMEOUT_MS);

  let res;
  try {
    res = await fetch(EMAIL_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': EMAIL_API_KEY,
      },
      body: JSON.stringify({
        to: recipients,
        subject,
        html,
        ...(effectiveFrom ? { from: effectiveFrom } : {}),
      }),
      signal: controller.signal,
    });
  } catch (err) {
    throw new Error(
      err.name === 'AbortError'
        ? `emailAPI request timed out after ${EMAIL_API_TIMEOUT_MS}ms`
        : `Couldn't reach emailAPI: ${err.message}`
    );
  } finally {
    clearTimeout(timeout);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.error || `emailAPI responded with HTTP ${res.status}`);
  }
  return data;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function frontendBase() {
  const base = process.env.FRONTEND_URL || 'http://localhost:5173';
  return base.replace(/\/+$/, '');
}

function loginUrl() {
  return `${frontendBase()}/login`;
}

function brandAssetUrl(which = 'icon') {
  return LOGO_ICON_B64;
}

function emailHeaderHtml() {
  return `
    <table role="presentation" width="100%" style="border-collapse:collapse; background:#ffffff; border:1px solid #e5e7eb; border-bottom:none; border-radius:10px 10px 0 0;">
      <tr>
        <td style="padding:16px 24px;">
          <span style="color:#1A56DB; font-size:18px; font-weight:700; font-family:Arial,Helvetica,sans-serif;">EquiSpring</span>
        </td>
      </tr>
    </table>
  `;
}

function accountCreatedHtml({ name, username, password, url }) {
  return `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 480px; margin: 0 auto; color: #1f2937;">
      ${emailHeaderHtml()}
      <div style="border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px; padding: 24px;">
        <p style="font-size: 15px;">Hi ${escapeHtml(name)},</p>
        <p style="font-size: 15px;">An EquiSpring account has been created for you. Here are your sign-in details:</p>
        <table style="width:100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
          <tr>
            <td style="padding:6px 0; color:#6b7280;">Username</td>
            <td style="padding:6px 0; font-weight:600;">${escapeHtml(username)}</td>
          </tr>
          <tr>
            <td style="padding:6px 0; color:#6b7280;">Temporary password</td>
            <td style="padding:6px 0; font-weight:600;">${escapeHtml(password)}</td>
          </tr>
        </table>
        <p>
          <a href="${url}" style="display:inline-block; background:#1A56DB; color:#fff; text-decoration:none; padding:10px 18px; border-radius:8px; font-size:14px; font-weight:600;">
            Sign in to EquiSpring
          </a>
        </p>
        <p style="font-size: 13px; color:#6b7280; margin-top: 20px;">
          For your security, please sign in and change this password as soon as possible.
        </p>
      </div>
      <p style="font-size: 12px; color: #9ca3af; text-align:center; margin-top: 16px;">
        This is an automated message from EquiSpring. If you weren't expecting this, contact DIO.
      </p>
    </div>
  `;
}

function newEmployeeHtml({ employeeName, eid, department, site, registeredAt }) {
  return `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 520px; margin: 0 auto; color: #1f2937;">
      ${emailHeaderHtml()}
      <div style="border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px; padding: 24px;">
        <h2 style="font-size: 18px; margin: 0 0 8px 0; color: #1f2937;">New Employee Registered</h2>
        <p style="font-size: 14px; color: #6b7280; margin: 0 0 20px 0;">
          A new temporary ID request has been submitted.
        </p>
        <table style="width:100%; border-collapse: collapse; font-size: 14px;">
          <tr>
            <td style="padding:8px 0; color:#6b7280; width:40%;">Name</td>
            <td style="padding:8px 0; font-weight:600;">${escapeHtml(employeeName)}</td>
          </tr>
          <tr>
            <td style="padding:8px 0; color:#6b7280;">Employee ID</td>
            <td style="padding:8px 0; font-weight:600;">${escapeHtml(eid)}</td>
          </tr>
          <tr>
            <td style="padding:8px 0; color:#6b7280;">Department</td>
            <td style="padding:8px 0; font-weight:600;">${escapeHtml(department || 'N/A')}</td>
          </tr>
          <tr>
            <td style="padding:8px 0; color:#6b7280;">Site</td>
            <td style="padding:8px 0; font-weight:600;">${escapeHtml(site || 'N/A')}</td>
          </tr>
          <tr>
            <td style="padding:8px 0; color:#6b7280;">Registered At</td>
            <td style="padding:8px 0; font-weight:600;">${escapeHtml(registeredAt)}</td>
          </tr>
        </table>
        <p style="font-size: 13px; color:#6b7280; margin-top: 20px;">
          Sign in to EquiSpring to review and print the temporary ID.
        </p>
      </div>
      <p style="font-size: 12px; color: #9ca3af; text-align:center; margin-top: 16px;">
        This is an automated message from EquiSpring.
      </p>
    </div>
  `;
}

function idPrintedHtml({ employeeName, eid, site, printedBy, printedAt }) {
  return `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 520px; margin: 0 auto; color: #1f2937;">
      ${emailHeaderHtml()}
      <div style="border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px; padding: 24px;">
        <h2 style="font-size: 18px; margin: 0 0 8px 0; color: #1f2937;">Temporary ID Printed</h2>
        <p style="font-size: 14px; color: #6b7280; margin: 0 0 20px 0;">
          A temporary ID has been printed.
        </p>
        <table style="width:100%; border-collapse: collapse; font-size: 14px;">
          <tr>
            <td style="padding:8px 0; color:#6b7280; width:40%;">Name</td>
            <td style="padding:8px 0; font-weight:600;">${escapeHtml(employeeName)}</td>
          </tr>
          <tr>
            <td style="padding:8px 0; color:#6b7280;">Employee ID</td>
            <td style="padding:8px 0; font-weight:600;">${escapeHtml(eid)}</td>
          </tr>
          <tr>
            <td style="padding:8px 0; color:#6b7280;">Site</td>
            <td style="padding:8px 0; font-weight:600;">${escapeHtml(site || 'N/A')}</td>
          </tr>
          <tr>
            <td style="padding:8px 0; color:#6b7280;">Printed By</td>
            <td style="padding:8px 0; font-weight:600;">${escapeHtml(printedBy)}</td>
          </tr>
          <tr>
            <td style="padding:8px 0; color:#6b7280;">Printed At</td>
            <td style="padding:8px 0; font-weight:600;">${escapeHtml(printedAt)}</td>
          </tr>
        </table>
      </div>
      <p style="font-size: 12px; color: #9ca3af; text-align:center; margin-top: 16px;">
        This is an automated message from EquiSpring.
      </p>
    </div>
  `;
}

module.exports = {
  sendEmail,
  escapeHtml,
  frontendBase,
  loginUrl,
  brandAssetUrl,
  emailHeaderHtml,
  accountCreatedHtml,
  newEmployeeHtml,
  idPrintedHtml,
};