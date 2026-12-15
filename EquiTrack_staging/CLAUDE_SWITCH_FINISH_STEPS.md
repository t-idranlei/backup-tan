# Finish the Claude switch (CV parsing)

> Written Dec 7, 2026. These are the remaining steps of Part C in `CLAUDE_API_SETUP_STEPS.md`, checked against what's on the server now.

## Already done ✅
- `@anthropic-ai/sdk` **1.17.0** installed in `backend/` (checked: every class the code below uses exists in this version).
- `.env.staging` and `.env.docker` contain `ANTHROPIC_API_KEY`, `CLAUDE_MODEL=claude-haiku-5-5` and `AI_DAILY_LIMIT=200`, and the Ollama lines are commented out.
- `docker-compose.yml` (C1) passes all three variables into the backend container.

## Still to do
1. Replace `backend/src/services/aiService.js` (C3 + C4)
2. Change two lines in `backend/src/controllers/aiController.js` (C5)
3. Recreate the backend container with **`.env.staging`**
4. Test with real CVs

---

## Step 1: Replace `backend/src/services/aiService.js`

Back up the old file first so you can roll back to Ollama:
```bash
cp /var/www/html/EquiTrack/backend/src/services/aiService.js ~/aiService.ollama.js.bak
```

Open the file, **select all, delete**, and paste this whole file:
```bash
nano /var/www/html/EquiTrack/backend/src/services/aiService.js
```

```js
const {
  Anthropic,
  RateLimitError,
  OverloadedError,
  PaymentRequiredError,
  AuthenticationError,
  PermissionDeniedError,
  BadRequestError,
  APIConnectionError,
} = require('@anthropic-ai/sdk');
const { splitName, normalizeMobile, normalizeEmail, normalizeCity, matchPosition } = require('../utils/cvFields');

// Server-side only: reads ANTHROPIC_API_KEY from the environment. The key must never reach the browser.
// The SDK retries 429 / 5xx / 529 (overloaded) and network errors by itself, with backoff.
// 3 attempts x 50s stays under the frontend's 180s timeout for parse-cv.
const client = new Anthropic({ timeout: 50_000, maxRetries: 2 });

const MODEL = process.env.CLAUDE_MODEL || 'claude-opus-5-5';
const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT) || 200;

// Claude reads very long inputs, so only cut truly huge CVs (about 12k tokens).
const MAX_CV_CHARS = 50000;

// Claude's reply is forced to match this schema, so it is always valid JSON with every field present.
const CV_SCHEMA = {
  type: 'object',
  properties: {
    full_name: { type: 'string' },
    first_name: { type: 'string' },
    middle_name: { type: 'string' },
    last_name: { type: 'string' },
    mobile: { type: 'string' },
    email: { type: 'string' },
    city: { type: 'string' },
    suggested_position: { type: 'string' },
    reasoning: { type: 'string' },
  },
  required: ['full_name', 'first_name', 'middle_name', 'last_name', 'mobile', 'email', 'city', 'suggested_position', 'reasoning'],
  additionalProperties: false,
};

const SYSTEM_PROMPT = `You read CVs/resumes of Filipino job applicants and reply with one JSON object only.

Fields:
- "full_name": the applicant's name copied EXACTLY as written on the CV: same words, same order, same commas.
  It is usually the first line or after "Name:". Leave out titles (Mr., Ms., Engr.). Never use a reference's or employer's name.
- "first_name", "middle_name", "last_name": your best split of full_name. Filipino order is First Middle Last.
  The middle name is the mother's maiden surname. Surnames can have particles (Dela Cruz, De los Santos, San Juan).
  If written "LAST, First Middle", the part before the comma is the last name. Never repeat the last name in middle_name.
- "mobile": the applicant's own mobile number as written.
- "email": the applicant's own email address.
- "city": city or municipality of the applicant's current address only (e.g. "Caloocan City", "Bacoor").
- "suggested_position": exactly one name copied from OPEN POSITIONS that best fits the work experience, or "NONE" if nothing fits.
- "reasoning": one sentence on why that position fits, citing their actual experience.

Use "" for anything the CV does not show. Do not invent data.`;

function describePositions(positions) {
  if (!positions.length) return '(none open right now, answer "NONE")';
  return positions
    .map((p) => {
      const extra = [p.campaigns.length && `campaigns: ${p.campaigns.join(', ')}`, p.shifts.length && `shifts: ${p.shifts.join(', ')}`]
        .filter(Boolean)
        .join('; ');
      return `- ${p.name}${extra ? ` (${extra})` : ''}`;
    })
    .join('\n');
}

// Daily call limit, counted on the server and reset at midnight Manila time.
// Kept in memory, so a backend restart resets the count. The Console spend limit is the real cap.
let usage = { day: '', count: 0 };
function takeDailySlot() {
  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
  if (usage.day !== day) usage = { day, count: 0 };
  if (usage.count >= DAILY_LIMIT) {
    const err = new Error(`Daily AI limit reached (${DAILY_LIMIT} CVs). It resets at midnight; fill in the details manually for now.`);
    err.status = 429;
    throw err;
  }
  usage.count += 1;
}

// Turns SDK errors into short messages a recruiter can act on.
function friendlyError(error) {
  const make = (message, status) => Object.assign(new Error(message), { status });
  if (error instanceof RateLimitError || error instanceof OverloadedError) {
    return make('AI is busy right now. Try again in a minute, or fill in the details manually.', 429);
  }
  if (error instanceof PaymentRequiredError) {
    return make('AI credits have run out. Tell the admin.', 503);
  }
  if (error instanceof AuthenticationError || error instanceof PermissionDeniedError) {
    return make('AI is not set up correctly (API key). Tell the admin.', 503);
  }
  if (error instanceof BadRequestError) {
    // Also covers "usage limit reached" when the Console spend limit is hit.
    return make(`AI request was rejected: ${error.message}`, 502);
  }
  if (error instanceof APIConnectionError) {
    return make('Cannot reach the AI service. Check the server\'s internet connection.', 502);
  }
  return make(`AI parsing failed: ${error.message}`, 502);
}

/**
 * Reads CV text and returns form-ready fields plus a suggested open position.
 * @param {string} text  plain text of the CV (any source format)
 * @param {{name: string, campaigns: string[], shifts: string[]}[]} positions  open MRF positions
 */
async function parseCv(text, positions = []) {
  const cvText = text.length > MAX_CV_CHARS ? text.slice(0, MAX_CV_CHARS) : text;

  takeDailySlot();

  let response;
  try {
    response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      output_config: {
        effort: 'low', // simple extraction: think briefly, answer fast
        format: { type: 'json_schema', schema: CV_SCHEMA },
      },
      // If a safety check declines the request, the API retries it on a fallback model in the same call.
      // Haiku has no server-side fallback, so it is left out there.
      ...(MODEL.startsWith('claude-haiku')
        ? {}
        : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }),
      messages: [
        {
          role: 'user',
          content: `OPEN POSITIONS:\n${describePositions(positions)}\n\nCV TEXT:\n---\n${cvText}\n---`,
        },
      ],
    });
  } catch (error) {
    console.error('[aiService] Claude call failed:', error.status, error.message);
    throw friendlyError(error);
  }

  if (response.stop_reason === 'refusal') {
    throw Object.assign(new Error('AI declined to read this CV. Fill in the details manually.'), { status: 422 });
  }
  if (response.stop_reason === 'max_tokens') {
    throw Object.assign(new Error('AI reply was cut off. Try again.'), { status: 502 });
  }
  // The reply starts with a thinking block, so look for the text block instead of taking content[0].
  const textBlock = response.content.find((block) => block.type === 'text');
  if (!textBlock) {
    throw Object.assign(new Error('AI returned no answer. Try again.'), { status: 502 });
  }
  const data = JSON.parse(textBlock.text);

  const suggested = matchPosition(data.suggested_position, positions.map((p) => p.name));
  return {
    ...splitName(data.full_name, data),
    mobile: normalizeMobile(data.mobile, text),
    email: normalizeEmail(data.email, text),
    city: normalizeCity(data.city),
    suggested_position: suggested,
    reasoning: suggested
      ? String(data.reasoning || '').trim()
      : 'None of the open MRF positions match this applicant\'s experience.',
  };
}

module.exports = { parseCv };
```

What changed compared with the guide's C3/C4:
- It's the whole file, so you don't have to match line numbers. `SYSTEM_PROMPT` and `describePositions()` are copied unchanged, and `parseJson()` is removed (no longer needed).
- One extra safety check: if Claude returns no text block, the recruiter sees "AI returned no answer" instead of a crash.
- Fine for **Haiku 5.5**: no `temperature` (Haiku 5.5 would reject it with a 400), effort is set to `low` explicitly (Haiku's default is `medium`), and the fallback option is skipped automatically for Haiku.

Check the syntax (this doesn't call the API):
```bash
cd /var/www/html/EquiTrack/backend && node --check src/services/aiService.js && echo OK
```

## Step 2: `backend/src/controllers/aiController.js` (lines 37–38)
```bash
nano /var/www/html/EquiTrack/backend/src/controllers/aiController.js
```
Replace:
```js
    console.error('[parse-cv]', err);
    res.status(500).json({ error: err.message });
```
with:
```js
    console.error('[parse-cv]', err.message);
    res.status(err.status || 500).json({ error: err.message });
```
This lets "AI is busy" return 429, "daily limit reached" return 429, and so on, instead of a plain 500.

```bash
cd /var/www/html/EquiTrack/backend && node --check src/controllers/aiController.js && echo OK
```

## Step 3: Recreate the backend container (you run this, it needs sudo)
Use **`.env.staging`**, the right env file for this server today (not `.env.docker`, which the older guide shows):
```bash
cd /var/www/html/EquiTrack && sudo docker compose --env-file .env.staging up -d --build -V backend
```
Check that the container sees the settings, **without printing the key**:
```bash
sudo docker exec equitrack-backend sh -c 'echo model=$CLAUDE_MODEL limit=$AI_DAILY_LIMIT key_set=${ANTHROPIC_API_KEY:+yes}'
```
Expected: `model=claude-haiku-5-5 limit=200 key_set=yes`. If `key_set` is empty, the key isn't reaching the container: check the `ANTHROPIC_API_KEY` line in `.env.staging` (no spaces around `=`, no quotes).

```bash
sudo docker logs --tail 30 equitrack-backend
```
It should start without `Cannot find module '@anthropic-ai/sdk'` or other errors.

## Step 4: Test
1. Open <http://10.11.1.135:5227> → **Pool Applicant** → attach a real CV → **Parse CV with AI**. It should take a few seconds.
2. Check that **name, mobile, email, city and suggested position** are filled in.
3. Try 3–5 CVs, including a messy one (a "LAST, First" name, a +63 number, a two-column PDF).
4. Watch the logs while you test:
   ```bash
   sudo docker logs -f --tail 0 equitrack-backend
   ```
   No `[aiService] Claude call failed` or `[parse-cv]` lines means it's working.

### If something fails
| Message on screen | Meaning | Fix |
|---|---|---|
| AI is not set up correctly (API key) | Wrong or disabled key | Check the key in the Console; create a new one, put it in `.env.staging`, repeat Step 3 |
| AI credits have run out | No prepaid credits | Console → Billing |
| AI request was rejected: …usage limit… | Workspace spend limit reached | Console → workspace → Limits |
| Cannot reach the AI service | Server can't reach `api.anthropic.com` | Check the network or firewall |
| AI is busy right now | Rate limit or overload (already retried) | Wait a minute, then try again |

### Roll back to Ollama (only if needed)
```bash
cp ~/aiService.ollama.js.bak /var/www/html/EquiTrack/backend/src/services/aiService.js
```
Then un-comment the Ollama lines in `.env.staging` and `docker-compose.yml`, and repeat Step 3.
