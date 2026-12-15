# EquiTrack — Handoff

**Last updated:** 2026-11-23
**Developer:** Dranlei Tristan Abasola
**State:** Cards 1–4 done · Card 5 ~70% · Card 6 ~15% · Card 7 50% (Pool done, Import not started) · Card 8 (AI) not started · **≈ 67% overall**

---

## 1. Progress

Each card counts the same (1/8 of the project). Inside a card, each deliverable counts the same. Card 8 (AI) is new scope added 2026-11-23 — without it the old 7-card figure would be ≈ 76%.

| #   | Card                                         | Done | Notes |
| --- | -------------------------------------------- | ---- | ----- |
| 1   | MySQL + Sequelize + migrations + seeds       | 100% | 16 migrations, 11 seeders, 13 tables |
| 2   | JWT auth + RBAC + site scoping               | 100% | Enforced since 2026-11-13 |
| 3   | Hard FK to EquiSource + audit log            | 100% | |
| 4   | Applicant Tracker (4.1–4.7)                  | 100% | MRF picker, 7-column Kanban, Applicant Record + 201 checklist |
| 5   | 201 upload/expiry + batch + calendar + email | 70%  | Breakdown below |
| 6   | Dashboard + deploy + docs                    | ~15% | Docker dev setup + README + this handoff only |
| 7   | Applicant intake: Pool + Import              | 50%  | Pool an applicant (+ optional CV) built 2026-11-19; Import from a file **not started** |
| 8   | AI: CV parsing → screening → interview notes | 0%   | Scope agreed 2026-11-23, decisions still open (§9) |
|     | **Overall**                                  | **≈ 67%** | (1 + 1 + 1 + 1 + 0.70 + 0.15 + 0.50 + 0) ÷ 8 |

### Card 5 breakdown

| Deliverable        | Backend | Frontend | Score | What's left |
| ------------------ | ------- | -------- | ----- | ----------- |
| 201 upload         | ✅ `POST /api/documents/:id/upload` (multer → `backend/uploads/<First>_<Last>_<appId>/<code>.<ext>`; PDF/JPG/PNG only; re-upload overwrites) | ✅ `Upload201Drawer` | 1 | — |
| 201 expiry         | ✅ `is_expired` derived from `valid_until`, `expired` count in summary | ✅ expired badge | 1 | — |
| Batch endorsement  | ✅ `POST /api/mrfs/:id/endorse-batch` | ✅ `BatchEndorsementDialog` on the Kanban | 1 | — |
| Interview calendar | ✅ `GET /api/applications/:id/interview.ics` | ❌ no download button | 0.5 | Button on Applicant Record; interview scheduling doesn't exist yet (§11 #11) |
| Email              | ❌ | ❌ | 0 | Not started — no mail library installed |

### Card 6 breakdown

| Deliverable | Score | Notes |
| ----------- | ----- | ----- |
| Dashboard   | 0     | `MrfStats` is per-MRF only; no cross-MRF dashboard |
| Deploy      | ~0.2  | Docker Compose is **dev** only (nodemon, Vite dev server, `NODE_ENV=development`) |
| Docs        | ~0.3  | README + this handoff; no API docs |

### Card 7 breakdown

| Deliverable | Score | Status |
| ----------- | ----- | ------ |
| Pool an applicant | 1 | ✅ Built (commits `e98a74a`, `432d04e`). **Not yet tested in the browser with a CV** — no applicant has a CV on file yet (§8 step 1) |
| Import from a file (CSV) | 0 | ❌ Not started — spec in §8 step 2 |

**What Pool does now**

- Sidebar → **Pool an applicant** → `/pool` → `PoolApplicantPage` (search existing applicant → fill form → pick MRF → optional CV via `FileDrop` → submit → redirects to the Applicant Record).
- `GET /api/applicants/search?q=` — matches mobile / email / first / last name, max 5, with latest application + MRF.
- `POST /api/applicants/pool` — JSON or multipart. Reuses an applicant by `applicant_id` or by matching `mobile`, else creates one (`APP-<year>-<seq>`). Blocks if the applicant already has an `active` application in a **different** MRF ("Use Move to another MRF"). Creates the application at `pooled` or `final_interview`. Audit action `pool_applicant`.
- CV: field `cv`, `.pdf/.doc/.docx`, max 10 MB (`middlewares/cvUpload.js`, memory storage). Saved to `backend/uploads/<First>_<Last>_<id8>/cv-<timestamp>.<ext>`; path + original name stored on `applicants.cv_file_path` / `cv_original_name` (migration `20261119030000-add-cv-to-applicants`). The CV lives on the **applicant**, not the application, so it carries over on re-pool.
- Applicant Record header shows **View CV ↗** when `cv_file_path` is set (opens `/uploads/...` in a new tab).

**Known gaps in Pool**

- The MRF picker's **+ Pool an applicant** and **Import from a file** buttons still have no `onClick` (the sidebar links work).
- `/import` has no route → *Page not found*.
- `applicant_number` comes from `Applicant.count() + 1` — can collide if two people pool at the same time or a row is ever deleted. Use `MAX()` inside a transaction (do this before Import, which inserts in bulk).
- Pool isn't wrapped in a transaction: if the application insert fails after the applicant was created, the applicant stays.
- `models/applicant.js` `source` enum still lists only 5 values (no `indeed`, `linkedin`), and the Pool form's `SOURCES` matches the model. The DB has all 7. Sync both before Import, or CSV rows with `indeed`/`linkedin` will fail validation.
- `PoolApplicantPage.tsx` has 18 inline `style={{…}}` blocks — move them into classes per `~/.claude/CSS-RULES.md`.

### Unfinished work outside the cards

- **No automated tests.**
- **Security: `/uploads` is public.** `app.js` serves `backend/uploads` with `express.static` and no auth, so anyone with a URL can open a CV or 201 document. Fix: replace with an authenticated, site-scoped download route (e.g. `GET /api/files/...` or per-document/per-applicant endpoints) and have the frontend fetch with the token.
- **`.gitignore` lists `HANDOFF.md` and `docker-compose.yml`**, but `HANDOFF.md` is already tracked, so edits to it still show up. Decide whether these should be committed and clean up `.gitignore` accordingly.
- Uncommitted: `frontend/src/routes/AppRoutes.tsx` (`RecordStub` commented out — just delete it).

---

## 2. Project overview

**EquiTrack** — Applicant Tracking System (ATS) module of EquiSuite ERP. Manages the recruitment pipeline from approved MRF endorsement to batch endorsement for training or direct department hire.

- **Repo:** `C:\Users\dtabasola\Desktop\EquiTrack`
- **Upstream:** `C:\Users\dtabasola\Desktop\EquiSource` (MRF module, parent)
- **Server target:** `equisuite`

**Business rules**

- Passing the **final interview** counts toward MRF headcount.
- MRFs can go **over requested** (allowed).
- **201 documents** never block interviews, offers or training — only EID.
- **Expired 201 docs** → warning flag, non-blocking.
- 10 required documents: TOR, Diploma, PSA, NBI, SSS, PhilHealth, Pag-IBIG, TIN, Cedula, Police Clearance.
- An applicant can be **active in one MRF at a time**; moving needs "Move to another MRF".

**Stack:** React + TypeScript + Vite · vanilla CSS (design tokens) · Node + Express 5 (plain JS) · Sequelize · MySQL 8 · JWT + RBAC (`super_admin` / `admin` / `recruiter`) · multer · Docker Compose.

---

## 3. Running it

```cmd
cd C:\Users\dtabasola\Desktop\EquiTrack
docker compose --env-file .env.docker up -d --build
```

Always pass `--env-file .env.docker`; Compose doesn't load it on its own.

| Service  | Host port | Container            |
| -------- | --------- | -------------------- |
| MySQL    | `3309`    | `equitrack-db`       |
| Backend  | `7550`    | `equitrack-backend`  |
| Frontend | `5227`    | `equitrack-frontend` |

Open the app at **http://localhost:5227**. Health check: `curl http://localhost:7550/api/health`.

### Env vars (`.env.docker`)

| Var | Required | Purpose |
| --- | -------- | ------- |
| `DB_ROOT_PASSWORD`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | yes | MySQL |
| `JWT_SECRET` | yes | Token signing |
| `AUTH_DEV_BYPASS` | no (default `false`) | `true` = every request runs as superadmin. Dev only |
| `CORS_ORIGINS` | no | Extra allowed frontend origins, comma-separated (e.g. a LAN IP) |
| `AI_PROVIDER`, `AI_API_KEY` | planned (Card 8) | Not read by any code yet |

### After adding or removing a backend package

The container keeps its own `node_modules`, so rebuild with fresh volumes (needed for Import's CSV parser and Card 8's AI/PDF libraries):

```cmd
docker compose --env-file .env.docker up -d --build -V backend
```

### Other commands

```cmd
docker compose --env-file .env.docker down
docker compose --env-file .env.docker restart backend
docker compose --env-file .env.docker logs backend -f
```

---

## 4. Test users

| Username     | Password       | Role        | Site |
| ------------ | -------------- | ----------- | ---- |
| `superadmin` | `admin123`     | super_admin | all  |
| `admin`      | `Password123!` | admin       | ZAP  |
| `recruiter`  | `Password123!` | recruiter   | ZAP  |
| `dtoretto`   | `Password123!` | recruiter   | ZAP  |

All four have `must_change_password = 0`. `admin` and `recruiter` (ZAP) see **1 MRF**; `superadmin` sees all 5 — use it for demos.

---

## 5. API (implemented)

Everything except `/api/health` and `/api/auth/login` needs `Authorization: Bearer <token>`. Tokens last 8 h.

```
GET    /api/health

POST   /api/auth/login                       { username, password } → { token, user }
GET    /api/auth/me
POST   /api/auth/change-password             { current_password, new_password }

GET    /api/mrfs                             filters: track, status, q · site-scoped
GET    /api/mrfs/:id                         detail + stage breakdown
POST   /api/mrfs/:id/endorse-batch           { batch_start, batch_end, trainer, notes }

GET    /api/applicants/search?q=             ≥ 2 chars, max 5 results
POST   /api/applicants/pool                  JSON or multipart (cv file) — see §1 Card 7

GET    /api/applications/mrf/:mrfId          filters: stage, outcome
GET    /api/applications/:id                 applicant, mrf, interviews, offer
PATCH  /api/applications/:id/stage           { stage }
PATCH  /api/applications/:id/release         { outcome, reason }
GET    /api/applications/:id/interview.ics   earliest pending scheduled interview

GET    /api/documents/application/:applicationId   list + summary (incl. expired count)
PATCH  /api/documents/:id                    { status, id_number, valid_until, file_path, original_seen }
POST   /api/documents/:id/upload             multipart: file, valid_until?

GET    /uploads/...                          ⚠️ static, NO auth (see §1)
```

Middleware: `auth.js` (JWT), `rbac.js` (`requireRole(...)`), `siteScope.js` (`req.siteScope`, `null` for super_admin), `upload.js` (201 files, disk), `cvUpload.js` (CVs, memory).

**Audit log** (`auditService.log`) is written for login, change_password, advance_stage, release_application, document_update, endorse_batch and pool_applicant. Log both success and failure.

---

## 6. Database (13 tables, counts as of 2026-11-23)

| Table | Rows | Notes |
| ----- | ---- | ----- |
| `sites` | 4 | BND Binondo, CEB Cebu, ZAP Zapote/Makati, LGP Legazpi |
| `document_types` | 10 | |
| `users` | 4 | |
| `mrfs` | 5 | v2 schema, mirrors EquiSource (0001, 0002, 0004, 0005, 0009) |
| `applicants` | 84 | 0 with a CV on file |
| `applications` | 84 | pooled 27 · initial 23 · final 15 · offer 10 · ready 5 · endorsed 4 |
| `interviews` | 90 | 37 pending with a schedule |
| `job_offers` | 19 | |
| `documents_201` | 830 | seeded 83 × 10 (pooled applicants don't get 201 rows automatically — check) |
| `batch_endorsements` | 7 | |
| `batch_endorsement_applicants` | 12 | |
| `audit_logs` | 63 | |
| `SequelizeMeta` | 16 | all migrations applied |

Connect from the host: `127.0.0.1:3309`, schema `equitrack`, user `equitrack` (password in `.env.docker`).

### Key enums

- `applications.stage` (7): `pooled, initial_interview, final_interview, job_offer, ready_to_endorse, endorsed, hired`.
- `applications.outcome`: `active, withdrawn, not_passed, declined, moved, reserve`. `active` = not released. Released cards stay in their column, dimmed, with an outcome chip.
- `documents_201.status`: `missing, received, verified, rejected`. **No `expired` value** — derived from `valid_until < today` at read time.
- `applicants.source` (DB): `walk_in, jobstreet, indeed, linkedin, facebook_jobs, employee_referral, re_pooled`. ⚠️ Model and Pool form list only 5 (§1).

### `applicants` columns

`id` (UUID) · `applicant_number` (`APP-2026-0001`) · `first_name` · `middle_name` · `last_name` · `mobile` (unique, dedupe key, `09XXXXXXXXX`) · `email` · `city` · `source` · `on_file_since` · `cv_file_path` · `cv_original_name`.

### MRF v2 fields

`id` (UUID) · `equisource_id` (int, unique, FK to EquiSource) · `mrf_number` · `position_id` / `position_name` · `request_type` · `requestor_id` · `department_id` · `business_unit` · `campaign` · `rank` · `pay_band` · `hiring_track` · `equipment_kit` · `date_needed` · `shift` · `reason` · `replaced_employee_id` / `replaced_last_day` · `status` · `current_step` / `total_steps` · `is_backfill` · EquiTrack-only: `requested_headcount`, `passed_final_count`, `site_id`.

### Commands

```cmd
docker exec -it equitrack-backend npx sequelize-cli db:migrate
docker exec -it equitrack-backend npx sequelize-cli db:migrate:undo --name <file>
docker exec -it equitrack-backend npx sequelize-cli db:seed:all
docker exec -it equitrack-backend npx sequelize-cli db:seed --seed <file>
docker exec -it equitrack-db mysql -u equitrack -p equitrack
```

---

## 7. Frontend

| Route | Page |
| ----- | ---- |
| `/login` | `LoginPage` |
| `/change-password` | `ChangePasswordPage` |
| `/mrfs` | `MrfPickerPage` |
| `/mrfs/:mrfId/pool` | `KanbanPage` (+ `BatchEndorsementDialog`) |
| `/applications/:applicationId` | `ApplicantRecordPage` (+ `Upload201Drawer`, View CV) |
| `/pool` | `PoolApplicantPage` (+ `FileDrop` for the CV) |
| `/import` | ❌ not built — *Page not found* |
| `*` | Not found |

- Colours come from `frontend/src/styles/tokens.css` (EquiSuite tokens). Never hard-code a colour; add missing tokens under the `ET:` section.
- Follow `~/.claude/CSS-RULES.md` for any CSS work.
- `App.css` must stay imported in `App.tsx`, or the app renders unstyled.
- Icons: `lucide-react`.
- `fileUrl()` in `api/client.ts` turns a stored `uploads/...` path into a full URL — will need to change when `/uploads` gets auth.
- `FileDrop` is a reusable drag-and-drop picker — reuse it for the CSV import upload step.
- Kanban shows endorse errors with `alert()` — replace with an inline notice when convenient.

---

## 8. Next session plan (agreed 2026-11-23, none of it done yet)

Order: **1. Test CV upload → 2. Import from a file (CSV) → 3. AI integration.**

### Step 1 — Test CV upload in the browser (quick)

1. Open http://localhost:5227, log in as `superadmin` / `admin123`.
2. Sidebar → **Pool an applicant**.
3. Fill the form (e.g. `Test`, `User`, `09171234567`, pick an MRF), drag-and-drop or click to attach a PDF CV, submit.
4. Expected: redirect to the Applicant Record, header shows **View CV ↗**, clicking it opens the PDF. A row in `applicants` now has `cv_file_path` set, and the file is under `backend/uploads/Test_User_<id8>/`.
5. Also try: a `.docx`, a > 10 MB file (expect "CV is too large"), a `.png` (expect "CV must be a PDF or Word file").

### Step 2 — Import from a file (CSV) — not built

**Backend**

- `GET /api/applicants/import/template` — download the CSV template.
- `POST /api/applicants/import` — parse CSV, validate, bulk insert. Needs a CSV parser package (e.g. `csv-parse`) → rebuild with `-V` (§3).
- Suggested split: a **check** call that returns per-row statuses without writing, then a **commit** call that inserts the accepted rows in **one transaction** and writes one audit entry (`import_applicants`) with counts.
- Reuse Pool's logic (dedupe by mobile, one-active-MRF rule, applicant number) — move it into a service so both endpoints share it. Fix the `applicant_number` race first (§1).

**Frontend**

- `pages/ImportPage.tsx` — stepper: **upload → check → import**.
- `api/applicants.ts` — add `importApplicants()` and `downloadTemplate()`.
- `AppRoutes.tsx` — add the `/import` route. Wire the MRF picker's **Import from a file** button too.

**CSV template**

```
first_name,middle_name,last_name,mobile,email,city,source,mrf_number,start_at_stage
Juan,,Dela Cruz,09171234567,juan@example.com,Manila,walk_in,MRF-2026-0001,pooled
Maria,,Santos,09181234567,maria@example.com,Makati,jobstreet,MRF-2026-0001,pooled
```

**Validation**

- Required: `first_name`, `last_name`, `mobile`, `mrf_number`.
- Dedupe: `mobile` / `email` against existing applicants (and against other rows in the same file).
- MRF exists: look up `mrf_number`; it must also be inside the user's site scope.
- `source` must be one of the 7 DB values; `start_at_stage` must be `pooled` or `final_interview` (default `pooled`).

**Row statuses**

| Status | Meaning |
| ------ | ------- |
| `ready` | New applicant, all good |
| `on_file` | Mobile/email matches an existing applicant — prompt: same person (pool them) or skip |
| `already_pooled` | That applicant already has an active application |
| `fix_needed` | Missing required field, bad value, or unknown MRF |

### Step 3 — AI integration (Card 8) — not built

Flow: **CV/Resume parsing → Screening (+ suggest which position/campaign they fit) → AI note taker for interviews.**

**Phase A — Foundation**

- `backend/src/services/aiService.js` — one wrapper for all AI calls, provider picked by env.
- Env: `AI_PROVIDER`, `AI_API_KEY` (add to `.env.docker`; never commit the key).
- Smoke test: one simple call to confirm the key and connection work.

**Phase B — CV parsing**

- `POST /api/ai/parse-cv` — reads the applicant's CV, returns JSON: `first_name`, `last_name`, `email`, `mobile`, `skills[]`, `experience[]`, `education[]`.
- UI: **Parse CV** on the Pool page (auto-fill the form after a CV is dropped) and on the Applicant Record (parsed data tab).

**Phase C — Screening + position/campaign suggestion**

- `POST /api/ai/screen` — takes `applicant_id`, compares parsed CV against open MRFs (position, campaign, requirements). Returns a fit score per MRF (0–100), recommended MRF(s) with reasoning, and missing skills.
- UI: **AI Suggest** on the Pool page (suggest the MRF) and fit score per applicant in the MRF pool.

**Phase D — Interview note taker**

- `POST /api/ai/notes` — takes `application_id` + `transcript` (text). Returns a summary, scores (communication, technical, culture fit, 1–5), pass/fail recommendation with reasoning, and follow-up questions for the next stage.
- UI: **Generate Notes** on the Applicant Record interview timeline.

**AI-generated data is a suggestion.** A recruiter confirms parsed fields before they're saved, and screening/notes never move a stage on their own. Log AI calls to the audit log.

---

## 9. Open decisions (answer before building Card 8)

| # | Question | Options | Suggested |
| - | -------- | ------- | --------- |
| 1 | AI provider | OpenAI · Anthropic (Claude) · Google (Gemini) · Local (Ollama) | Pick on budget + data-privacy rules (CVs are personal data). Keep `aiService.js` provider-agnostic either way |
| 2 | How the CV reaches the AI | A. Send the PDF directly (multimodal) · B. Extract text first (`pdf-parse` for PDF, `mammoth` for .docx) then send text · C. Text first, fall back to multimodal | **B** — cheaper, works with any provider. Note `mammoth` handles `.docx` only; old `.doc` needs another tool or should be dropped from the allowed types. Scanned PDFs have no text → needs C |
| 3 | Interview transcript source | A. Manual paste · B. Audio upload → speech-to-text → notes · C. Real-time transcription | **A** for MVP, audio later |
| 4 | Where results show | Parsing: Pool page + Applicant Record · Screening: Pool page + MRF pool · Notes: Applicant Record timeline | As listed |
| 5 | Cost control | A. Unlimited (dev) · B. Limit per user/day · C. Cache results | **C** — store parsed CV / screening results so the same CV isn't re-parsed. Needs a table or JSON columns (new migration) |
| 6 | Where parsed/AI data is stored | JSON column on `applicants` vs. new `ai_results` table (type, input hash, output, model, created_by) | New table — gives caching (#5) and an audit trail in one place |

---

## 10. Gotchas

1. Always `--env-file .env.docker`.
2. Use `config/config.js` (per `.sequelizerc`), not `config/database`.
3. Migration order matters — on FK errors, rename to an earlier timestamp.
4. `models/index.js` auto-discovers models; no manual registration.
5. Route order: `/api/applications/mrf/:mrfId` before `/api/applications/:id`. Same idea for `/api/applicants/import/template` vs. any future `/api/applicants/:id`.
6. Call `auditService.log()` in every mutation.
7. **Login says "Can't reach the server"** → backend down, still starting, or blocked by CORS. In DevTools Network, a real wrong password is **401**, a blocked request has **no status**.
8. Open the app at `localhost:5227`. From another machine, change both `VITE_API_URL` and `CORS_ORIGINS`.
9. Express crashes at start if a route handler is `undefined` (`argument handler must be a function`) — check the controller's `module.exports`.
10. The `*` route must render `NotFoundPage`, not redirect, or you get an infinite redirect loop.
11. `login.json` in the repo root holds a real superadmin token — don't commit it (it's in `.gitignore`).
12. New Sequelize enum values need a migration **and** a model update — the model validates before MySQL does.
13. Multipart requests: let `poolApplicant()`-style helpers send `FormData`; the default 15 s axios timeout is too short for big files (Pool uses 60 s).

---

## 11. Known gaps (carried over)

1. **`requested_headcount`** isn't in EquiSource — manual input for now.
2. **`position_name`** — resolve from EquiSource `positions` later.
3. **`site_id`** isn't in EquiSource (only `department_id`) — map from department later.
4. **Public application form** — later.
5. **Audit log retention** — keep forever for now.
6. **Queryable expiry** — if needed, use a generated column, not an enum value.
7. **`counts_toward_mrf`** is backend-owned; the frontend only reads it.
8. **Released apps** stay in their column (dim + chip). Add a collapsed tray per column only if it gets noisy.
9. **`hired`** has no transition yet (direct-hire flow). `endorsed` is reached through batch endorsement.
10. **`mrfs.passed_final_count` is never updated.** The board computes it live. Fix with a hook on advance/release, or compute on read.
11. **Interview records aren't created** when a stage advances, and there's no scheduling UI — the `.ics` endpoint only works for seeded interviews. This also matters for the AI note taker (Phase D needs an interview to attach notes to).

---

## 12. After this plan

1. Security fix: authenticated `/uploads` (§1).
2. End-to-end UAT of the whole pipeline (MRF → pool/import → interviews → offer → 201 → batch endorsement).
3. Card 5: `.ics` button + interview scheduling, then email.
4. Card 6: dashboard → production Dockerfiles/compose → API docs.
