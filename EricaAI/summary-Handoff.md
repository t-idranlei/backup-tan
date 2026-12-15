# EricaAI — Summary Handoff & Verification System

> **EricaAI** = EquiServe Registry of Invoices for Claims Automation (POC, local only — no deployment).
> **Prepared:** 2026-10-21 by Claude (QA / Code Review / Refactor / Hard fixes)
> **For:** DeepSeek (Code proper & Project Management) and the project owner (tester)
> **Repo state:** branch `main`, last commit `ac8b77c`. **Everything below is uncommitted** in the working copy.
> **Update (2026-10-21, later):** cleanup round done — see **§7 C** (C-01…C-08) and the ✅ marks in **§10/§11**. Backend now has **`npm test` (25 tests, all passing)**; run it before and after every change.

---

## 0. How to use this document (DeepSeek, read first)

1. Read **§2 Ground rules** before touching anything.
2. Go through the **§7 Task ledger**. For every task ID, run the **Verify** steps and record the result.
3. Read **§8 Hard fixes** — these are the non-obvious fixes. Confirm each root cause is really gone; do not "simplify" them back.
4. Use **§9 QA plan** for end-to-end checks (the owner runs uploads with real scans; you prepare and review).
5. Pick up **§10 Refactor backlog** and **§11 Open issues** as planned work.
6. Report back using this format (one row per task ID):

| Task ID | Verified? (✅ / ❌ / ⚠️) | Evidence (command, file:line, screenshot, log line) | Notes / follow-up |
|---|---|---|---|

---

## 1. Team & roles

| Role | Who | Owns |
|---|---|---|
| Product owner / tester | Project owner (EquiServe dev) | Real-scan uploads, acceptance, decisions, commits |
| Code proper & Project Management | **DeepSeek** | Feature code, task tracking, verifying this ledger, planning the backlog |
| QA, Code review, Refactor, Hard fixes | **Claude** | Root-cause analysis, difficult fixes ("pangdiinan"), reviews, this handoff |

**Escalation path:** if DeepSeek and the owner can't resolve something (wrong extraction, Vertex behaviour, data-model change), log it in §11 with symptom + console log + scan description (no confidential data) and pass it to Claude.

---

## 2. Ground rules (must follow)

1. **No commits / pushes** unless the owner asks. Stay on the current branch.
2. **Confidential data:** never commit `backend/uploads/`, `samples/`, `.env`, or any `.tif/.pdf/.jpg` scans. Don't paste patient data into chats.
3. **Don't test with the owner's real scans** unless asked — use synthetic images / a fake Gemini (see §12) for automated checks.
4. **Before saving any file in `backend/src`**, make sure no upload is running (nodemon restarts the server and kills in-flight uploads):
   ```bash
   /c/xampp/mysql/bin/mysql.exe -u root ericaai_db -e "SELECT id, status, createdAt FROM Batch WHERE status='UPLOADED';"
   ```
   A batch created in the last few minutes with status `UPLOADED` = upload in progress → wait.
5. **Prisma migrations:** the DB once had `prisma db push` drift. **Never accept a reset** from `prisma migrate dev`. Procedure:
   ```bash
   npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script > prisma/migrations/<timestamp>_<name>/migration.sql
   npx prisma migrate deploy
   ```
   Stop the backend dev server before `npx prisma generate` (Windows locks the engine DLL).
6. **Ports:** backend `7900`; frontend = whatever `frontend/vite.config.ts` says (currently `5207`, `strictPort: true`). Don't change.
7. **Gemini settings are owner-tuned:** `thinkingLevel: "low"`, timeouts, output limits in `callGemini` — change only with the owner's OK.
8. **`npm test` before and after** every backend change (must stay all-green). Add a test for every bug you fix.

---

## 3. Project snapshot

| Layer | Tech |
|---|---|
| Frontend | React 19 + TypeScript + Vite + vanilla CSS (`frontend/`) |
| Backend | Node 24, Express 4, **ESM** (`"type": "module"`) (`backend/`) |
| DB | XAMPP **MariaDB 10.4** (`ericaai_db`) via Prisma 5.22 (`provider = "mysql"`) |
| AI | Gemini on **Vertex AI** (`VERTEX_ENDPOINT`, `VERTEX_MODEL`, API key in URL), REST `generateContent` with `responseSchema` |
| Images | `sharp` (TIF/JPG/PNG), `pdf-to-img` (PDF) |

**Run**
```bash
cd backend && npm run dev      # http://localhost:7900  (health: /api/health)
cd frontend && npm run dev     # http://localhost:5207
cd backend && npm test         # 25 offline tests (fake Gemini, synthetic pages, no DB writes) — ~25s
```

**Dependencies (backend):** `@prisma/client`, `express`, `cors`, `dotenv`, `morgan`, `multer`, `sharp`, `pdf-to-img`, `json2csv`, `xlsx`. Gemini is called with plain `fetch` (REST) — the Google SDK packages were removed (unused).

**Env vars (names only)** — `backend/.env`: `DATABASE_URL`, `GEMINI_API_KEY`, `VERTEX_MODEL`, `VERTEX_ENDPOINT`, `PORT`, `NODE_ENV`, optional `GEMINI_CONCURRENCY` (default 3). `GCP_*` / `GOOGLE_APPLICATION_CREDENTIALS` are leftovers (Document AI, unused).

**Migrations (all applied):**
1. `20261015053046_init`
2. `20261019063724_page_viewer_and_line_boxes`
3. `20261021010000_record_db_push_columns` — records `db push` drift; **marked applied**, not run
4. `20261021010100_claim_types_multi_soa_documents`

> ✅ `backend/.gitignore` no longer ignores `prisma/` → schema + migrations show up in `git status` (untracked until the owner commits). See §10 R-01.

---

## 4. Architecture

### 4.1 Upload pipeline (SOA scan → claim lines + documents)
```
POST /api/upload (files[])
 └─ per file (timed, see ⏱️ log)
    ├─ ingestFile          batch.service   save original, split pages → uploads/batch-<id>/page-N.jpg
    │                                       refuse if same file is still processing (409)
    ├─ analyzePacket       ocr.service
    │   ├─ classifyPages   chunks of ≤6 pages, 800px, output ≤4096 tokens; on timeout/cut-off → split chunk
    │   │                  → page kind, SOA no., patient, signatories(≤3), "Page X of Y", newDocument
    │   ├─ readStatement   per SOA statement: rows + every money column + row box; grand-total self-check
    │   ├─ readDocuments   group non-SOA pages → LOE / CHARGE_SLIP / RECEIPT / OTHER, read each (charge slips in 2-page chunks)
    │   └─ "SOA" with 0 rows → re-read as documents (bill summaries)
    ├─ toClaimLines        claim.service   IP/OP + HB/PF per statement; HB+PF rows split into 2 lines
    ├─ saveStatement       upload.ctrl     upsert Soa, BatchSoa link, InvoiceLines
    ├─ saveDocuments       match.service   score docs vs rows → MATCHED / NEEDS_REVIEW / UNASSIGNED / SOA_LEVEL
    ├─ (no SOA in scan)    attachDocumentsOnly → attach to SOA with same patient, else "waiting for an SOA"
    ├─ replaceBatches      remove earlier copies of the same file (only after success)
    └─ reconcileSoa        totals, line issues, status
```
Supporting docs: `POST /api/soa/:id/documents` → same pipeline with `readSoa: false` (no SOA tables; single-patient "SOA" pages → CHARGE_SLIP).

### 4.2 File map (backend/src)
| File | Responsibility |
|---|---|
| `app.js`, `server.js`, `db.js` | Express app, routes, static `/api/uploads`, shared Prisma client. `server.js` marks leftover `UPLOADED` batches as FAILED on start (interrupted uploads) |
| `services/ocr.service.js` | **All Gemini work**: prompts, schemas, `callGemini` (slots, backoff, timeouts, stats), classify (chunked), SOA rows, documents, `analyzePacket` |
| `services/claim.service.js` | Patient type / bill type resolution, HB/PF split → claim lines |
| `services/match.service.js` | Document ↔ claim-line scoring, save docs, re-match, find SOA for doc-only scans |
| `services/batch.service.js` | Ingest, in-flight tracking, duplicate guard, replace/remove batch, delete SOA |
| `services/reconcile.service.js` | Line issues + SOA totals/status |
| `services/document.service.js` | Rasterize TIF/PDF/image to page JPGs |
| `utils/names.js` | `nameScore`, `isSignatory`, `isOrganization` |
| `utils/timing.js` | Per-upload stats (AsyncLocalStorage) + `⏱️` console summary |
| `utils/dates.js` | Shared `toDate()` (AI date string → UTC Date) |
| `controllers/upload.controller.js` | SOA scan upload, doc-only scans |
| `controllers/supporting.controller.js` | Supporting upload, assign doc, unattached scans, attach scan |
| `controllers/document.controller.js` | Per-line manual LOE / charge-slip upload (owner's original flow, upgraded) |
| `controllers/line.controller.js` | Save remarks |
| `routes/*.js` | soa, upload, export, documents (`/api/lines`), docs (`/api/documents`), batch (`/api/batches`) |
| `../tests/*.test.mjs` | `npm test`: names, claim split, grouping, chunked classify (fake Gemini), matching, reconcile, timing |
| `../test-ocr.js` | Manual CLI: `node test-ocr.js "<file>" [--supporting] [--keep]` → runs `analyzePacket`, prints result + `⏱️`, **no DB writes**, deletes temp page images unless `--keep` (git-ignored) |

### 4.3 File map (frontend/src)
| File | Responsibility |
|---|---|
| `pages/SoaReview.tsx` | Dashboard: status cards, search, TYPE/DOCS columns, two-step Delete |
| `pages/SoaDetail.tsx` | 3-panel: viewer · claim lines · tabs (Claim line, Batch reg, SOA checks, Documents) |
| `pages/ScanBatches.tsx` | SOA scan upload, result message, elapsed timer |
| `components/DocumentViewer.tsx` | Page strip, zoom, row boxes, highlight of selected line's document pages |
| `types.ts` | API types + helpers (`peso`, `pageRange`, `soaTypeLabel`, `formatElapsed`) |

---

## 5. Data model (key fields)

- **Soa**: `soaNumber` (unique), provider, payorHmo, dates, `soaTotal`, `linesTotal`, `invoiceLines`, `linesToCheck`, `documentsCount`, `status` (CHECKS_PASSED / NEEDS_CHECKING / WITH_PROBLEMS), **`patientType`** (IP/OP), **`billType`** (HB/PF/HB_PF), **`columns`** (money headers), `controlNumber`.
- **Batch** (one uploaded file): `purpose` (SOA_PACKET / SUPPORTING), `fileHash`, `pages`, `pageInfo` ([{pageNo, file, kind, soaNumber}]), `status` (UPLOADED / EXTRACTED / FAILED), `error`, legacy `soaId`.
- **BatchSoa**: many-to-many Batch ↔ Soa (a scan can hold several SOAs; an SOA can span scans).
- **InvoiceLine** (claim line): `lineNo`, **`sourceRowNo`** (HB & PF lines of one SOA row share it), **`claimType`** (IP_HB / OP_HB / IP_PF / OP_PF), `lineType` (label), patient fields, `hospBill`, `pfBill`, **`rowTotal`**, `amountDue` (this line's share), **`breakdown`** ([{label, amount}]), `bbox`, `remarks`, `rawJson` (incl. split `flags`).
- **LineDocument**: `invoiceLineId` (nullable = unassigned), `soaId`, `batchId`, `pageFrom/To`, `docType` (LOE / CHARGE_SLIP / RECEIPT / OTHER), `loeNumber` (ref no.), `patientName`, `amount`, `extracted` (items, gross/HMO amounts, missingPages…), `matchScore`, `source` (MANUAL / PACKET / UPLOAD), `status` (PENDING / MATCHED / NEEDS_REVIEW / FLAGGED / UNASSIGNED / SOA_LEVEL).

---

## 6. API reference

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Health |
| POST | `/api/upload` | SOA scans (`files[]` ≤20, optional `batchNumber`) |
| GET | `/api/soa` | Dashboard list |
| GET | `/api/soa/:id` | Detail: batches+pages, lines (+issues, +documents), all documents |
| DELETE | `/api/soa/:id` | Delete SOA (+lines, docs, scans used only by it; shared scans unlinked). 409 while processing |
| POST | `/api/soa/:id/documents` | Supporting docs, many files; auto-sorted & matched |
| POST | `/api/soa/:id/attach-batch` | `{ batchId }` attach a doc-only scan to this SOA |
| GET | `/api/batches/unattached` | Doc-only scans waiting for an SOA |
| PATCH | `/api/documents/:id` | `{ invoiceLineId \| null }` manual assign / unassign / confirm |
| POST | `/api/lines/:lineId/documents` | Manual single doc for one line (`file`, `docType`) |
| PATCH | `/api/lines/:lineId/remarks` | `{ remarks }` |
| GET | `/api/export/:soaId?format=xlsx\|csv\|json` | Export with claim type + breakdown columns |
| GET | `/api/uploads/batch-<id>/page-N.jpg` | Page images (static) |

---

## 7. Task ledger

Status: ✅ done & checked by Claude (offline/synthetic) · 🧪 owner-tested with real scans · ⏳ open.
"Verify" = what DeepSeek should check (code review + quick run). Use synthetic data unless the owner runs it.

### A. Baseline (before Oct 21)
| ID | Task | Owner | Status | Verify |
|---|---|---|---|---|
| A-01 | Multi-page viewer (all pages, page strip, zoom) | Claude | 🧪 | Open any SOA → page strip lists every page; arrows ← → change page |
| A-02 | Extract claim lines from SOA pages only (page classification) | Claude | 🧪 | `analyzePacket` classifies pages; LOE/charge-slip pages never produce lines |
| A-03 | Clickable lines ↔ row highlight on scan, search | Claude | 🧪 | Click line → viewer jumps + yellow box; click box → selects line |
| A-04 | Export Excel/CSV/JSON | Claude | ⏳ verify new columns | `GET /api/export/:id?format=csv` has `Claim_Type`, `SOA_Row`, breakdown columns |
| A-05 | Per-line LOE upload + MATCHED/FLAGGED validation | Owner/DeepSeek (upgraded by Claude) | ⏳ | `document.controller.js` reads all pages, compares to `rowTotal` |
| A-06 | Remarks endpoint | Owner/DeepSeek | ✅ | `PATCH /api/lines/:id/remarks`; UI saves on blur ("Saved") |
| A-07 | Tabs UI (Claim line / Batch reg / SOA checks / Documents) | Owner/DeepSeek | ✅ | Layout kept; content wired to real data |

### B. Oct 21 — Claude
| ID | Task | Status | Key files | Verify |
|---|---|---|---|---|
| B-01 | Claim type (IP/OP × HB/PF) per statement; removed hard-coded `"SOA_LINE"` | 🧪 | claim.service, upload.controller | No new line has `lineType = 'SOA_LINE'`; `claimType` set |
| B-02 | HB+PF row → 2 claim lines; skip ₱0 parts; flag HB+PF≠total | 🧪 | claim.service | Row with HB 18,520.91 + PF 14,800 → 2 lines, same `sourceRowNo` |
| B-03 | Several SOAs per scan (grouped by bill no.), `BatchSoa` | ✅ (untested: real HB+PF-SOA scan) | ocr.service `assignSoaPages`, upload.controller | Upload response `soas[]` > 1 for two-statement scans |
| B-04 | Full SOA breakdown (every money column) | 🧪 | ocr.service `LINES_PROMPT`, SoaDetail | Claim line tab shows all columns; export has them |
| B-05 | Packet documents grouped, read, auto-matched | 🧪 | ocr.service `groupDocuments/readDocument`, match.service | Docs tab: LOE ✓ / CS ✓ checklist |
| B-06 | Charge slip: items, gross vs HMO-covered (not "Still Due") | 🧪 | ocr.service `DOC_PROMPTS.CHARGE_SLIP` | Itemized table shows "Total charges" + "Covered by HMO" |
| B-07 | One-shot supporting docs upload | 🧪 | supporting.controller, SoaDetail | Many files → sorted, matched, summary message |
| B-08 | Manual assign / confirm / "Scans waiting for an SOA" + Attach | ✅ (UI untested) | supporting.controller, SoaDetail | Dropdown assign; Attach button links scan |
| B-09 | Documents returned by API; remarks saved | 🧪 | soa.routes, SoaDetail | `GET /api/soa/:id` lines[].documents non-empty when matched |
| B-10 | Viewer: SOA label, highlight pages of the selected line's docs | ✅ | DocumentViewer, SoaDetail | Select line → yellow page tabs |
| B-11 | SOA review: types, TYPE/DOCS columns, search | ✅ | SoaReview, types | No `any`; search filters |
| B-12 | Signatories never patients (fixes 1–5) | 🧪 | ocr.service prompts, utils/names | No line/doc named after "Certified Correct" signer |
| B-13 | No fake SOA from per-patient bill summaries; doc-only scans attach to the right SOA | 🧪 | ocr.service `analyzePacket`, upload.controller `attachDocumentsOnly`, match.service `findSoaForDocuments` | Doc-only scan → "No SOA in … → SOA <no>" |
| B-14 | Safe re-upload: replace old copy only after success; idempotent cleanup | ✅ | batch.service | Failed re-upload keeps old data |
| B-15 | Duplicate-upload guard (same file still processing → 409) | ✅ (synthetic test) | batch.service `ingestFile` | Second upload of same file returns "still being processed" |
| B-16 | Delete SOA (two-step button) | ✅ (synthetic test) | batch.service `removeSoa`, soa.routes, SoaReview | Shared scans kept/unlinked; 404 twice |
| B-17 | Gemini reliability: global concurrency, backoff, thinking-config fallback, labelled errors | ✅ | ocr.service `callGemini` | 429/5xx retried; `GEMINI_TIMEOUT`/`GEMINI_CUT_OFF` codes |
| B-18 | Per-upload timing `⏱️` + per-call `🕒` logs; UI elapsed timer | 🧪 | utils/timing, controllers, ScanBatches, SoaDetail | Console shows stage breakdown + Gemini stats |
| B-19 | FAVILA fixes: Detailed Patient SOA = charge slip; chunked classify + split on timeout; small classify output; ≤3 signatories; "Page X of Y" completeness | 🧪 | ocr.service, soa.routes, SoaDetail | 12-page doc-only packet classifies in chunks; "page 5 of 8 missing" warning |
| B-20 | Migration drift handled without reset | ✅ | prisma/migrations | `npx prisma migrate status` = up to date |

### C. Oct 21 — cleanup round (Claude, "make sure hindi masisira")
Approach: **tests first** (baseline 21/21 on the untouched code), then each fix, then the full suite again (25/25), plus syntax check, `prisma validate`, frontend `tsc` + `eslint`, and live API smoke test (`/api/health`, `/api/soa`, `/api/batches/unattached`). No behaviour of the upload pipeline was changed except C-05/C-06.

| ID | Fix | Backlog ref | Files | Verify |
|---|---|---|---|---|
| C-01 | Automated tests + `npm test` (no real scans, no Gemini cost, no DB writes) | R-07 | `backend/tests/*`, `backend/package.json` | `cd backend && npm test` → 25 pass |
| C-02 | `test-ocr.js` fixed: uses `analyzePacket`, `--supporting`, `--keep`, `⏱️` summary, deletes temp page images | R-03, O-09 | `backend/test-ocr.js` | `node --check test-ocr.js`; run on a scan → no `%TEMP%\erica-ocr-*` left |
| C-03 | Removed dead `services/gemini.service.js`; uninstalled `@google/genai`, `@google/generative-ai` | R-04 | `backend/src/services/gemini.service.js` (deleted), `package.json`, `package-lock.json` | `grep -r "@google" backend/src` → nothing; app imports OK |
| C-04 | Shared `toDate()` | R-08 | `src/utils/dates.js` (new), `upload.controller.js`, `match.service.js` | Only one `toDate` definition in `src/` |
| C-05 | Interrupted uploads cleaned on server start (`UPLOADED` → `FAILED` "Interrupted: … Upload it again.") | R-12 | `src/server.js` | Restart backend → console `🧹 Marked N interrupted upload(s) as FAILED` when any exist |
| C-06 | SOA status counts lines whose LOE / charge slip is incomplete ("Page X of Y" missing) → `NEEDS_CHECKING` | R-11 | `src/services/reconcile.service.js` (`countLinesToCheck`) | Test "incomplete charge slip marks both lines…"; dashboard "To check" |
| C-07 | `prisma/` (schema + migrations) no longer git-ignored | R-01 | `backend/.gitignore` | `git check-ignore backend/prisma/schema.prisma` → not ignored |
| C-08 | Deleted Claude's temp copies of scan pages / OCR output (`%TEMP%\erica-ocr-*`, session scratch) | O-09 | — (outside repo) | `%TEMP%\erica-ocr-*` gone; originals untouched in `samples/` / Downloads |

---

## 8. Hard fixes ("pangdiinan") — root causes & what not to undo

### H1 — Claim lines were "inaccurate as hell"
- **Symptom:** one 2-patient SOA produced 106 lines; totals summed across pages.
- **Root cause:** every page of the packet (SOA + LOEs + charge slips) was sent with "extract lines"; per-page totals were added.
- **Fix:** classify pages first; read rows from SOA pages only; take the printed Grand Total once; re-read once if rows ≠ total.
- **Don't undo:** never extract lines from non-SOA pages; never sum per-page totals.

### H2 — Everything was `SOA_LINE`
- **Root cause:** `lineType: "SOA_LINE"` hard-coded in the upload controller; type asked per row (inconsistent).
- **Fix:** type decided per statement (title + columns), cross-checked by `resolvePatientType/resolveBillType`; SOA `billType` reflects the lines actually created (PF column of zeros ≠ PF).

### H3 — HB + PF in one row
- **Fix:** split into two claim lines sharing `sourceRowNo`; HB = total − PF when HB+PF ≠ total (flagged) so the SOA still reconciles. LOE matching compares against **`rowTotal`** (LOE limits cover HB+PF).

### H4 — Validator (signatory) read as patient; fake SOA from a bill summary
- **Symptom:** lines for the "Certified Correct" signer with the patient's amount; SOA number = "Registry Tracking No."
- **Root causes:** "Summary of Statement of Account" (one patient) classified as SOA; on the totals page the only name was the signatory; a "page 1 = SOA" fallback created SOAs for doc-only scans.
- **Fix:** prompts (patient only from patient field/column; Registry Tracking No. never an SOA no.), signatory list from classify, code guards (`isSignatory`, `isOrganization`), "SOA" with zero rows → re-read as document, removed fallback, doc-only scans attach to the SOA with the same patient.
- **Residual risk:** an adult patient who signs their own conforme could be listed as signatory (owner chose not to fix yet — §11 O-04).

### H5 — Vertex timeouts / 429
- **Findings:** text-only request = 1.3 s → network fine; default thinking was the cost driver.
- **Fix:** owner set `thinkingLevel: "low"`; Claude added global concurrency (3), exponential backoff honouring `Retry-After`, timeout by image count (`45s + 10s/image`, max 240s), fallback when a model rejects `thinkingConfig`, `🕒` per-call log.

### H6 — Charge slips cut off / wrong totals
- **Fix:** read charge slips 2 pages per request and merge; capture `grossAmount` and `hmoAmount` (+ HB/PF parts); never use "Total Amount Still Due"/"Balance"; `MAX_TOKENS` reported as `GEMINI_CUT_OFF`.

### H7 — Re-upload lost data; cleanup race; double processing
- **Symptoms:** failed re-upload deleted the working SOA; "Record to delete does not exist"; two uploads of one file ran together.
- **Fix:** replace old copies only after success; `deleteMany` (idempotent); in-flight batch tracking; duplicate guard (409) with immediate reservation; cleanup errors logged, never fail the new upload.

### H8 — One packet never finished classifying (15 min of timeouts)
- **Scan facts:** no SOA table; 9/12 pages titled "…Statement of Account" (summary + "Detailed Patient Statement of Account"); dense pages; page 5 of 8 missing.
- **Fix:** prompt rule ("Statement of Account" in a title ≠ SOA; detailed/summary patient statements = CHARGE_SLIP); classify in chunks ≤6 pages; classify output ≤4096 tokens; on timeout/cut-off split the chunk (6→3→1) instead of repeating; unreadable single page → OTHER; signatories ≤3/page; "Page X of Y" read → grouping across chunks + `missingPages` warning on documents and lines.
- **Owner result:** ✅ works ("saved").

### H9 — Prisma drift
- **Fix:** recorded `db push` columns as an applied migration; new migration generated with `migrate diff` and applied with `migrate deploy`. See §2 rule 5.

---

## 9. QA plan (owner runs real scans; DeepSeek reviews results)

| # | Scenario | Expected |
|---|---|---|
| Q1 | Outpatient multi-page SOA (PF column all zero) | All lines OP HB; breakdown = all money columns; totals match; no PF lines |
| Q2 | Inpatient SOA with Hosp Bill + PF columns | Each row → IP HB + IP PF; LOE matched to HB line, shown on both |
| Q3 | Packet: SOA + LOEs + charge slips | Docs grouped per patient; LOE limit = row total → MATCHED |
| Q4 | Doc-only packet (no SOA table) | No new SOA; "No SOA in … → SOA <no>"; checklist ✓ LOE / ✓ CS |
| Q5 | Doc-only packet, patient in no SOA | Shows under "Scans waiting for an SOA"; Attach works |
| Q6 | Same file uploaded twice quickly | Second → "still being processed" (409) |
| Q7 | Re-upload same file after success | Old batch replaced; no duplicate lines/docs |
| Q8 | Statement with missing "Page X of Y" | ⚠ "page N of Y missing" on doc card + line issue |
| Q9 | Delete SOA | Two-step confirm; SOA gone; shared scans kept |
| Q10 | Big packet (12+ pages) | Console shows `✂️ … splitting` only if needed; `⏱️` summary at end |
| Q11 | Export | CSV/XLSX have Claim_Type, SOA_Row, Row_Total, breakdown columns |

**Console signs:** `🕒` per Gemini call · `✍️` signatories · `🚫` dropped row / not-patient name · `📄` statements / incomplete docs · `✂️` classify split · `⏳` retry · `⏱️` per-file summary.

---

## 10. Code review findings & refactor backlog

| ID | Priority | Item | Where | Status |
|---|---|---|---|---|
| R-01 | P1 | `prisma/` ignored by git → schema & migrations not versioned | `backend/.gitignore` | ✅ C-07 (owner still needs to commit them) |
| R-02 | P1 | Long synchronous uploads (minutes) → move to background jobs + polling (status endpoint) | upload/supporting controllers, ScanBatches, SoaDetail | ⏳ open — biggest UX risk; needs design (job table or in-memory queue + `GET /api/batches/:id` status) |
| R-03 | P1 | `backend/test-ocr.js` was broken (imported removed `extractSoa`) | `backend/test-ocr.js` | ✅ C-02 |
| R-04 | P2 | Dead code: `services/gemini.service.js`, `@google/*` deps | backend | ✅ C-03 |
| R-05 | P2 | `SoaDetail.tsx` ~770 lines with inline styles → split (LinesTable, ClaimLineTab, DocumentsTab, DocCard) + CSS classes | frontend | ⏳ open — do with screenshots before/after; no frontend tests yet |
| R-06 | P2 | `ocr.service.js` ~1000 lines → split prompts/schemas, gemini client, classify, statements, documents | backend | ⏳ open — safe now that `npm test` covers classify/grouping; keep exports identical |
| R-07 | P2 | No automated tests | backend | ✅ C-01 (frontend tests still none) |
| R-08 | P2 | `toDate` duplicated | backend | ✅ C-04 |
| R-09 | P3 | Mixed CRLF/LF line endings → `.gitattributes` / Prettier config | repo | ⏳ open — do it in its own commit (touches every file's line endings) |
| R-10 | P3 | `LineDocument` now holds unassigned/SOA-level docs → consider renaming to `Document` | schema | ⏳ open — needs migration + code rename |
| R-11 | P3 | Doc completeness not reflected in SOA status (`linesToCheck`) | reconcile.service | ✅ C-06 |
| R-12 | P3 | Leftover `UPLOADED` batches from interrupted uploads | server.js | ✅ C-05 |
| R-13 | P3 | Gemini concurrency/timeouts hard-coded → env config | ocr.service | ⏳ open — owner tunes these by hand for now |

---

## 11. Open issues & decisions (for owner + DeepSeek; escalate to Claude if stuck)

| ID | Issue | Notes |
|---|---|---|
| O-01 | Same SOA page in two patients' packets → duplicate rows on that SOA | Fix: skip rows already on the SOA (same registry no., or name + row total) |
| O-02 | No "re-read" for a document that failed to read | Add button → re-run `readDocument` for that page range |
| O-03 | Re-uploading the last scan of an SOA can change the SOA id | Old `/soa/:id` links break |
| O-04 | Adult patient signing own conforme may be treated as signatory | Owner deferred. Fix idea: drop signatories that also appear as patient/member on any page |
| O-05 | Documents can't span files in a supporting upload | Pages grouped per file only |
| O-06 | Same supporting file uploaded to a second SOA moves it from the first | By design of the duplicate/replace rule |
| O-07 | Old scans processed before Oct 21 have no claim type/breakdown | Re-upload to refresh |
| O-08 | No auth / roles | POC only |
| O-09 | ~~Confidential page images left in `%TEMP%\erica-ocr-*`~~ | ✅ C-02 / C-08 — deleted, and `test-ocr.js` now cleans up after itself |

---

## 12. Verification appendix (commands)

```bash
# Automated tests (offline: fake Gemini, synthetic pages, no DB writes) — must stay 25/25 or more
cd backend && npm test

# Backend loads, no syntax errors
cd backend && for f in src/*.js src/*/*.js test-ocr.js; do node --check "$f" || echo "FAIL $f"; done
node -e 'import("./src/app.js").then(()=>{console.log("ok");process.exit(0)})'

# Frontend type-check + lint
cd frontend && npx tsc -b && npx eslint src

# Migrations in sync
cd backend && npx prisma migrate status

# Nothing should still say SOA_LINE for new uploads
/c/xampp/mysql/bin/mysql.exe -u root ericaai_db -e "SELECT COUNT(*) FROM InvoiceLine WHERE lineType='SOA_LINE';"

# Uploads in progress (wait before editing backend)
/c/xampp/mysql/bin/mysql.exe -u root ericaai_db -e "SELECT id,status,createdAt FROM Batch WHERE status='UPLOADED';"
```

**Synthetic testing pattern (no real scans, no Gemini cost)** — already packaged in `backend/tests/helpers.mjs`: `makePages(n)` (blank page images), `pagesInRequest(init)`, `geminiReply(obj)`, `timeoutError()`. Replace `globalThis.fetch` with a fake per test (see `tests/classify.test.mjs`). Tests must not write to the database; if a DB test is ever needed, create `TEST-…` rows and delete them in `finally`.

**Rule for DeepSeek / anyone changing backend code:** run `npm test` before (baseline) and after the change; add a test for every bug fixed in §8-style "hard fixes".

---

*End of handoff. Questions / failed verifications → add to §11 with evidence and send back to Claude.*
