# EquiTrack: session summary (Dec 4–7, 2026)

A record of what was diagnosed, fixed and planned in this Claude Code session, so the next session (or a teammate) can pick up from here.

## Environment facts learned
- **The sandbox server is `10.11.1.135`** (eqs-pccfinder2): 7.8 GB RAM, 2 CPUs, shared with many other projects (EquiBook, EquiSpringV2, QGIS map server, ClamAV, MySQL, several VS Code and Claude Code sessions). Heavy work by any of them slows EquiTrack down.
- The app is opened at **http://10.11.1.135:5227** (API on port 7550). `dio.equicomservices.com/EquiTrack` isn't routed yet (404).
- **`.env.staging`** is the env file currently used with Docker Compose on this server (CORS for 10.11.1.135). **`.env.docker`** has the dio-domain settings, for when that route exists.
- Docker keeps the real `node_modules` inside the containers. The host's `node_modules` folders are only mount points, which is why VS Code showed red underlines until `npm install` was run on the host.
- The `webadmin` user has no passwordless sudo and no Docker access. Docker commands need `sudo`.

## Problems and fixes, in order

| # | Problem | Cause | Fix | Status |
|---|---|---|---|---|
| 1 | "AI parsing failed: 500 llama-server process has terminated" | `earlyoom` killed Ollama: swap was 100% full and RAM was below 10% | Added a 4 GB swap file (8 GB total), switched to `llama3.2:1b`, set Ollama memory options (`OLLAMA_FLASH_ATTENTION=1`, `OLLAMA_KV_CACHE_TYPE=q8_0`, `OLLAMA_MAX_LOADED_MODELS=1`, `OLLAMA_KEEP_ALIVE=10m`) | ✅ Fixed |
| 2 | Red underlines everywhere in VS Code | Host `node_modules` empty and owned by root | `chown` plus `npm install` on the host for frontend and backend | ✅ Fixed |
| 3 | Login: "Can't reach the server (timeout of 15000ms exceeded)" | Server overloaded by another project's build; the axios default timeout was 15 s | `frontend/src/api/client.ts` timeout raised to 60 s | ✅ Fixed |
| 4 | Pool Applicant search (combined search + dropdown) misbehaves | Two dropdowns (`<datalist>` plus a card list), "Same person" disabled for all 92 applicants (none has a CV), full-name and +63 searches fail, no loading or empty states, stale results | 6-step fix guide given in chat (not saved as a file) | ⏳ Steps given, not applied |
| 5 | Ollama too slow for this server | Shared, memory-starved host | Plan to use a hosted AI API instead: Gemini guide written, then **on hold**; **Claude API** chosen | ⏳ In progress |
| 6 | `npm audit fix --force` broke the backend's packages | It downgraded sequelize 6 → **3.30.0** (the code needs v6 `Op`), exceljs 4 → 3 and others | Restored sequelize ^6.37.8, exceljs ^4.4.0, nodemon ^3.1.14, sequelize-cli ^6.6.5; rebuilt with `--build -V` | ✅ Fixed. 13 moderate warnings left on purpose |
| 7 | Duplicate MySQL blocks in `.env.docker` and `.env.staging` | Copy/paste | First copy removed (lines 7–12). Values in effect unchanged (`DB_NAME=equitrack`) | ✅ Fixed (backups kept outside the project) |

## Data check
- 92 applicants, **0** with a CV in `applicants.cv_file_path`; `backend/uploads` is empty.
- 289 of the 830 `documents_201` rows have a `file_path`, but the files aren't on disk (probably seed data).

## Files created in the project
- `GEMINI_SETUP_STEPS.md`: Google Cloud key setup plus the Gemini code switch (**on hold**).
- `CLAUDE_API_SETUP_STEPS.md`: Claude Console key and spend limit, model and cost, the code switch from Ollama to Claude (`@anthropic-ai/sdk`).
- `SESSION_SUMMARY.md`: this file.
- (Yours) `GOOGLE_CLOUD_API_GUIDE.txt`: team Google Cloud rules. **Contains org and billing IDs: keep it out of git.**

## Current state of the Claude switch
- Done by you: installed `@anthropic-ai/sdk` 1.17.0; added `ANTHROPIC_API_KEY`, `CLAUDE_MODEL=claude-haiku-5-5`, `AI_DAILY_LIMIT=200` to both env files; commented out the Ollama lines.
- Still to do / confirm: Part C of `CLAUDE_API_SETUP_STEPS.md` (`aiService.js` and controller changes), the docker-compose `environment:` entries (C1), a test with real CVs (C8).
- Reminder: use a **separate key and spend limit** for any real staging or live server.

## Lessons
1. **Never run `npm audit fix --force`.** It changes major versions without checking your code. Plain `npm audit fix` is safe.
2. Check `journalctl | grep earlyoom`, `free -h` and `/proc/pressure/*` first when AI or API calls fail or time out on this server.
3. Pick the env file on purpose: today it's `--env-file .env.staging` for this server.
4. Never paste API keys into chats, screenshots or commits. Delete a leaked key in its console right away.

## What Claude Code remembers for next time (memory)
Stored outside the project in `~/.claude/projects/-var-www-html-EquiTrack/memory/`:
- **Sandbox host memory limits**: shared 8 GB box at 10.11.1.135; earlyoom/Ollama history, the timeout fix, which env file to use, the npm audit `--force` incident and the known-good package versions.
- **AI provider status**: Ollama → Gemini (on hold) → Claude API; where the guides are; what's done and what isn't.
- **User prefers steps as markdown**: give step-by-step guides (saved as `.md` when asked) rather than editing code unasked; you run sudo and Docker commands yourself.
