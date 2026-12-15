# Send emails from the EquiTrack backend

> Written Dec 7, 2026. EquiTrack sends email through the office **email API** (`/var/www/html/emailAPI`, `POST http://10.11.1.135/emailAPI/send.php`). That API is the only thing allowed to use the Gmail relay, so EquiTrack never opens SMTP itself.
>
> **Updated Dec 7, evening: staging is back on Docker.** Settings reach the backend through `docker-compose.yml`, so any env change needs the container recreate in Step 6 (sudo). Code changes reload by themselves. The PM2 fallback is in [Appendix B](#appendix-b-pm2-fallback).

## What you get
- **`emailService.js`**: one `sendEmail()` that any controller can call. It handles the API key, the timeout and clear error messages, and it never logs the key.
- **`sendEmailInBackground()`**: for notifications that must never break a save. Errors are only logged.
- **`escapeHtml()`**: for putting names and typed text into an email safely.
- **`EMAIL_REDIRECT_TO`** (optional, recommended on staging): sends **every** email to your own address instead, so tests never reach real applicants.
- **`POST /api/email/test`**: admin-only test endpoint.

## Already checked ✅
- `.env.staging` has `EMAIL_API_URL`, `EMAIL_API_KEY` and `EMAIL_API_TIMEOUT_MS`. The key **matches** the email API's key: a call with an empty message passed the key check and failed only at "`to` is required", so nothing was sent.
- The code below passed syntax checks and 11 tests against a fake email API:
  - success, with the right request shape;
  - wrong key, bad address, SMTP failure, timeout, unreachable server, not configured;
  - redirect, empty recipient, background failure (logs, no crash), HTML escaping.
- `docker-compose.yml` already passes `EMAIL_API_URL`, `EMAIL_API_KEY` and `EMAIL_API_TIMEOUT_MS` to the backend (lines 47–49).
- `.env.docker` has **no** `EMAIL_*` lines. Add them there too when you move to the dio domain.

## Files
| File | Change |
|---|---|
| `.env.staging` | optional: add `EMAIL_REDIRECT_TO` (and `EMAIL_FROM`) |
| `backend/src/services/emailService.js` | ✅ **done** (replaced the axios draft on Dec 7, 14:38) |
| `backend/src/controllers/emailController.js` | **new** |
| `backend/src/routes/emailRoutes.js` | **new** |
| `backend/src/app.js` | add 2 lines |
| `backend/src/routes/applicationRoutes.js` | ✅ **done** (`send-email` route fixed on Dec 7, 14:38) |
| `docker-compose.yml` | add 2 lines (`EMAIL_FROM`, `EMAIL_REDIRECT_TO`). The 3 API lines are already there |

Code changes reload by themselves (nodemon). Changes to `.env.staging` or `docker-compose.yml` need the container recreate in Step 6.

---

## Step 1: `docker-compose.yml`, add the 2 optional settings
Lines 47–49 already pass the API URL, key and timeout. For the staging redirect and a custom sender, add 2 more lines:
```bash
nano /var/www/html/EquiTrack/docker-compose.yml
```
Below line 49 (`EMAIL_API_TIMEOUT_MS: ${EMAIL_API_TIMEOUT_MS:-8000}`), with the same 6-space indent:
```yaml
      EMAIL_FROM: ${EMAIL_FROM:-}
      EMAIL_REDIRECT_TO: ${EMAIL_REDIRECT_TO:-}
```
Check it:
```bash
cd /var/www/html/EquiTrack && sudo docker compose --env-file .env.staging config --quiet && echo OK
```

## Step 2: `.env.staging` (optional, but recommended on this sandbox)
```bash
nano /var/www/html/EquiTrack/.env.staging
```
Below the three `EMAIL_API_*` lines, add:
```
# Staging safety: every email goes here instead of the real recipient. Remove on live.
EMAIL_REDIRECT_TO=dranleitristan.abasola@equicomservices.com
# Optional sender. Leave it out to use the email API's default (do-not-reply.dio@equicomservices.com).
# EMAIL_FROM=equitrack.alert@equicomservices.com
```
With the redirect on, the subject shows who it was meant for, for example `[to: juan@gmail.com] Interview schedule`.

Only set `EMAIL_FROM` to an address the Gmail relay is allowed to send as. If you're not sure, leave it commented out.

Changes to `.env.staging` load only after the container recreate in Step 6.

## Step 3: `backend/src/services/emailService.js` (replace the whole file)
> ✅ **Already done on Dec 7, 14:38.** The axios draft was backed up first. The code below is what's in the file now, kept for reference.

There's already an **axios** version (saved 13:46) that crashes the API on startup: `axios` isn't installed in `backend/`. This version uses Node's built-in `fetch`, so it needs **no** extra package.

It keeps the same call, `sendEmail({ to, subject, html })`, so your `applicationController.js` works unchanged. It also adds the staging redirect, `escapeHtml` and clear error codes.

Optional: drop the unused package afterwards with `cd /var/www/html/EquiTrack/backend && npm uninstall axios`.

```bash
nano /var/www/html/EquiTrack/backend/src/services/emailService.js
```
Paste:
```js
// Sends email through the office email API (/var/www/html/emailAPI on 10.11.1.135).
// That API is the only thing allowed to talk to the Gmail relay, so EquiTrack never opens SMTP itself.
// Server-side only: EMAIL_API_KEY must never reach the browser or the logs.

const API_URL = process.env.EMAIL_API_URL || '';
const API_KEY = process.env.EMAIL_API_KEY || '';
const TIMEOUT_MS = Number(process.env.EMAIL_API_TIMEOUT_MS) || 8000;
// Optional. Empty means the email API's default sender is used.
const DEFAULT_FROM = process.env.EMAIL_FROM || '';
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
```

## Step 4: new file `backend/src/controllers/emailController.js`
```bash
nano /var/www/html/EquiTrack/backend/src/controllers/emailController.js
```
Paste:
```js
const { sendEmail, escapeHtml } = require('../services/emailService');

// POST /api/email/test  { "to"?: "someone@equicomservices.com" }
// Sends a test email; without "to" it goes to the logged-in user's own address.
exports.sendTest = async (req, res) => {
  const to = String(req.body?.to || req.user.email || '').trim();
  if (!to) return res.status(400).json({ error: 'No recipient: pass "to" in the body.' });

  try {
    await sendEmail({
      to,
      subject: 'EquiTrack test email',
      html: `<p>This is a test email from EquiTrack.</p>
<p>Sent by ${escapeHtml(req.user.full_name)} on ${escapeHtml(
        new Date().toLocaleString('en-PH', { timeZone: 'Asia/Manila' }),
      )}.</p>`,
    });
    res.json({ success: true, to });
  } catch (err) {
    console.error('[email-test]', err.message);
    res.status(err.status || 500).json({ error: err.message });
  }
};
```

## Step 5: new file `backend/src/routes/emailRoutes.js` + mount it in `app.js`
```bash
nano /var/www/html/EquiTrack/backend/src/routes/emailRoutes.js
```
Paste:
```js
const express = require('express');
const router = express.Router();
const emailController = require('../controllers/emailController');
const auth = require('../middlewares/auth');
const { requireRole } = require('../middlewares/rbac');

router.use(auth);

router.post('/test', requireRole('super_admin', 'admin'), emailController.sendTest);

module.exports = router;
```

Then open `app.js`:
```bash
nano /var/www/html/EquiTrack/backend/src/app.js
```
Below line 11 (`const applicantRoutes = require ('./routes/applicantRoutes');`) add:
```js
const emailRoutes = require('./routes/emailRoutes');
```
Below line 37 (`app.use('/api/applicants', applicantRoutes);`), which is now line 38, add:
```js
app.use('/api/email', emailRoutes);
```

Check the syntax:
```bash
cd /var/www/html/EquiTrack/backend && for f in src/services/emailService.js src/controllers/emailController.js src/routes/emailRoutes.js src/app.js; do node --check "$f" && echo "OK $f"; done
```

## Step 6: recreate the backend container (you run this, it needs sudo)
```bash
cd /var/www/html/EquiTrack && sudo docker compose --env-file .env.staging up -d --build -V backend
```
Check that the container sees the settings, **without printing the key**:
```bash
sudo docker exec equitrack-backend sh -c 'echo url=$EMAIL_API_URL key_set=${EMAIL_API_KEY:+yes} redirect=$EMAIL_REDIRECT_TO'
```
Expected: `url=http://10.11.1.135/emailAPI/send.php key_set=yes redirect=<your address or empty>`.

Check that the container can reach the email API (do this once):
```bash
sudo docker exec equitrack-backend wget -qO- http://10.11.1.135/emailAPI/
```
Expected: `{"service":"emailAPI","status":"ok",...}`. If it hangs or fails, the firewall blocks containers from reaching the host's IP. See the table at the end.

Check the API:
```bash
curl -sS http://10.11.1.135:7550/api/health; echo
```
If it fails, read the crash:
```bash
sudo docker logs --tail 30 equitrack-backend
```

## Step 7: send a test email
Log in as an **admin or super_admin**. The password is read hidden, so it isn't saved in your shell history:
```bash
read -p "Username: " U; read -s -p "Password: " P; echo
```
```bash
TOKEN=$(curl -sS -X POST http://10.11.1.135:7550/api/auth/login -H "Content-Type: application/json" -d "$(node -e 'console.log(JSON.stringify({username:process.argv[1],password:process.argv[2]}))' "$U" "$P")" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).token||""))'); unset P; echo "token_set=${TOKEN:+yes}"
```
Send to your own account's email:
```bash
curl -sS -X POST http://10.11.1.135:7550/api/email/test -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{}'; echo
```
Or to a specific address:
```bash
curl -sS -X POST http://10.11.1.135:7550/api/email/test -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"to":"dranleitristan.abasola@equicomservices.com"}'; echo
```
Expected: `{"success":true,"to":"..."}`, and the email arrives within a minute (check Spam the first time). A recruiter account gets `403 Forbidden`, which is correct.

---

## Using it in a feature
Send the email **after** the database work is saved. A notification should never undo or fail a save, so use `sendEmailInBackground`. **Always** wrap anything a person typed (names, notes) in `escapeHtml()`.

Example: in a controller, after `await transaction.commit();`:
```js
const { sendEmailInBackground, escapeHtml } = require('../services/emailService');

// ...after await transaction.commit();
if (applicant.email) {
  sendEmailInBackground(
    {
      to: applicant.email,
      subject: 'Your application with Equicom',
      html: `<p>Hi ${escapeHtml(applicant.first_name)},</p>
<p>Thank you for applying for <strong>${escapeHtml(positionName)}</strong>. Our recruiter will contact you soon.</p>`,
    },
    'application received',
  );
}
res.status(201).json(result);
```

When the user **must** know whether the email went out (for example a "Send job offer" button), use `await sendEmail(...)` in a `try/catch` and return `err.status` and `err.message`, like `emailController.js` does.

Attachments (base64, 10 MB total per email):
```js
attachments: [{ filename: 'Job_Offer.pdf', type: 'application/pdf', content: pdfBuffer.toString('base64') }]
```

## Your interview email (`POST /api/applications/:id/send-email`)
You already started this in `applicationController.js` (`sendInterviewEmail`), `applicationRoutes.js` and `ApplicationRecordPage.tsx`. Three fixes:

**1. The route has no handler.** ✅ *Done on Dec 7, 14:38.* Express 5 crashes on startup with `argument handler is required`. In `backend/src/routes/applicationRoutes.js` (line 19), replace:
```js
router.post('/:id/send-email', )
```
with:
```js
router.post('/:id/send-email', requireRole('super_admin', 'admin', 'recruiter'), applicationController.sendInterviewEmail);
```
`requireRole` isn't imported in that file yet, so also add this line below `const siteScope = require('../middlewares/siteScope');` (line 5):
```js
const { requireRole } = require('../middlewares/rbac');
```

**2. Escape what people typed.** Names come from CVs and CSVs, so a `<` in a name would break the email. In `sendInterviewEmail`, change the require at the top of the file to:
```js
const emailService = require("../services/emailService");
const { escapeHtml } = emailService;
```
and wrap each value in the HTML: `${escapeHtml(app.applicant.first_name)}`, `${escapeHtml(app.mrf?.position_name)}`, `${escapeHtml(app.mrf?.site?.name || 'TBD')}`, `${escapeHtml(interview.interviewer || 'TBD')}`.

**3. Return the real error code.** In its `catch`, replace `res.status(500)` with `res.status(err.status || 500)`, so "email not set up" shows as 503 and a bad address as 400.

Nodemon reloads code changes by itself, so no restart is needed. With `EMAIL_REDIRECT_TO` set (Step 2), these invitations go to you, not the applicant, while you test.

## If something fails
| Message | Meaning | Fix |
|---|---|---|
| Email is not set up on the server (EMAIL_API_URL / EMAIL_API_KEY) | The API process doesn't have the settings | Check lines 47–49 of `docker-compose.yml` and the `EMAIL_API_*` lines in `.env.staging`, then Step 6; check `key_set=yes` |
| Email is not set up correctly (API key) | Wrong key | Compare the key in `.env.staging` with `/var/www/html/emailAPI/config.php` (don't print either), then Step 6 |
| Cannot reach the email service / took too long | The container can't reach `10.11.1.135:80` | Run the `wget` check in Step 6. If the host itself can reach it (`curl -sS http://10.11.1.135/emailAPI/`) but the container can't, the firewall blocks Docker → host. Ask whoever manages the server to allow the Docker network to reach port 80 |
| API down: health check fails, nodemon says `app crashed` | It crashes on startup (e.g. `Cannot find module`, `argument handler is required`) | `sudo docker logs --tail 30 equitrack-backend`, fix that error. Nodemon restarts once you save the file. A missing package needs Step 6 |
| Email was rejected: Not a valid email address | Bad `to`, `bcc` or `from` | Fix the address. Applicant emails come from CVs and CSVs, so check them first |
| Email could not be sent: … (502) | The Gmail relay refused or timed out | Try again. If `EMAIL_FROM` is set, comment it out (the relay may not allow that sender) |
| 403 Forbidden insufficient role | Logged in as a recruiter | Use an admin or super_admin account |

Backend logs while testing:
```bash
sudo docker logs -f --tail 0 equitrack-backend
```

## Roll back
1. Delete `emailController.js` and `emailRoutes.js`.
2. Remove the 2 lines from `app.js`.
3. Remove `EMAIL_REDIRECT_TO` / `EMAIL_FROM` from `.env.staging` and `docker-compose.yml` if you added them.
4. Repeat Step 6.

---

## Appendix A: Docker on your laptop
The same as staging, but with `.env.docker`.

### A1. `docker-compose.yml`: pass the settings into the backend
```bash
nano /var/www/html/EquiTrack/docker-compose.yml
```
Find (line 46):
```yaml
      AI_DAILY_LIMIT: ${AI_DAILY_LIMIT:-200}
```
Add these lines **right below it**, with the same 6-space indent:
```yaml
      EMAIL_API_URL: ${EMAIL_API_URL:-}
      EMAIL_API_KEY: ${EMAIL_API_KEY:-}
      EMAIL_API_TIMEOUT_MS: ${EMAIL_API_TIMEOUT_MS:-8000}
      EMAIL_FROM: ${EMAIL_FROM:-}
      EMAIL_REDIRECT_TO: ${EMAIL_REDIRECT_TO:-}
```
Check it:
```bash
cd /var/www/html/EquiTrack && docker compose --env-file .env.docker config --quiet && echo OK
```

### A2. Recreate the backend container
```bash
docker compose --env-file .env.docker up -d --build -V backend
```
```bash
docker exec equitrack-backend sh -c 'echo url=$EMAIL_API_URL key_set=${EMAIL_API_KEY:+yes}'
```
From a laptop, `10.11.1.135` must be reachable (office network or VPN), and `.env.docker` needs the same `EMAIL_*` lines as `.env.staging`.

## Appendix B: PM2 fallback
Only if staging is switched to PM2 to save memory (see `STAGING_PM2.md`). Then `docker-compose.yml` isn't used: PM2 passes every line of `.env.staging` to the API, and PM2 doesn't reload code by itself. **Never run PM2 and Docker together.**

After any change (code or `.env.staging`):
```bash
cd /var/www/html/EquiTrack && pm2 restart ecosystem.staging.config.js --only equitrack-api --update-env
```
Check the settings (key hidden):
```bash
pm2 jlist | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{for(const p of JSON.parse(s)){if(p.name!=="equitrack-api")continue;const e=p.pm2_env;console.log(p.name,e.status,"url="+(e.EMAIL_API_URL||""),"key_set="+(e.EMAIL_API_KEY?"yes":"no"),"redirect="+(e.EMAIL_REDIRECT_TO||""))}})'
```
Logs: `pm2 logs equitrack-api --err --lines 30 --nostream`.
