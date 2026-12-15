# Gemini for EquiTrack CV parsing (on hold)

> **Status:** On hold. We hit an issue with Gemini and are trying the Claude API instead.
> Kept for reference. Nothing here has been applied to the code yet.
>
> Based on `GOOGLE_CLOUD_API_GUIDE.txt` (team rules). Do not commit either file to a public repo:
> this one includes the organization and billing account IDs.

---

## Part A: Get the API key (Google Cloud Console, in the browser)

### Before you start
- **Use another network** (for example a phone hotspot). Google sign-in is blocked on the office network.
- **Never paste the key in a chat**, including Claude Code. That counts as a leak: delete the key and make a new one.
- **Never work in the EquiScan project.** Check the project name in the top bar before every step.

### A1. Sign in
1. Open <https://console.cloud.google.com> and sign in with the shared company Google account.
2. In the project picker in the top bar, confirm the organization ID is **600152828899**.

### A2. Create the project
1. Project picker → **New project**.
2. **Project name:** `equitrack-dev`
3. **Project ID:** click **Edit** and set it to `equitrack-dev`. If it's taken, add a short suffix (e.g. `equitrack-dev-eqs`).
4. **Organization / Location:** the company organization (600152828899).
5. **Billing account** (if the field appears): **01BD56-EB45B7-9CE554**.
6. **Create**, then **switch to `equitrack-dev`** in the project picker.

### A3. Link billing (skip if set in A2)
Menu ☰ → **Billing**. If it says "This project has no billing account", click **Link a billing account** → **01BD56-EB45B7-9CE554** → **Set account**.

### A4. Turn on the Gemini API
1. Menu ☰ → **APIs & Services** → **Library**.
2. Search **Generative Language API** (`generativelanguage.googleapis.com`) → **Enable**.
3. Skip Cloud Vision API. It's only needed for scanned-image CVs, and EquiTrack reads PDF text directly.

### A5. Set the spend cap (required for every project)
Menu ☰ → **Billing** → **Budgets & alerts** → **Create budget**:
- **Type:** Spend cap enforcement
- **Name:** `equitrack-dev Gemini cap`
- **Scope:** project `equitrack-dev` only; service **Gemini API** (may be listed as "Generative Language API")
- **Amount:** **$5 / month** for dev ($10–20 for prod)
- **Finish.** Alerts at 50/80/100% are automatic.

The cap can take hours to react, so the app also needs its own daily limit (see B3).

### A6. Create the API key
1. Menu ☰ → **APIs & Services** → **Credentials** → **+ Create credentials** → **API key**.
2. Edit the key (some console versions ask for these settings while creating it):
   - **Name:** `equitrack-dev - <your name> sandbox`
   - **API restrictions:** **Restrict key** → tick only **Generative Language API**
   - **Application restrictions:** **None** for the dev key. For live, make a **separate** key in `equitrack-prod`, restricted to **IP addresses** with the server's public IP.
3. **Save** → **Show key** → copy it.

### A7. Save the key in the env file
```bash
nano /var/www/html/EquiTrack/.env.docker
```
Add:
```
GEMINI_API_KEY=paste-the-key-here
GEMINI_MODEL=gemini-3.1-flash-lite
```

### A8. Test the key without printing it
```bash
cd /var/www/html/EquiTrack && set -a && . ./.env.docker && set +a && curl -s "https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent" -H "x-goog-api-key: ${GEMINI_API_KEY}" -H "Content-Type: application/json" -d '{"contents":[{"parts":[{"text":"Reply with OK"}]}],"generationConfig":{"maxOutputTokens":20}}' | grep -m1 '"text"'
```
- `"text": "OK"` means the key works.
- **403 / API not enabled:** recheck A4 and the API restriction in A6.
- **Billing error:** recheck A3.
- **Connection error:** the office network may be blocking Google. Try the hotspot.

---

## Part B: Switch CV parsing from Ollama to Gemini (code)

Only `backend/src/services/aiService.js` holds the AI code. The prompt, the field cleanup and the frontend stay the same. The frontend already shows the backend's error text.

Rules applied (from the team guide): official SDK `@google/genai`, server-side only, key from env, `maxOutputTokens: 2048`, minimal thinking, a daily limit of 200, at most one retry, and clear messages for 429 / spend cap.

### B1. Pass the settings into the container
In `docker-compose.yml`, under `backend:` → `environment:`, add these after `AI_MODEL: ${AI_MODEL}`. Keep the Ollama lines for rollback.
```yaml
      GEMINI_API_KEY: ${GEMINI_API_KEY}
      GEMINI_MODEL: ${GEMINI_MODEL:-gemini-3.1-flash-lite}
      GEMINI_DAILY_LIMIT: ${GEMINI_DAILY_LIMIT:-200}
```

### B2. Add the SDK
```bash
cd /var/www/html/EquiTrack/backend && npm install @google/genai
```
The SDK needs Node 22 or newer. The host has Node 20, so expect an `EBADENGINE` warning there. It's fine: the container runs Node 24. Version 3.7.0 supports `require()`, so the CommonJS backend works.

### B3. Replace the client setup at the top of `aiService.js`
Replace lines 1–9 (`const OpenAI = require('openai');` through `const MODEL = ...`) with:
```js
const { GoogleGenAI, ThinkingLevel } = require('@google/genai');
const { splitName, normalizeMobile, normalizeEmail, normalizeCity, matchPosition } = require('../utils/cvFields');

// Server-side only. The key comes from .env and must never reach the browser.
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
const DAILY_LIMIT = Number(process.env.GEMINI_DAILY_LIMIT) || 200;

// Daily call limit, counted on the server and reset at midnight Manila time.
// Kept in memory, so a backend restart resets the count.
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

// One retry at most, and only for network or Google server errors (5xx).
async function generate(request) {
  try {
    return await ai.models.generateContent(request);
  } catch (err) {
    if (err.status && err.status < 500) throw err;
    return ai.models.generateContent(request);
  }
}
```
Optional: raise `MAX_CV_CHARS` from `7000` to `20000` so long CVs aren't cut off. Gemini's context is much larger than the local model's.

### B4. Replace the AI call inside `parseCv()`
Replace everything from `let data;` through the end of the `catch` block with:
```js
  takeDailySlot();

  let data;
  try {
    const reply = await generate({
      model: MODEL,
      contents: `OPEN POSITIONS:\n${describePositions(positions)}\n\nCV TEXT:\n---\n${cvText}\n---`,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.1,
        responseMimeType: 'application/json',
        maxOutputTokens: 2048,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
      },
    });
    data = parseJson(reply.text);
  } catch (error) {
    console.error('[aiService] Gemini call failed:', error.status, error.message);
    const err = new Error(
      error.status === 429
        ? 'AI is busy or this month\'s AI budget is used up. Try again later, or fill in the details manually.'
        : error.status === 400 || error.status === 403
          ? 'AI is not set up correctly (API key or model). Tell the admin.'
          : `AI parsing failed: ${error.message}`,
    );
    err.status = error.status === 429 ? 429 : 502;
    throw err;
  }
```
The rest stays unchanged: the `matchPosition` / `splitName` / `return {...}` part, `parseJson` and `SYSTEM_PROMPT`.

### B5. Return the right HTTP status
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

### B6. Keep the guides out of git
Add to `.gitignore` under `# Misc`:
```
GOOGLE_CLOUD_API_GUIDE.txt
GEMINI_SETUP_STEPS.md
```
`.env.docker` is already ignored by `.env.*`.

### B7. Rebuild the backend container
```bash
cd /var/www/html/EquiTrack && sudo docker compose --env-file .env.docker up -d --build -V backend
```
```bash
sudo docker logs --tail 30 equitrack-backend
```

### B8. Test
1. Pool Applicant → attach a CV → **Parse CV with AI**. It should take seconds, not minutes.
2. Check that name, mobile, email, city and suggested position are filled in.
3. Optional limit test: set `GEMINI_DAILY_LIMIT=1`, repeat B7, and parse twice. The second parse should show "Daily AI limit reached…". Then set it back to 200 and repeat B7.

---

## After it works
- **Ollama:** no longer needed for EquiTrack. Stopping it frees about 1.5 GB of RAM: `sudo systemctl stop ollama && sudo systemctl disable ollama`. First check that no other project uses it (`qwen3-vl:8b` is installed, so something else might).
- **Staging / live** (`.env.staging`): use a **separate** key from an `equitrack-prod` project, IP-locked to that server, with a $10–20 cap. Never reuse the dev key.
- **If a key leaks** (chat, screenshot, email, git commit): Console → APIs & Services → Credentials → delete it, create a new one, tell the owner, and check Billing → Reports.
