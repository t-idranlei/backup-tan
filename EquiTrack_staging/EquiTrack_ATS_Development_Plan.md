# EquiTrack ATS: Development Plan

_As of December 10, 2026_

## Project summary

**What it is:** an applicant pool for each MRF. It tracks screening stages, interviews, job offers, 201 requirements and batch endorsement to trainers, and it's owned by Recruitment.

**Stack:**
- Frontend: React (Vite)
- Backend: Node/Express with Sequelize and MySQL
- Sign-in: JWT with roles (super_admin, admin, recruiter) and site scoping
- Email: sent through the office email API

**Staging:** runs on 10.11.1.135 under PM2. The web app is on port 5227 and sends `/api` calls on to the API, which is on port 7550 and reachable only from the server itself.

**Progress:** 8 of 29 subtasks done, 2 in QA testing, 1 in progress, 18 in backlog.

## What was done recently

- **Staging network error fixed:** API calls now go through the web app's own address, so CORS no longer applies. The white screen from the wrong build base path is fixed too.
- **Interviewers dropdown fixed:** the API endpoint crashed because of missing imports. It now lists active recruiters by full name.
- **Invite emails are automatic:** booking or rescheduling an interview sends the invite. A failed email never blocks the booking.
- **New email format:** EquiServe Recruitment Team sign-off, recruitment signature, and the full site address under Where.
- **Onsite or Google Meet:** interviews now record how they're held, through a new database migration, a choice in the booking form, and the Meet link in the email and calendar file.

## All subtasks

| ID | Subtask | Status | Priority | Depends on |
|---|---|---|---|---|
| 1 | Init React frontend + Node/Express backend + repo/README | Done | Medium | |
| 2 | Configure MySQL + Sequelize + migrations + seeds (10 docs, lookups, mock data) | Done | Medium | |
| 3 | JWT auth + RBAC (super_admin / admin / recruiter) + site scoping | Done | Medium | |
| 4 | Hard FK to EquiSource mrfs + audit log on all mutations | Done | Medium | |
| 5 | Open MRFs landing + pipeline board + applicant record + 201 checklist | Done | Medium | |
| 6 | Hotfix: staging network error (CORS) – Vite API proxy, PM2, env configuration | Done | High | |
| 7 | Fix interviewers API endpoint (500) – recruiter-only query | Done | Medium | |
| 8 | Interview invite email automation – auto-send on booking via SMTP email API | Done | High | |
| 9 | Email template update – EquiServe Recruitment signature + site addresses | QA testing | Medium | 8 |
| 10 | Onsite / Google Meet interview mode – DB migration + booking form + .ics location | QA testing | Medium | 8 |
| 11 | 201 upload/expiry (HIL) + batch endorsement + Calendar + email integrations | In progress | Medium | |
| 12 | 201 checklist rows – DB seed per application + backfill migration | Backlog | High | |
| 13 | Upload 201 document button – Application Record (frontend) | Backlog | High | 12 |
| 14 | Application Record – 201 Documents View button | Backlog | Medium | 12 |
| 15 | Mark withdrawn action – Kanban card button to release API | Backlog | High | |
| 16 | Move to another MRF – new REST endpoint (DB transaction) + MRF picker | Backlog | Medium | 12 |
| 17 | Kanban page UI – remove Job Offer section | Backlog | Medium | |
| 18 | Kanban card action buttons (frontend component) | Backlog | Medium | 15 |
| 19 | Endorse batch to trainer – remove trainer selection (UI + API) | Backlog | Medium | |
| 20 | Interview verdicts – Pass / Not proceeding with remarks (form + API + DB) | Backlog | High | |
| 21 | Floating post-interview remarks app (UI/UX) | Backlog | Medium | 20 |
| 22 | Dashboard – endorsed applicants lacking 201 documents + endorsement status | Backlog | High | 12, 13 |
| 23 | Recruitment dashboard + staging/prod deploy + docs & handover | Backlog | Medium | 22, 26 |
| 24 | Live interview transcription (STT) – background (BTS) processing | Backlog | Medium | 20 |
| 25 | AI interview summarizer (LLM) – post-interview transcript processing | Backlog | Medium | 24 |
| 26 | Staging deployment hardening + README / deploy guide documentation | Backlog | Medium | |
| 27 | Email signature logo hosting + staging EMAIL_REDIRECT_TO (env configuration) | Backlog | Low | 9 |
| 28 | EquiSuite Integration – EquiSource Relation Connect, DB Schema Migration, API Sync & Data Integrity | Backlog | Medium | 4 |
| 29 | UAT + walkthrough with Recruitment (meeting, feedback, user acceptance) | Backlog | Medium | Phases 1–3 |

## Suggested phases

### Phase 0: Finish what's open (IDs 9, 10, 11, 26)
- Test and close the email work: 9 and 10.
- Finish 11.
- Do the deployment hardening (26) early, so builds stop breaking.

### Phase 1: Pipeline foundation (IDs 12–19)
- Start with **12**. Without 201 checklist rows, 13, 14, 16 and 22 can't work.
- Then the button work: withdraw, move to another MRF, card actions.
- Then the UI removals: Job Offer section and trainer selection.

### Phase 2: Interview outcomes (IDs 20, 21)
- Verdicts with remarks (20) come first, then the floating remarks app (21) on top of them.

### Phase 3: Reporting (IDs 22, 23)
- Build the endorsed-applicants 201 dashboard (22) as the first piece of the Recruitment dashboard (23).

### Phase 4: AI (IDs 24, 25)
- Transcription first, then the summarizer.
- You need a privacy consent flow before recording anyone.

### Phase 5: Integration and go-live (IDs 27, 28, 29)
- Then the production deploy and handover in 23.

## Overlaps to sort out

- **11** already covers parts of 9, 10, 12, 13 and 14. Either close 11 once those are done, or make it their parent task.
- **23** combines three things: a dashboard, a deployment, and docs and handover. 22 and 26 now cover parts of it. Consider splitting it into "Recruitment dashboard" and "Production deploy + handover".

## Decisions needed

1. **Logo:** where to host the EquiServe logo so it shows in applicants' email (needs a public https address).
2. **AI location:** whether transcription and summarizing run inside the ATS or in EquiSuite.
3. **Recording consent:** how applicants agree to being recorded and transcribed (Data Privacy Act).
4. **Meet links:** pasted by hand (how it works now) or created automatically through the Google Calendar API.
5. **Staging emails:** whether they go to one test inbox (`EMAIL_REDIRECT_TO`) so real applicants aren't emailed.

## Risk: none of this work is committed

Everything from this session, plus the earlier edits to `client.ts`, `AppRoutes.tsx` and the others, exists only on the server's disk. If the folder is reset or overwritten, it's lost. Commit it before starting Phase 1.
