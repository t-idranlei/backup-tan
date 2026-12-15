# Claude API for EquiTrack CV parsing

> **Status:** Plan only. Nothing here has been applied to the code yet.
> Replaces the local Ollama model (slow and memory-starved on the shared sandbox server).
> The Gemini version is kept in `GEMINI_SETUP_STEPS.md` (on hold).

What changes: only `backend/src/services/aiService.js` holds the AI call, plus one line in the controller and the env setup. The prompt, the field cleanup (`cvFields.js`) and the frontend stay the same. The frontend already shows the backend's error text.

---

## Part A: Get the API key (Claude Console, in the browser)

### Before you start
- **Ask the owner which Anthropic account and card to use.** Like the Google setup, the company may want one shared account and one bill. Don't sign up with a personal card for a company app without asking.
- **Never paste the key in a chat** (including Claude Code), a screenshot, an email or a commit. If that happens, treat the key as leaked (see the end of this file).

### A1. Sign in
Open <https://platform.claude.com> and sign in, or create the organization if the owner asks you to.

### A2. Add credits
**Settings → Billing**: add a payment method and buy prepaid credits. $10–20 is plenty for testing. Leave auto-reload **off** on a dev setup, so spending can't grow without someone noticing.

### A3. Create a workspace for EquiTrack (recommended)
**Settings → Workspaces → Create workspace**, name it `EquiTrack`. A workspace has its own keys, limits and usage, so a bug or a leaked key in EquiTrack can't affect other apps.

### A4. Set a spend limit
Open the `EquiTrack` workspace → **Limits** → set a **monthly spend limit**, e.g. **$10 for dev**. When the limit is reached, requests for that workspace fail until the next month (or until it's raised). Also check the organization-wide limit under **Settings → Limits**.

### A5. Create the API key
**Settings → API keys → Create key**:
- **Name:** `equitrack-dev - <your name> sandbox`
- **Workspace:** `EquiTrack`

Copy it immediately. The Console shows the full key only once. It starts with `sk-ant-`.

For staging/live, create a **separate** key (`equitrack-prod - server`), in the same workspace or a separate `EquiTrack Prod` workspace with its own limit.

### A6. Save the key in the env file
```bash
nano /var/www/html/EquiTrack/.env.docker
```
Add:
```
ANTHROPIC_API_KEY=paste-the-key-here
CLAUDE_MODEL=claude-opus-5-5
AI_DAILY_LIMIT=200
```
`.env.docker` is already in `.gitignore` (`.env.*`).

### A7. Test the key without printing it
```bash
cd /var/www/html/EquiTrack && set -a && . ./.env.docker && set +a && curl -s https://api.anthropic.com/v1/messages -H "x-api-key: ${ANTHROPIC_API_KEY}" -H "anthropic-version: 2023-06-01" -H "content-type: application/json" -d '{"model":"'"${CLAUDE_MODEL}"'","max_tokens":1000,"output_config":{"effort":"low"},"messages":[{"role":"user","content":"Reply with OK"}]}' | grep -o '"text":"[^"]*"' | head -1
```
- `"text":"OK"` means the key works.
- `authentication_error`: the key was copied wrong. Create a new one.
- `billing_error` / credit balance message: add credits (A2).
- Connection error: the office network may be blocking the API. Try another network.

---

## Part B: Model and cost

| Model | ID | Price per 1M tokens (in / out) | One CV (≈2,500 in, ≈500 out) | 1,000 CVs |
|---|---|---|---|---|
| **Claude Opus 5.5** (default) | `claude-opus-5-5` | $4 / $20 | ≈ $0.02 (≈ ₱1.15) | ≈ $20 |
| Claude Haiku 5.5 | `claude-haiku-5-5` | $0.10 / $0.50 | ≈ $0.0005 | ≈ $0.50 |

The model is read from `CLAUDE_MODEL`, so you can switch without code changes. Opus 5.5 is the most accurate for reading messy CVs. Haiku 5.5 costs about 40× less and is usually enough for simple field extraction. Try a few real CVs on both and choose. The decision is yours (or the owner's).

---

## Part C: Switch CV parsing from Ollama to Claude (code)

### C1. Pass the settings into the container
In `docker-compose.yml`, under `backend:` → `environment:`, add these after `AI_MODEL: ${AI_MODEL}`. Keep the Ollama lines for rollback.
```yaml
      ANTHROPIC_API_KEY: ${ANTHROPIC_API_KEY}
      CLAUDE_MODEL: ${CLAUDE_MODEL:-claude-opus-5-5}
      AI_DAILY_LIMIT: ${AI_DAILY_LIMIT:-200}
```

### C2. Add the SDK
```bash
cd /var/www/html/EquiTrack/backend && npm install @anthropic-ai/sdk
```
The official SDK (`@anthropic-ai/sdk`, 1.17.0 at the time of writing) supports `require()`, so it works in this CommonJS backend.

### C3. Replace the client setup at the top of `aiService.js`
Replace lines 1–13 (`const OpenAI = require('openai');` through `const MAX_CV_CHARS = 7000;`) with:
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
```
Keep `SYSTEM_PROMPT` and `describePositions()` as they are. `parseJson()` is no longer needed and can be deleted.

### C4. Replace the AI call inside `parseCv()`
Replace everything from `let data;` through the end of the `catch` block with:
```js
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
  const textBlock = response.content.find((block) => block.type === 'text');
  const data = JSON.parse(textBlock.text);
```
The rest of `parseCv()` stays unchanged: the `matchPosition` / `splitName` / `return {...}` part.

Notes on this request:
- **No `temperature`.** Claude Opus 5.5 rejects it with a 400. Structured output plus low effort keeps the answers consistent.
- **No `thinking` setting.** On Opus 5.5 thinking is always on, and `effort: 'low'` keeps it short.
- **`response.content`** starts with a thinking block, so the code looks for the `text` block instead of taking `content[0]`.

### C5. Return the right HTTP status
In `backend/src/controllers/aiController.js` (around lines 37–38), replace:
```js
    console.error('[parse-cv]', err);
    res.status(500).json({ error: err.message });
```
with:
```js
    console.error('[parse-cv]', err.message);
    res.status(err.status || 500).json({ error: err.message });
```

### C6. Keep the guides out of git
Add to `.gitignore` under `# Misc`:
```
GOOGLE_CLOUD_API_GUIDE.txt
GEMINI_SETUP_STEPS.md
```
This file has no secrets and can be committed.

### C7. Rebuild the backend container
```bash
cd /var/www/html/EquiTrack && sudo docker compose --env-file .env.docker up -d --build -V backend
```
```bash
sudo docker logs --tail 30 equitrack-backend
```

### C8. Test
1. Pool Applicant → attach a CV → **Parse CV with AI**. It should take a few seconds.
2. Check that name, middle name, mobile, email, city and suggested position are filled in.
3. Try 3–5 real CVs, including a messy one (a "LAST, First" name, a +63 number, a two-column PDF).
4. Optional limit test: set `AI_DAILY_LIMIT=1`, repeat C7, and parse twice. The second parse should show "Daily AI limit reached…". Then set it back to 200 and repeat C7.
5. In the Console, open **Usage** / **Cost** for the EquiTrack workspace and check the cost per CV.

---

## After it works
- **Ollama:** no longer needed for EquiTrack. Stopping it frees about 1.5 GB of RAM on the shared server: `sudo systemctl stop ollama && sudo systemctl disable ollama`. First check that no other project uses it (`qwen3-vl:8b` is installed, so something else might).
- **Remove the old package** once you're sure you won't roll back: `npm uninstall openai` in `backend/`, then delete `OLLAMA_BASE_URL` and `AI_MODEL` from `docker-compose.yml` and the env files.
- **Staging / live** (`.env.staging`): use its own key and its own spend limit. Never reuse the dev key.
- **If a key leaks** (chat, screenshot, email, git commit): Console → **API keys** → disable/delete it, create a new one, put it in `.env.docker`, rebuild (C7), tell the owner, and check **Usage** for unexpected traffic. Deleting the key in the Console is what makes it safe; cleaning git history alone isn't enough.
