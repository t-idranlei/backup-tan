// Sends email through the office email API (/var/www/html/emailAPI on 10.11.1.135).
// That API is the only thing allowed to talk to the Gmail relay, so EquiTrack never opens SMTP itself.
// Server-side only: EMAIL_API_KEY must never reach the browser or the logs.

const API_URL = process.env.EMAIL_API_URL || '';
const API_KEY = process.env.EMAIL_API_KEY || '';
const TIMEOUT_MS = Number(process.env.EMAIL_API_TIMEOUT_MS) || 8000;
// Optional. Empty means the email API's default sender is used.
const DEFAULT_FROM = process.env.RECRUITMENT_DEPT_EMAIL || 'equiserve.ats@equicomservices.com';
// Optional safety switch for staging: when set, EVERY email goes to this address instead
// of the real recipients, so tests never reach real applicants.
const REDIRECT_TO = process.env.EMAIL_REDIRECT_TO || '';

const isEmailConfigured = () => Boolean(API_URL && API_KEY);

const fail = (message, status) => Object.assign(new Error(message), { status });

// Escapes text before it goes into an HTML email (names, notes, anything a user typed).
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const asList = (value) =>
  (Array.isArray(value) ? value : [value]).map((v) => String(v ?? '').trim()).filter(Boolean);

/**
 * Sends one email. Resolves when the email API accepted it; throws an Error with .status otherwise.
 * @param {{to: string|string[], subject: string, html: string, from?: string, bcc?: string|string[],
 *          attachments?: {filename: string, type: string, content: string}[]}} message
 *        attachments[].content is base64 (10 MB total per email).
 */
async function sendEmail({ to, subject, html, from, bcc, attachments }) {
  if (!isEmailConfigured()) {
    throw fail('Email is not set up on the server (EMAIL_API_URL / EMAIL_API_KEY).', 503);
  }

  let recipients = asList(to);
  let bccList = asList(bcc);
  let finalSubject = String(subject ?? '').trim();
  if (!recipients.length) throw fail('Email needs at least one recipient.', 400);
  if (!finalSubject) throw fail('Email needs a subject.', 400);
  if (!html) throw fail('Email needs a body.', 400);

  if (REDIRECT_TO) {
    finalSubject = `[to: ${recipients.join(', ')}] ${finalSubject}`;
    recipients = [REDIRECT_TO];
    bccList = [];
  }

  const body = { to: recipients, subject: finalSubject, html };
  const sender = from || DEFAULT_FROM;
  if (sender) body.from = sender;
  if (bccList.length) body.bcc = bccList;
  if (attachments?.length) body.attachments = attachments;

  let res;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Api-Key': API_KEY },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error.name === 'TimeoutError' || error.name === 'AbortError';
    throw fail(timedOut ? 'The email service took too long to answer.' : 'Cannot reach the email service.', 502);
  }

  const data = await res.json().catch(() => ({}));
  if (res.ok && data.success) return;

  if (res.status === 401) throw fail('Email is not set up correctly (API key). Tell the admin.', 503);
  if (res.status === 400) throw fail(`Email was rejected: ${data.error || 'bad request'}`, 400);
  throw fail(`Email could not be sent: ${data.error || `HTTP ${res.status}`}`, 502);
}

/**
 * Fire-and-forget: use AFTER the database work is committed, when the email is a bonus
 * (a notification) and must never fail the request. Errors are only logged.
 */
function sendEmailInBackground(message, label = 'email') {
  sendEmail(message).catch((error) => {
    console.error(`[email] ${label} not sent to ${asList(message.to).join(', ')}: ${error.message}`);
  });
}

module.exports = { sendEmail, sendEmailInBackground, escapeHtml, isEmailConfigured };
