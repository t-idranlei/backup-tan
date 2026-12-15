const EMAIL_API_URL = process.env.EMAIL_API_URL;
const EMAIL_API_KEY = process.env.EMAIL_API_KEY;
const EMAIL_API_TIMEOUT_MS = Number(process.env.EMAIL_API_TIMEOUT_MS) || 8000;
const EMAIL_FROM = process.env.EMAIL_FROM || undefined;

if (!EMAIL_API_URL) {
  console.warn('[mailer] EMAIL_API_URL not set — emails will be skipped');
}

/**
 * Send an email via the company Email API.
 *
 * @param {Object}   opts
 * @param {string|string[]} opts.to       Recipient(s)
 * @param {string}   opts.subject         Subject line
 * @param {string}   opts.html            HTML body
 * @param {string}   [opts.from]          Optional sender override
 * @param {Array}    [opts.attachments]   Optional [{ filename, type, content (base64) }]
 * @returns {Promise<{ success: boolean, skipped?: boolean, error?: string }>}
 */
async function sendEmail({ to, subject, html, from, attachments } = {}) {
  // Graceful skip if not configured
  if (!EMAIL_API_URL || !EMAIL_API_KEY) {
    console.warn('[mailer] Skipping email — missing EMAIL_API_URL or EMAIL_API_KEY');
    return { success: false, skipped: true, error: 'Email API not configured' };
  }

  // Basic validation (server will validate too, but fail fast here)
  if (!to || !subject || !html) {
    const msg = 'Missing required fields: to, subject, html';
    console.error('[mailer]', msg);
    return { success: false, error: msg };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), EMAIL_API_TIMEOUT_MS);

  const body = { to, subject, html };
  if (from || EMAIL_FROM) {
    body.from = from || EMAIL_FROM;
  }
  if (Array.isArray(attachments) && attachments.length > 0) {
    body.attachments = attachments;
  }

  try {
    const res = await fetch(EMAIL_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': EMAIL_API_KEY,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const errMsg = data?.error || `HTTP ${res.status}`;
      console.error('[mailer] Send failed:', errMsg);
      return { success: false, error: errMsg };
    }

    return { success: true };
  } catch (err) {
    clearTimeout(timeoutId);

    if (err.name === 'AbortError') {
      const msg = `Request timed out after ${EMAIL_API_TIMEOUT_MS}ms`;
      console.error('[mailer]', msg);
      return { success: false, error: msg };
    }

    console.error('[mailer] Request failed:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Fire-and-forget variant — logs errors, never throws.
 * Use for non-critical notifications (MRF submitted, etc.).
 */
function sendEmailAsync(opts) {
  sendEmail(opts).catch((err) => {
    console.error('[mailer] Async send failed:', err.message);
  });
}

module.exports = { sendEmail, sendEmailAsync };