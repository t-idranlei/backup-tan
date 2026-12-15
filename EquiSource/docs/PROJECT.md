# EquiSource — Project Brief

| | |
|---|---|
| **System** | EquiSource, Manpower Requisition Form (MRF) and Job Description (JD) management, EquiSuite ERP onboarding track |
| **Downstream** | EquiTrack, Applicant Tracking System (ATS) |
| **Client** | Recruitment Department, EquiServe (Equicom Services, Inc.) |
| **Written** | 2026-12-03 |
| **Status** | ⚠️ **Draft, not yet confirmed by Recruitment or HR** |

> Neither EquiSource's nor EquiTrack's docs state the problems the two systems solve. This brief works them out from the business rules both systems enforce (EquiSource `HANDOFF.md` and audits, EquiTrack `README.md` and `HANDOFF.md`). Each rule exists to stop something going wrong. Confirm the list and its order with Recruitment and HR before treating it as the requirements baseline. EquiTrack has a matching brief in its own `docs/PROJECT.md`.

---

## 1. Problems we are solving

Besides replacing and improving the legacy process, EquiSource addresses the problems below. Together with EquiTrack it also covers the cross-system problems further down.

### Job descriptions

| # | Problem | How the system addresses it |
|---|---|---|
| 1 | **Hiring for jobs nobody has defined or approved.** Departments ask for people before anyone agrees what the job is or what it pays. | An MRF can only be raised on an Active, Approved JD with a set rank, pay band and hiring track. |
| 2 | **JDs written or approved by the wrong people.** | A JD needs approval when the author is an Assistant Manager (L3), it's for another department, or a Senior Manager sits above the author. Only an L4 in the JD's department may approve it (the Senior Manager, if there is one), and never their own. |
| 3 | **Approved JDs changed without review.** | Editing an approved JD sends it back for approval when an L3 edits it, or when its title, quantity or department changes and someone higher exists in that department. Until then it drops out of the MRF position list. |
| 4 | **JDs kept in different formats.** | JDs print in HR's controlled form, SF-HRD-07-06. |

### Manpower requests (MRFs)

| # | Problem | How the system addresses it |
|---|---|---|
| 5 | **Headcount nobody signed off on.** Hiring goes ahead without a client account or budget behind it. | Every MRF goes through a fixed chain in order. New Position / Additional: Dept Manager → Sales → HR Head → Finance Head → Recruitment. Replacement: Dept Manager → HR Head → Recruitment. |
| 6 | **People approving their own requests.** The first audit (`AUDIT-2026-10-29.md`, C3) found MRFs in the database where this had already happened. | A requestor can't approve their own step if someone ranks higher in their department (rule decided 2026-10-30). |
| 7 | **Losing track of who approved what.** | Each decision is stored with its step, approver, remarks, time and cycle. A returned request keeps its earlier history when it is resubmitted. |
| 8 | **Not knowing where a request is stuck.** | Status and the current step show whether it's with Sales, HR, Finance or Recruitment. |
| 9 | **Requests that don't say where or why.** | Headcount is split by site (Zapote, Binondo, Legazpi, Cebu); employment type and hiring type are required; every request needs a reason as text or an attached file. Replacements name the employee being replaced. |
| 10 | **Two approvers acting on the same request at once.** | Decisions run in a database transaction with a row lock. |

### Across EquiSource and EquiTrack

| # | Problem | How the systems address it |
|---|---|---|
| 11 | **Recruitment working without an approved request.** | EquiTrack pools applicants only against MRFs that EquiSource has approved. |
| 12 | **"How many have we filled for this request?"** | EquiTrack counts each passed final interview against the MRF's headcount. Writing that count back to EquiSource is planned (section 2). |
| 13 | **No single record from request to hire.** | EquiTrack holds a direct database reference (hard FK) to EquiSource's MRFs, so a hire traces back to the request and every approval behind it. |
| 14 | **Access and data privacy.** MRF reason files and JD documents can hold sensitive information. | Logins, roles and `must_change_password`, with sessions revoked on logout. ⚠️ `/uploads` is public again since the Nov 13 work (`HANDOFF.md` action item 0b), which works against this goal. |

### In short

Most of this fits into three goals:

- **Control:** only approved, budgeted, properly defined hiring happens.
- **Visibility:** anyone can see where each request stands.
- **Traceability:** every hire links back to the request and approvals behind it.

---

## 2. Integration with EquiTrack

EquiSource is the parent system. EquiTrack keeps a hard FK to `equisource.mrfs` and works from a copy of each approved MRF.

| Direction | What | Status |
|---|---|---|
| EquiSource → EquiTrack | MRF number, request type, status, position, department, rank, pay band, hiring track, date needed, reason, replacement details | Built |
| EquiTrack → EquiSource | Passed-final count against requested headcount | Planned. EquiTrack works it out live and doesn't save it yet |
| EquiTrack → EquiSource | Released-seat events when an applicant drops out | Planned |

**Gaps to close**

- EquiSource keeps headcount per site in `mrf_sites` (with a `filled` column); EquiTrack has `requested_headcount` typed in by hand. Decide which is the source of truth and whether `filled` is what EquiTrack writes back to.
- EquiTrack has a `site_id`; EquiSource stores site codes as plain strings with no FK to `sites`.
- EquiTrack's `position_name` should come from EquiSource `positions`.
- EquiSource dropped `mrfs.shift` on 2026-11-13; EquiTrack's copy still has it.
- EquiSource's new fields (`employment_type`, `hiring_type`, reason attachments) aren't in EquiTrack's copy yet.

---

## 3. Open questions for Recruitment and HR

1. Is this the right list of problems? Is anything missing?
2. Which matter most? For example, is approval turnaround a bigger pain than approval control?
3. How was each of these handled before (paper forms, spreadsheets, email)? This gives a baseline to measure improvement against.
4. Should the Sales step apply to every New Position and Additional request, or only to client-facing (Operations) roles?
