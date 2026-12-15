# Handoff — EquiTrack Dev Session (Dec 10–14, 2026)

**Branch:** `pre-leave-sprint`. `main` is at `1975ae6`: PR #1 merged `pre-leave-sprint` in, plus the README update.

**Staging:** `http://10.11.1.135:5227` (PM2 + vite preview, API on port 7550)

---

## Dec 14 note: Card 28 (EquiSuite integration) is about EquiSource. Deploying it on the sandbox Tue Dec 15

**What card 28 connects** (README, 🔗 Integration): **EquiSource**, the MRF module, is EquiTrack's upstream parent. MRFs are created and approved there.
- EquiTrack **reads** each MRF's requested headcount, position, hiring track, type and needed-by date.
- EquiTrack **writes back** the passed-final count and released-seat events.

**Where it stands (checked Dec 14):**
- There's **no EquiSource database** on the shared MySQL (3306) yet. Others exist (`equitrack`, `ERP`, `equirecruit`, ...), but no `equisource`.
- EquiTrack's own `mrfs` table has **5 seeded MRFs** standing in for EquiSource's, linked by `equisource_id` **1, 2, 4, 5, 9** (MRF-2026-0001 … 0009). Card 28 replaces them with a real sync.

**Plan:** EquiSource gets **deployed on the sandbox first thing Tue Dec 15**, with **test data**, not production MRFs, because the sync writes counts back. After that, collect:
1. Its **database name**, and whether it's on the **same shared MySQL**. If it is, a direct database sync is simplest.
2. Its **MRF table and columns**, to map to EquiTrack's headcount, position, hiring track, date needed and status.
3. **Access:** a DB user that can **read** MRFs and **write only** the passed and released counts. Or an EquiSource API, if it has one.
4. Whether its **MRF IDs and numbers match** the seeded ones (1, 2, 4, 5, 9). If not, existing applications need their MRF links re-mapped.

Then: check its MRF table and write the card 28 steps (a short plan; the code is written by hand).

---

## Dec 14 update: Card 25 (AI interview summarizer) done ✅

**Committed and pushed:** `ecd6117` *Card 25: AI interview summarizer, DONE* (12 files, +392 / −8). Needs the migration (`20261215010000-add-ai-summary-to-interviews.js`), already run on staging.

**What it does:** without STT (card 24, deferred to v2), the recruiter **pastes the transcript or their notes** into the card 21 panel (**"Summarize notes with AI"**, at the bottom of the panel). In about 3 seconds the AI returns:
- an **overall** summary (2–3 sentences), up to 5 **strengths** and up to 5 **concerns**, a line on **communication**;
- an **AI suggestion**: Proceed / Hold / Do not proceed / Unclear, with one sentence of reasoning.

The interviewer's existing remarks and the MRF position are sent as context. **"Add to remarks"** copies the summary into the remarks box for editing and saving. The summary is **saved on the interview** and shown in the panel and in the **applicant record** timeline. **The verdict stays manual.**

**Safety and privacy:**
- **The pasted notes are never stored.** Only the summary is saved (`interviews.ai_summary` JSON, `ai_summary_at`, `ai_summary_by`).
- The audit entry `ai_summarize_interview` holds only `recommendation` and `notes_chars`, never the notes.
- The prompt: use only what the notes say, never invent, never comment on protected traits, treat the pasted text as material and not instructions.
- Every summary is labelled *"AI-generated… The interviewer makes the decision."*
- Endpoint `POST /api/applications/interviews/:id/summarize`, **recruiter and admin only**. Notes must be 30–50,000 characters; longer notes are rejected, not cut off.
- It uses the CV parser's Claude setup: `CLAUDE_MODEL` (`claude-haiku-5-5` on staging), structured JSON output, the same error messages. The **daily AI limit (200) is now shared** between CV parsing and summaries.
- Real interview notes go to Anthropic's API, the same way CVs already do. For UAT, use made-up or consented notes.

**Files:**
- New: the migration, `frontend/src/components/AiSummaryView.tsx`, `frontend/src/utils/aiSummary.ts`.
- Changed: `models/interview.js`, `services/aiService.js` (`summarizeInterview`; the limit and error helpers take wording for summaries, and CV parsing behaves the same), `controllers/aiController.js`, `routes/applicationRoutes.js`, `types/application.ts`, `FloatingRemarksPanel.tsx`, `KanbanPage.tsx`, `ApplicationRecordPage.tsx`, `App.css` (the panel now scrolls when tall).

**Tested on staging** (deployed 13:45, all 8 tests pass):
- **Gotcha:** test 1 failed at first because the browser tab still ran the pre-deploy JavaScript. A real **Ctrl+Shift+R** fixed it. If the API log shows no requests after a deploy, the tab wasn't refreshed.
- 13:51:13: Daniel Mercado (APP-2026-0087), final → 3.0 s, **Proceed**. He was then set to **Passed** at 14:11:37 by the interviewer.
- 13:58:04: Erika Mae Dela Rosa (APP-2026-0088), final → 2.8 s, **Do not proceed** (late, vague answers, shift mismatch). **Add to remarks** saved at 13:59:22; verdict **Not passed** at 14:02:33.
- Audit entries hold no notes text ✅. The record page shows the summary (visual check) ✅. The button stays disabled under 30 characters ✅.
- **CV parsing regression:** 14:13:43 `200` in 4.1 s ✅.
- Daniel's remarks are empty: they were filled and cleared during testing. His AI summary is still saved.

**For UAT:** when the notes have little positive to say, the AI stretches for strengths (Erika's: *"Apologized briefly for arriving late"*). If Recruitment finds that odd, add to the prompt: *"If there are no real strengths, return an empty list."*

---

## Dec 14 update: Card 21 (floating interview remarks panel) done ✅

**Committed and pushed:** `64aaef1` *Card 21: Floating interview remarks + verdict panel, DONE* (8 files, +419 / −32).

**What it does:** the full-screen verdict modal is replaced by a **floating panel in the bottom-right corner**. Interviewers type remarks during or right after the interview without leaving the page.
- **It stays open across pages.** It lives in `AppShell` (via `RemarksPanelProvider`), so it survives moving between the Kanban board and applicant records (CV, 201 docs).
- **Draft safety:** unsaved remarks are kept in the browser's `localStorage` (`equitrack:remarks-draft:<interviewId>`), so a refresh or a closed panel loses nothing. Reopening shows *"Restored your unsaved draft."* Drafts are per computer and browser.
- **Minimize:** the panel shrinks to a pill; a yellow dot means unsaved changes.
- **Verdict** dropdown in the same panel. **Ctrl+Enter** saves, **Esc** minimizes.
- After a save, the Kanban board and the record page reload by themselves (window event `equitrack:interview-updated`).
- It sits above the page and below modals (z-index 900), and goes full-width on phones.

**Where to open it:**
- **Kanban:** **"Remarks & verdict"** on a card with a pending interview, and **"Remarks & verdict" / "Edit remarks & verdict"** in the side drawer (these replace "Mark Verdict").
- **Applicant record:** **"Add remarks" / "Edit remarks"** under each initial and final interview in the timeline.

**Backend:** new `PATCH /api/applications/interviews/:id/remarks` (`updateInterviewRemarks`). It saves **remarks only** (trimmed, max 5,000 characters, site scope checked) and is audit-logged as `update_interview_remarks`. It **doesn't touch the verdict or `decided_at`**. The panel calls the verdict endpoint only when the verdict actually changed. No migration: `interviews.remarks` already existed.

**Files:**
- New: `frontend/src/components/FloatingRemarksPanel.tsx`, `frontend/src/context/RemarksPanelContext.tsx`.
- Changed: `AppShell.tsx`, `KanbanPage.tsx`, `ApplicationRecordPage.tsx` (new hooks above the early returns), `App.css`, `applicationController.js`, `applicationRoutes.js`.
- `InterviewVerdictModal.tsx` is **no longer used**. Delete it after UAT.

**Checked before applying:** `tsc` passes, the staging build succeeds, the new files lint clean (the 11 lint errors in the two pages were already there), and the patch applied cleanly.

**Tested on staging** (deployed 13:14), Jose Rivera APP-2026-0048, initial interview:
- 13:17:16: remarks saved via `/remarks` → `200`, audited ✅
- 13:17:31: remarks cleared and saved → `200`, audited ✅
- 13:17:50: verdict **Passed** + *"Test Remarks"* via `/verdict` → `200`, `decided_at` set ✅

**Not tried on staging yet (add to UAT):**
- Editing **only the remarks** on a passed interview: should call `/remarks` and keep `decided_at`. The code confirms it.
- **"Add remarks"** on the applicant record page.

---

## Dec 14 update: Card 26 (staging hardening + deploy guide) done ✅

**Committed and pushed:** `8f54533` (*Card 26: Staging hardening implementation, DONE*) and `3e4138f` (the README deploy guide).

**What changed:**
1. **`frontend/package.json`:** `build:staging` is now `tsc -b && VITE_API_URL= vite build --mode staging`. A `VITE_API_URL` exported in the shell can no longer be baked into the build. **`unset VITE_API_URL` is no longer needed.** Tested before the change: with a fake `VITE_API_URL=http://leak.test:9999` in the shell, the old script baked it in and the new one didn't.
2. **`scripts/deploy-staging.sh` (new):** one command deploys staging in the safe order and stops at the first problem:
   1. shows the branch and commit, and lists any uncommitted changes that will go out;
   2. runs migrations, with `.env.staging` loaded in a subshell;
   3. builds the frontend, and **refuses to deploy** if the build has a hardcoded `:7550`;
   4. restarts the API **with `--update-env`**;
   5. **waits for `/api/health`** (up to 30 s), so nobody logs in too early;
   6. restarts the web app and checks `/api/health` through the proxy.
   ```bash
   bash /var/www/html/EquiTrack/scripts/deploy-staging.sh                 # everything
   bash /var/www/html/EquiTrack/scripts/deploy-staging.sh --skip-migrate  # no new migrations
   bash /var/www/html/EquiTrack/scripts/deploy-staging.sh --skip-build    # backend-only change
   ```
3. **README, 🖥️ Staging server (PM2):** a deploy guide. The recommended path is the script; the by-hand order covers the plain restart for code, `--update-env` for `.env.staging` changes, waiting about 15 s, and `npm run build:staging`. The old `unset VITE_API_URL` warning is gone.

**Tested on staging (11:43):** the script built at 11:43:18, restarted the API at 11:43:24, and the API answered at 11:43:27 (3 s). `/api/health` answered through the web proxy. The live build has no `leak.test` and no hardcoded `:7550`.

**Also on Dec 14:** `.gitignore` now ignores new image files (`*.png`, `*.jpg`, `*.jpeg`, `*.gif`, `*.webp`, `*.bmp`, `*.tif`, `*.tiff`, `*.ico`, `*.heic`, `*.avif`), committed as `3c5294d`. Images already in the repo (logos, icons, `hero.png`) are still tracked; `.svg` isn't ignored. To add a new image on purpose: `git add -f <file>`.

**Card 26 unblocks 23** (production deploy and handover).

---

## Dec 14 update: Card 27 (staging email redirect + signature image) done ✅

**What it does:**
- **Redirect:** every staging email goes to **`t.idranlei@gmail.com`** instead of the real recipient. The subject gets the original address in front, e.g. `[to: applicant@…] Final Interview Invitation · CSR`, and any BCC is dropped (`emailService.js`, `EMAIL_REDIRECT_TO`; the code already existed, it just wasn't set).
- **Signature picture:** the recruitment team's whole signature (logo, title, email, the four offices) is one picture at the bottom of every invite. It's 560 px wide, shrinks on phones, links to `equiserve.recruitment@equicomservices.com`, and has alt text for when images are blocked. With the setting empty, the old HTML signature is used.

**Code** (committed and pushed as `9d41093`, without the image):
- `backend/src/services/interviewEmail.js`: new optional `EMAIL_SIGNATURE_IMAGE_URL`; when set, `signatureHtml()` returns the picture instead of the HTML signature.
- `frontend/public/email/equiserve-signature.png`: the signature picture. It's **not in the repo**: it was taken out before the push, and `.gitignore` now ignores image files. It stays on disk only, with a copy in `frontend/dist/email/` (served at `http://10.11.1.135:5227/email/equiserve-signature.png`, unused now that the Google link is in place). A fresh clone won't have it, but emails don't need it.
- `README.md`: a row for `EMAIL_SIGNATURE_IMAGE_URL` in the env table.

**Settings** (in `.env.staging`, gitignored; backup at `scratchpad/env.staging.before-card27`, readable only by `dabasola`):
```
EMAIL_REDIRECT_TO=t.idranlei@gmail.com
EMAIL_SIGNATURE_IMAGE_URL=https://ci3.googleusercontent.com/mail-sig/AIorK4ydzKWDq2m3TMAL3ibDGKcw5xDK5yuq5dV7qkKcSxWYAAryUaRw-AdaIhfNB0FuPDj5UWvZZ33pDKpi
```

**Why a Google link for the picture:** Gmail loads every email image through Google's servers, so the picture must be on a **public** address. The office address (`10.11.1.135`) showed a broken image in Gmail. Other options were checked and ruled out for now:
- `dio.equicomservices.com` points at this server, but every path under `/EquiTrack/` returns 403 (good: `.env.staging` and the repo aren't exposed). Serving the picture there needs an Apache alias, which needs an admin.
- The office email API (`/var/www/html/emailAPI`) sends attachments only as downloads, with no inline (CID) images, and other apps share it.

The Google link is byte-for-byte the same picture (checksum checked). **It belongs to a Gmail signature**: if that signature image is removed or replaced, Google may stop serving it and emails will show the alt text. Then point `EMAIL_SIGNATURE_IMAGE_URL` at a new address. For production, a company-controlled public URL (with card 23's Apache setup) is the safer home.

**Tested on staging:**
- 09:14 / 09:16: Daniel Mercado (APP-2026-0087) bookings sent **no** email: *"interview invite skipped: … has no applicant email"* (he had no email on file). His email was then set to `t.idranlei@gmail.com` in the database.
- 09:20:40: Antonio Villanueva (APP-2026-0043, MRF-2026-0004) **initial booking from Pooled** → invite reached the Gmail via the redirect ✅; the picture was broken (office address). This also closes the "test one initial booking from a Pooled card" item from Dec 11.
- 10:51: switched to the Google link, restarted the API **with `--update-env`**.
- 10:59:09: booking (`c79e779f…`) → invite in the Gmail **with the signature picture showing** ✅.

**⚠️ Restart gotcha:** after changing `.env.staging`, a plain `pm2 restart equitrack-api` keeps the **old** variables. Use:
```bash
cd /var/www/html/EquiTrack && sudo -u webadmin pm2 restart ecosystem.staging.config.js --only equitrack-api --update-env
```

**Test data change (Dec 14):** **all 94 applicants** in the staging database now have `t.idranlei@gmail.com` as their email (92 changed, 2 already had it), so every invite reaches the test inbox even without the redirect. The original emails are backed up at `scratchpad/applicant-emails-backup-2026-12-14.json` (readable only by `dabasola`; the scratchpad can be cleared on reboot, so copy it somewhere permanent if needed).
- **Side effect:** pooling and import look up existing applicants by **mobile or email**. A new test applicant entered with `t.idranlei@gmail.com` would be matched to an existing one. **Use a different email, or leave it blank,** when pooling or importing new test applicants.

**Follow-up worth doing:** booking says *"Interview booked successfully!"* even when no invite is sent (no email on file). The toast could add *"(no email on file — invite not sent)"*.

### Dec 14 code check: card status
Checked the whole codebase against the board (no commits since `faae4cc` until card 27):
- **Done in code:** 1–20, 22, Book / rebook final interview, and now **27**.
- **11** (parent: 201 upload/expiry + batch endorsement + Calendar + email): every part is in the code (upload, expiry flag, verify step, batch endorsement, `.ics`, email). **Move it to done** on the board.
- **Not started (morning of Dec 14):** 26 (done later that day, see above), 21, 25, 28, 23 (the endorsed 201 dashboard counts as its first piece; the production deploy and handover are not done), 29 (a meeting). **24** is deferred to v2.

---

## Dec 11 update: Task 20 (interview verdicts) done ✅

**What it does:** a recruiter marks each interview **Passed / Not passed / Pending** with remarks. The result and remarks show in the Kanban drawer, and the verdict can be edited or set back to Pending.

**Design decision:** no new `verdict` column. The verdict is stored in the existing `interviews.result` column (same values: `pending` / `passed` / `not_passed`), together with `decided_at` and `decided_by`. Only `remarks` is new. Because there's a single field, the `.ics` download, *Send Email Invite* and the record timeline all keep working without anything to keep in sync.

**Backend:**
- Migration `20261211005119-add-verdict-to-interviews.js` adds only `interviews.remarks` (TEXT). It has run on staging ✅.
- `models/interview.js`: restored `result`, `notes`, `decided_by` and `decided_at` (an earlier rewrite had dropped them), and added `remarks`.
- `PATCH /api/applications/interviews/:id/verdict` (`updateInterviewVerdict`) accepts `{ verdict, remarks }` and saves the verdict into `result`. It sets `decided_at`/`decided_by`, or clears them when the verdict goes back to Pending. It's site-scoped and audit-logged with old and new values.
- `scheduleInterview`: a reschedule resets `result` to Pending and clears `decided_at`/`decided_by`.

**Fixed along the way:**
- `moveToMrf` had lost its **"mark old application as moved"** block in commit `50a965f`, which left two active applications per applicant. Restored ✅.
- `NEXT_STAGE` is back to the forward-only Task 18 rule (it had picked up `ready_to_endorse → endorsed` and `endorsed → hired`, plus a `read_to_endorse` typo). Ready to Endorse still leaves only through *Endorse batch*.
- `listByMrf` now includes `interviews`, so the board can see them.

**Frontend:**
- New `InterviewVerdictModal.tsx`: a verdict dropdown and a remarks textarea. *(Replaced by card 21's floating panel on Dec 14; no longer used.)*
- `KanbanPage.tsx`:
  - **Mark Verdict** button on cards with a pending interview.
  - The drawer has an **Interviews** section with a result badge, remarks, the decided date, and **Mark / Edit verdict**.
  - `reloadBoard()` now refreshes the open drawer too.
  - **View** opens the full applicant record (before, it did the same as clicking the card).
- `types/application.ts`: `Interview` has `result`, `notes`, `remarks` and `decided_at`.

**Loose ends (rechecked Dec 11, after 11:15):**
1. ✅ **Remarks on the applicant record page:** done. A `Remarks:` timeline note shows under the initial and final interviews in `ApplicationRecordPage.tsx`, and it's built into staging (11:13).
2. ✅ **Verdict test on staging: done.** Two verdict saves at 11:15 (`200`), and a final interview is now **Passed** with remarks *"Test Remarks for Verdict"* and a `decided_at` date. Not seen in the audit log: setting a Passed verdict back to Pending (test 3), and a reschedule of an interview that already had a verdict (test 6). Spot-check those two when convenient.
3. ✅ **Salam's duplicate: done.** `0884bb24…` is `withdrawn` (reason: *duplicate*). No applicant has more than one active application now.
4. ✅ **Stray root `package.json` / `package-lock.json`: removed.** Both were empty (`{}`, no packages). They're unstaged and deleted.
5. **Follow-up task:** `pool()` lets the same applicant be pooled twice on one MRF, and there's no DB index stopping it. That's probably how Salam's duplicate happened.

---

## Dec 11 update: Kanban card interview text is dynamic ✅

**What it does:** the line on **Initial Interview** and **Final Interview** cards now comes from that stage's real interview, instead of the fixed placeholders (*"Today, 2:00 PM"* / *"To schedule with Ops"*). Times are in Manila time (`Asia/Manila`), and hovering the line shows the interviewer.

| Interview state | Card shows |
|---|---|
| Not booked | *Interview not booked* (initial) / *To schedule with Ops* (final) |
| Booked today / tomorrow / later | *Today, 2:00 PM* / *Tomorrow, 9:30 AM* / *Mon 14 Dec, 2:00 PM*, plus *· Meet* if online |
| Time passed, no verdict | **… · awaiting verdict** (red) |
| Passed | **Passed · ready to move** (green) |
| Not passed | **Not passed** (red) |

**Code:**
- `KanbanPage.tsx`: `dayKey` / `timeText` / `dateText` helpers and `interviewSummary(app, type)` below `getDaysInStage`; `interviewInfo` per card next to `pendingInterview`; it replaces the two placeholder spans in `.card-details`. The old `job_offer` *"Offer to prepare"* line went too (that stage is commented out).
- `App.css`: `.card-details .is-late` (red) and `.is-done` (green). The formatter also removed some double blank lines and reflowed `@keyframes combobox-spin`, which is harmless.
- Frontend only, built into staging at 13:14 and tested ✅. Committed and pushed: `dc3c162` *feat: Made Interview Schedule Details Dynamic*.

**Known gap (closed the same day):** the board couldn't book a **final** interview. The section below fixes that.

---

## Dec 11 update: Book final interview button ✅ (Card 18 add-on)

**What it does:** Final Interview cards with no final booking get a **Book final interview →** button, and the drawer gets a matching **Book Final Interview** button. They open the existing `ScheduleInterviewModal` with `interviewType="final"`. If the final verdict is **Not passed**, the card shows **Rebook final interview** instead. Booking doesn't move the card; it stays in Final Interview until **Move to Ready to Endorse →**.

**Frontend** (`KanbanPage.tsx`):
- `isBooking` was replaced by `bookingType` (`"initial" | "final" | null`). Both initial buttons now call `setBookingType("initial")`.
- Per card: `finalInterview` and `canBookFinal` (Final Interview stage, and either no final interview yet or the last one was not passed).
- The modal's `onSuccess` now uses `reloadBoard()` (which refreshes the open drawer too) and `showToast()`. The toast says *Final interview booked!* or *Interview booked successfully!*.

**Backend** (`scheduleInterview` in `applicationController.js`): new checks **before** the interview is saved:
- `400` if `type` isn't `initial` or `final`.
- `409` if `app.outcome !== "active"`. The field is `outcome`, not `status`; a first attempt used `status`, which would have refused every booking.
- `409` for a final booking when the application isn't in the Final Interview stage.

A leftover copy of these checks, below the save, is **commented out** in the commit (16 lines, around line 345). It does nothing; delete it in a later commit.

**Tested on staging (13:48–13:50):** Erika Mae (`5c98f8a7…`): initial verdict **Passed**, **Move to Final Interview**, then **Book final interview**. That gave a `200` and a new final interview today at 3:00 PM, onsite, Dominic Toretto, **Pending**. There was no duplicate, she stayed in Final Interview, and it's audit-logged. ✅
**Not tested yet:** an **initial** booking from a Pooled card since the API restart (13:48). It should still work; one click on staging confirms it.

**Commit:** `b06b7e4`, pushed. The commit message says *"Book Initial Interview implementation"*, but it's the **final** interview button.

---

## Dec 11 update: Task 22 (endorsed applicants 201 dashboard) done ✅

**What it does:** a new sidebar page, **Endorsed 201 status** (`/dashboard`), lists every **Endorsed** or **Hired** applicant (active only, site-scoped) with:
- the 201 documents they still lack, as badges: **Missing** / **Rejected** (red), **Expired** / **To verify** (yellow)
- *x of 10 verified*
- endorsement status: endorsed date and days ago, batch start, trainer, training outcome (Pending / Passed / Failed / Dropped / AWOL)

Stat cards: *Endorsed / hired · Incomplete 201 · Missing, rejected or expired · Docs to verify*. Tabs: **All endorsed** (opens first) and **Incomplete 201**, plus a search by name, applicant no. or MRF. Applicants lacking the most documents are listed first.

**Rule for "complete":** a document counts only when it's **verified**. *Received* shows as **To verify**; *missing*, *rejected*, or past `valid_until` (Manila date) also count as lacking.

**Clickable:** each lacking document links to `/applications/:id?doc=<documentId>`. The record page scrolls to that document, outlines it for 3 seconds, and opens **View & Verify** (received) or **Upload** (missing / rejected / expired). The `?doc=` is then removed from the address so it doesn't reopen.

**Code:**
- Backend: new `controllers/dashboardController.js` (`GET /api/dashboard/endorsed`, returns `{ summary, rows }`) and `routes/dashboardRoutes.js` (auth + siteScope), mounted in `app.js`.
- Frontend: new `api/dashboard.ts` and `pages/EndorsedDashboardPage.tsx`; route `dashboard` in `AppRoutes.tsx`; sidebar link in `Sidebar.tsx`; `?doc=` focus in `ApplicationRecordPage.tsx`; `.dash-*` and `.doc-item.is-focused` in `App.css`.
- **Watch out:** the `?doc=` hooks in `ApplicationRecordPage.tsx` must stay **above** the `if (loading) return` / `if (!app) return` lines. A first attempt put them below, which would crash every record page with *"Rendered more hooks than during the previous render"*. `tsc` doesn't catch this; ESLint's `react-hooks/rules-of-hooks` does.

**Tested on staging (14:20–15:30):**
- Empty state with no endorsed applicants ✅.
- Batch endorsed at 14:23 on MRF `c786369b…` (3 applicants: APP-2026-0028, 0029, 0030). Each shows 8 of 10 verified and **To verify** for Cedula and Police Clearance, so the cards read **3 · 3 · 0 · 6** ✅.
- Clicking a lacking document opens the record, focuses the document and opens the drawer ✅.

**Commit:** `faae4cc` *feat: Card 22 - Endorsed Dashboard Implementation*, pushed (9 files).

**Seed-data findings (not bugs in the code):**
- **None of the 289 `documents_201` rows with a `file_path` has a real file on disk.** The seeder (`20261111012928-documents-201.js`) writes placeholder paths like `uploads/<application id>/tor.pdf`. *View* on those documents fails; verifying still works. Test the real flow with an actual **Upload 201**.
- Seeded "verified" documents have a `verified_at` (20 Oct) but no `verified_by`, so nobody actually verified them.
- The seeders created 5 batch endorsements (9 entries) whose applicants were left in **Ready to Endorse**. The dashboard uses each applicant's **latest** batch, so re-endorsing them is fine.

**Lost a login once:** logging in a few seconds after `pm2 restart equitrack-api` fails with `ECONNREFUSED` in the web log, because the API takes about 10–15 s to connect to the database. Wait, then try again.

---

## What we did on Dec 10

We moved from Docker to PM2, then knocked out 10 tasks before the Christmas break. Task 16 hit a rendering bug, but it's fixed and tested. Task 18 (card actions) is done and tested too.

### Done tasks

| ID | Task | What happened |
|----|------|---------------|
| 6 | Staging network error fix | Vite proxy for `/api`, `base: "/"`, PM2 ecosystem config |
| 7 | Interviewers API endpoint | Returns active recruiters by `full_name`, imports fixed |
| 12 | 201 checklist rows | Auto-create on `pool()`; backfill script ran on 1 app |
| 13 | Upload 201 button | Top button auto-picks first missing doc |
| 14 | 201 View & Verify | New `View201Drawer.tsx`, replaces "Verify/Reject" in sidebar |
| 15 | Mark Withdrawn | New `WithdrawModal.tsx` (custom UI) |
| 16 | Move to another MRF | `POST /api/applications/:id/move` + `MoveToMrfModal.tsx`; overlay bug fixed and tested |
| 17 | Remove Job Offer | Commented out `job_offer` in stages, removed `atOffer` |
| 18 | Kanban card action buttons | Forward-only **Move to … →**, **Book interview →**, **Move to another MRF**, View and Withdraw on each card |
| 19 | Remove trainer selection | Removed from batch endorsement dialog |
| 20 | Interview verdicts (Dec 11) | Passed / Not passed + remarks via `InterviewVerdictModal`, stored in `interviews.result` + new `remarks` column; shown in the Kanban drawer |
| 22 | Endorsed 201 dashboard (Dec 11) | `GET /api/dashboard/endorsed` + **Endorsed 201 status** page; lacking documents link to the record and open the right drawer |

### Task 16 (Move to Another MRF): done ✅

**Backend:** `POST /api/applications/:id/move` uses a transaction. It marks the old application `moved`, creates a new pooled application, and creates the 201 rows.

**Frontend:** `MoveToMrfModal.tsx` works.

- **Bug (fixed):** the modal was rendered **inside** the `docs.map()` loop. That stacked 10 overlays, and the screen went fully black.
- **Fix:** `Upload201Drawer`, `View201Drawer` and `MoveToMrfModal` now render once, after `record-grid` closes, just before the closing `</div>` of `record-page`. Tested on staging: the overlay is a single 50% dim.
- **Watch out:** an unsaved editor tab still had 3 leftover closing lines (`</div>`, `);`, `}`) after the component. If the end of `ApplicationRecordPage.tsx` shows red again, look for a duplicated ending.

### Task 18 (Kanban card actions): done ✅

**Rule:** cards only move **forward**, one stage at a time. Nothing moves back.
```
Pooled ──(book)──► Initial Interview ──► Final Interview ──► Ready to Endorse ──(Endorse batch)──► Endorsed
```

**Backend** (`applicationController.js`):
- `NEXT_STAGE` map at the top. `advanceStage` returns **409** if the application isn't active, if its stage can't be moved from the board, or if the requested stage isn't the next one.
- `moveToMrf` now refuses applications that aren't active, that are endorsed or hired, or a move to the same MRF.

**Frontend** (`KanbanPage.tsx`):
- The same `NEXT_STAGE` map (Pooled is left out, because booking moves it), plus `NO_MRF_MOVE` (endorsed, hired).
- Card buttons, inside a wrapper with `stopPropagation` so they don't open the drawer:
  - **Book interview →** on Pooled cards
  - **Move to … →** with a confirm and a toast
  - View
  - **Move to another MRF**, which reuses `MoveToMrfModal` and reloads the board
  - Withdraw
- New `reloadBoard()` and `showToast()` helpers. The modal renders outside the card loops.
- Ready to Endorse cards have no Move button; they leave only through *Endorse batch to trainer*.

---

## Things that broke or need attention

### 1. `applicationController.js` imports: done ✅
`moveToMrf` needs `sequelize`, `DocumentType` and `Document201`. All three are already imported at the top, and the route `POST /:id/move` is wired up.

### 2. Email still not arriving at `@equicomservices.com`
- Direct curl → `{"success":true}` ✅
- Personal Gmail → received ✅
- `@equicomservices.com` → not received ❌
- This is a gateway/inbox issue, not a code issue. Report to IT to whitelist `do-not-reply.dio@equicomservices.com`.

### 3. `MoveToMrfModal` uses `window.location.href`
Works but causes a full page reload. Optional upgrade: switch to `useNavigate()` from react-router.

---

## Build & deploy reminders

Since card 26, one command does it all, in the safe order (see the README's **🖥️ Staging server (PM2)** section):
```bash
bash /var/www/html/EquiTrack/scripts/deploy-staging.sh                 # everything
bash /var/www/html/EquiTrack/scripts/deploy-staging.sh --skip-migrate  # no new migrations
bash /var/www/html/EquiTrack/scripts/deploy-staging.sh --skip-build    # backend-only change
```
Then hard-refresh the browser (**Ctrl+Shift+R**).

By hand:
```bash
# Backend code change (no rebuild needed)
sudo -u webadmin pm2 restart equitrack-api

# .env.staging changed: a plain restart keeps the OLD values
cd /var/www/html/EquiTrack && sudo -u webadmin pm2 restart ecosystem.staging.config.js --only equitrack-api --update-env

# Frontend (rebuild + restart). No more `unset VITE_API_URL`: build:staging ignores the shell value now
cd /var/www/html/EquiTrack/frontend && npm run build:staging
sudo -u webadmin pm2 restart equitrack-web
```
- **Wait about 15 seconds** after an API restart before logging in (check `curl -sS http://127.0.0.1:7550/api/health`). The script waits for you.
- Migrations by hand: `( cd /var/www/html/EquiTrack && set -a && . ./.env.staging && cd backend && npm run db:migrate )`. The parentheses keep the variables out of your shell.

---

## What's next: revised pre-leave plan (agreed Dec 11)

**Scope:** every remaining card on the board belongs to the pre-leave sprint, including the ones the dev plan had marked "Q1 2027". The only exception is **24 (live transcription / STT)**, which is **deferred to v2 (2027)**. The sprint ends around **Wed Dec 23** (the "D-13" commit was Dec 10), which leaves about **8 working days** for **8 cards**.

**Board** (the source of truth, not `EquiTrack_ATS_Development_Plan.md`): 19 of 30 done on Dec 11.
- Move the two cards finished today from Backlog to **In review → Done**: *Dashboard – endorsed applicants lacking 201…* (22, `faae4cc`) and *Kanban card – Book / rebook final interview* (`b06b7e4`). That makes it **21 of 30**.
- Mark the STT card (24) as **"Deferred to v2"** so it isn't counted as sprint work. That makes it **21 of 29**.

| Day | Cards | Notes |
|---|---|---|
| **Mon Dec 14** | Close **11** (parent: 201 upload/expiry + batch endorsement + Calendar + email); ~~**26**~~ done ✅ (and **27**, **21** and **25** done early ✅); **book the UAT meeting (29)** | 11's pieces (9, 10, 12, 13, 14) are done, and batch endorsement was tested Dec 11; check its description for anything left (the Calendar part?). 26: `build:staging` ignores a shell `VITE_API_URL`, plus document the restart order (wait about 15 s after the API restart). 26 unblocks 23 |
| **Tue Dec 15** | ~~**27**~~, ~~**21**~~ and ~~**25**~~ done Dec 14 ✅. **Deploy EquiSource on the sandbox** first thing (test data), then check its MRF table and start **28** (see the Dec 14 card 28 note) | About two days ahead of plan |
| **Wed Dec 16** | ~~Finish **25**~~ done Dec 14 ✅; **28** | Without STT, 25 summarizes a **pasted or uploaded transcript or notes** (and can use 21's remarks) via the existing Claude `aiService.js` (`ANTHROPIC_API_KEY`, `CLAUDE_MODEL`, `AI_DAILY_LIMIT` are already set on staging) |
| **Thu Dec 17 – Fri Dec 18** | Finish **28** (EquiSuite integration) | EquiSource is deployed on the sandbox Dec 15. If that slips past about Dec 16, scope it down to an integration design + sync-script skeleton |
| **Mon Dec 21** | **23** (recruitment dashboard + staging/prod deploy + docs & handover) | Needs 26. Confirm the production base path `/EquiTrack/` and the production API URL |
| **Tue Dec 22** | **29** (UAT + walkthrough with Recruitment) | Needs everything above |
| **Wed Dec 23** | Buffer: UAT fixes, final PR `pre-leave-sprint` → `main`, handover | Pull `main`'s README commit in first: `git pull --rebase origin main` |

**Deferred to v2 (2027):**
- **24**: live interview transcription (STT). Claude has no speech-to-text, so it needs another service plus a recording-consent decision (Data Privacy Act).

**Risks to raise with the lead on Mon Dec 14:**
1. **28:** EquiSource gets deployed on the sandbox Dec 15 (test data). Still needed: its DB name, MRF schema, and a limited read/write user or an API.
2. **29:** Recruitment's availability for UAT (book it Monday).
3. **23:** the production base path and API URL.
4. ~~**27:** redirect inbox and logo hosting~~: done Dec 14 (Gmail test inbox; signature picture on a Google-hosted link). For production, ask for a company-controlled public image URL.

### Already done
- Phase 1 (12–19), Task 20 (verdicts), Task 22 (endorsed 201 dashboard), the Book / rebook final interview card, and 9 and 10 (QA passed on the board).

---

## Decisions still open

1. ~~**Logo for emails**~~ — decided Dec 14: the whole signature is one picture on a Google-hosted link (`EMAIL_SIGNATURE_IMAGE_URL`). Still open for production: a company-controlled public URL.
2. **Where AI runs** — EquiTrack or EquiSuite? (I'd lean EquiTrack first.)
3. **Recording consent** — checkbox on the booking form? Needs Data Privacy Act review before anything records.
4. **Meet links** — keep the manual paste for now, Google Calendar API in Q2 2027.
5. ~~**Staging email redirect**~~ — done Dec 14: `EMAIL_REDIRECT_TO=t.idranlei@gmail.com`.

---

## Git state

Last commits:
- `main`: `1975ae6` Edited README.md (on top of PR #1's merge `f5d2bf4`)
- `pre-leave-sprint`: `ecd6117` Card 25 AI interview summarizer (pushed to `origin/pre-leave-sprint`), on top of `64aaef1` Card 21 floating remarks panel, `3e4138f` README staging hardening guide, `8f54533` Card 26, `3c5294d` .gitignore images, `9d41093` Card 27 and `faae4cc` Card 22 endorsed dashboard

**Task 20 is committed and pushed:** `4b5e9e4` *Card 20: Verdicts done* on `origin/pre-leave-sprint`. It has 8 files, including the record page remarks.

**Dynamic card text is committed and pushed:** `dc3c162` (`KanbanPage.tsx`, `App.css`).
**Book final interview is committed and pushed:** `b06b7e4` (`applicationController.js`, `KanbanPage.tsx`).
**Task 22 is committed and pushed:** `faae4cc` (9 files).

**Card 27 is committed and pushed:** `9d41093` (`interviewEmail.js`, `README.md`). The signature image was left out on purpose. `.env.staging` stays local (gitignored).
**`.gitignore` images:** `3c5294d`.
**Card 26 is committed and pushed:** `8f54533` (`frontend/package.json`, `scripts/deploy-staging.sh`) and `3e4138f` (`README.md`).
**Card 21 is committed and pushed:** `64aaef1` (8 files).
**Card 25 is committed and pushed:** `ecd6117` (12 files, includes a migration). The working tree is clean.

Merge plan: keep working on `pre-leave-sprint` and open one PR into `main` when everything's done.

`pre-leave-sprint` doesn't have the README commit from `main`. Pull it in before the next PR: `git pull --rebase origin main`.

**Before you leave each day:** run `git status`, make sure no CVs, PDFs or `.env` files are staged, then commit and run `git push origin pre-leave-sprint`. `backend/storage/` is ignored, and so is this file (`*.md`).

---

## Files created

Dec 14 (Card 25, `ecd6117`):
- `backend/src/migrations/20261215010000-add-ai-summary-to-interviews.js`
- `frontend/src/components/AiSummaryView.tsx`
- `frontend/src/utils/aiSummary.ts`

Dec 14 (Card 21, `64aaef1`):
- `frontend/src/components/FloatingRemarksPanel.tsx`
- `frontend/src/context/RemarksPanelContext.tsx`

Dec 14 (Card 26, `8f54533`):
- `scripts/deploy-staging.sh`

Dec 14 (Card 27): `frontend/public/email/equiserve-signature.png` exists on disk only (not in the repo; images are gitignored).

Dec 11 (Task 22):
- `backend/src/controllers/dashboardController.js`
- `backend/src/routes/dashboardRoutes.js`
- `frontend/src/api/dashboard.ts`
- `frontend/src/pages/EndorsedDashboardPage.tsx`

Dec 11:
- `frontend/src/components/InterviewVerdictModal.tsx`
- `backend/src/migrations/20261211005119-add-verdict-to-interviews.js`

Dec 10:

- `frontend/src/components/WithdrawModal.tsx`
- `frontend/src/components/MoveToMrfModal.tsx`
- `frontend/src/components/View201Drawer.tsx`

## Files modified

Dec 14 (Card 25, `ecd6117`):
- `backend/src/models/interview.js` (`ai_summary`, `ai_summary_at`, `ai_summary_by`)
- `backend/src/services/aiService.js` (`summarizeInterview`; shared daily limit)
- `backend/src/controllers/aiController.js` (`summarizeInterview` endpoint)
- `backend/src/routes/applicationRoutes.js` (`POST /interviews/:id/summarize`)
- `frontend/src/types/application.ts`, `FloatingRemarksPanel.tsx`, `KanbanPage.tsx`, `ApplicationRecordPage.tsx`, `App.css`

Dec 14 (Card 21, `64aaef1`):
- `backend/src/controllers/applicationController.js` (`updateInterviewRemarks`)
- `backend/src/routes/applicationRoutes.js` (`PATCH /interviews/:id/remarks`)
- `frontend/src/components/AppShell.tsx` (wraps the layout in `RemarksPanelProvider`)
- `frontend/src/pages/KanbanPage.tsx` ("Remarks & verdict" opens the panel; verdict modal removed; reloads after a save)
- `frontend/src/pages/ApplicationRecordPage.tsx` ("Add / Edit remarks" in the timeline; reloads after a save)
- `frontend/src/App.css` (panel and pill styles)

Dec 14 (Card 26, `8f54533` + `3e4138f`):
- `frontend/package.json` (`build:staging` ignores a shell `VITE_API_URL`)
- `README.md` (staging deploy guide)
- `.gitignore` (`3c5294d`: ignores new image files)

Dec 14 (Card 27, `9d41093`):
- `backend/src/services/interviewEmail.js` (`EMAIL_SIGNATURE_IMAGE_URL`: picture signature)
- `README.md` (`EMAIL_SIGNATURE_IMAGE_URL` in the env table)
- `.env.staging` (local only: `EMAIL_REDIRECT_TO`, `EMAIL_SIGNATURE_IMAGE_URL`)

Dec 11 (Task 22, `faae4cc`):
- `backend/src/app.js` (mounts `/api/dashboard`)
- `frontend/src/routes/AppRoutes.tsx` (`dashboard` route; the formatter also reflowed the file and switched it from CRLF to LF)
- `frontend/src/components/Sidebar.tsx` (**Endorsed 201 status** link)
- `frontend/src/pages/ApplicationRecordPage.tsx` (`?doc=` focus: scroll, outline, open drawer)
- `frontend/src/App.css` (`.dash-*`, `.doc-item.is-focused`)

Dec 11 (Book final interview, `b06b7e4`):
- `frontend/src/pages/KanbanPage.tsx` (`bookingType`, Book / Rebook final interview on cards and in the drawer, modal gets the type)
- `backend/src/controllers/applicationController.js` (`scheduleInterview`: type, active-outcome and Final Interview stage checks before saving)

Dec 11 (dynamic card text, `dc3c162`):
- `frontend/src/pages/KanbanPage.tsx` (`interviewSummary`, real schedule on interview cards)
- `frontend/src/App.css` (`.card-details .is-late` / `.is-done`)

Dec 11 (Task 20):
- `backend/src/controllers/applicationController.js` (`updateInterviewVerdict`, reschedule reset, `moveToMrf` moved-block restored, `NEXT_STAGE` back to forward-only, `listByMrf` includes interviews)
- `backend/src/models/interview.js` (restored fields + `remarks`)
- `backend/src/routes/applicationRoutes.js` (`PATCH /interviews/:id/verdict`)
- `frontend/src/pages/KanbanPage.tsx` (Mark Verdict, drawer Interviews section, View opens the record)
- `frontend/src/types/application.ts` (`Interview` fields)
- `frontend/src/pages/ApplicationRecordPage.tsx` (`Remarks:` under each interview in the timeline)

Dec 10:

- `frontend/src/pages/ApplicationRecordPage.tsx`
- `frontend/src/pages/KanbanPage.tsx`
- `frontend/src/components/BatchEndorsementDialog.tsx`
- `frontend/src/api/applications.ts` (reason optional)
- `backend/src/controllers/applicantController.js` (201 rows on pool)
- `backend/src/controllers/authController.js` (`listInterviewers` + imports)
- `backend/src/routes/authRoutes.js` (`/api/auth/interviewers`)
- `backend/src/controllers/applicationController.js` (`moveToMrf`)
- `backend/src/routes/applicationRoutes.js` (`POST /:id/move`)
- `backend/src/controllers/applicationController.js` (Task 18: `NEXT_STAGE`, forward-only `advanceStage`, `moveToMrf` checks)
- `frontend/src/pages/KanbanPage.tsx` (Task 18: card action buttons)
- `README.md` (features, PM2 staging, email env vars, ports for local / staging / production)
- `.gitignore` (added `backend/storage/`, untracked PDFs)

---

## First thing to do next session

1. Task 20 is committed, pushed and its loose ends are closed. Optionally spot-check tests 3 and 6 (see the Dec 11 update).
2. Deploy with `bash scripts/deploy-staging.sh` from now on. Delete the commented-out duplicate checks in `scheduleInterview` (~line 345) when convenient. The initial-booking-from-Pooled test passed on Dec 14.
3. Board: move **22**, **Book final interview**, **11**, **26**, **27**, **21** and **25** to Done; mark **24** "Deferred to v2". **Book the UAT meeting (29)** if not done yet.
4. Task 22 follow-ups (small, optional): test a **real** 201 upload and verify from the dashboard link (the seeded files don't exist), and try the Expired badge by setting a past `valid_until` on a test document.
5. Then follow the day-by-day plan in **What's next**: 28 → 23 → 29. **Deploy EquiSource on the sandbox first thing Tue Dec 15**, then check its MRF table (see the card 28 note). Delete `InterviewVerdictModal.tsx` after UAT.
6. Maybe later: a *Passed* verdict could drive the **Move to … →** step, so the board's forward-only rule stays in one place (`NEXT_STAGE`).

---

## Quick note on progress

By the board: **19 of 30** done on Dec 11. Once **22**, **Book final interview**, **11**, **26**, **27**, **21** and **25** are moved to Done, it's **26 of 30**, or **26 of 29** with STT (24) set aside for v2. **3 cards remain** for the sprint (28, 23, 29), planned to finish by about Dec 23, and the plan is about two days ahead.

Dec 11 was a full day: Task 20 loose ends, dynamic card text, Book final interview, and Task 22. Dec 14: card status check against the code, card 27, the `.gitignore` image rule, card 26, card 21, card 25, and the card 28 / EquiSource plan.

---

*Written by Dranlei Tristan Abasola — Dec 10, 2026 · updated Dec 14, 2026*