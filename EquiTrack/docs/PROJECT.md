# EquiTrack — Project Brief

| | |
|---|---|
| **System** | EquiTrack, Applicant Tracking System (ATS), EquiSuite ERP onboarding track |
| **Upstream** | EquiSource, MRF and Job Description management |
| **Client** | Recruitment Department, EquiServe |
| **Written** | 2026-12-03 |
| **Status** | ⚠️ **Draft, not yet confirmed by Recruitment or HR** |

> Neither EquiSource's nor EquiTrack's docs state the problems the two systems solve. This brief works them out from the business rules both systems enforce (EquiSource `HANDOFF.md`, EquiTrack `README.md` and `HANDOFF.md`). Each rule exists to stop something going wrong. Confirm the list and its order with Recruitment and HR before treating it as the requirements baseline.

---

## 1. Problems we are solving

Besides replacing and improving the legacy process, EquiSource and EquiTrack together address the problems below.

### EquiSource: the hiring request

| # | Problem | How the system addresses it |
|---|---|---|
| 1 | **Hiring for jobs nobody has defined or approved.** Departments ask for people before anyone agrees what the job is or what it pays. | An MRF can only be raised on an Active, Approved JD with a set rank and pay band. |
| 2 | **Headcount nobody signed off on.** Hiring goes ahead without a client account or budget behind it. | Every MRF goes through a fixed chain in order: Dept Manager → Sales → HR Head → Finance Head → Recruitment (Replacement: Dept Manager → HR Head → Recruitment). |
| 3 | **People approving their own requests.** The first audit (`AUDIT-2026-10-29.md`, C3) found MRFs in the database where this had already happened. | A requestor can't approve their own step if someone ranks higher in their department. |
| 4 | **Losing track of who approved what.** | Each decision is stored with its step and cycle. A returned request keeps its earlier history when it is resubmitted. |
| 5 | **Not knowing where a request is stuck.** | Status and the current step show whether it's with Sales, HR, Finance or Recruitment. |
| 6 | **Requests that don't say where or why.** | Headcount is split by site (Zapote, Binondo, Legazpi, Cebu); employment type and hiring type are required; every request needs a reason as text or an attached file. |

### EquiTrack: recruitment

| # | Problem | How the system addresses it |
|---|---|---|
| 7 | **Recruitment working without an approved request.** | Applicants are pooled only against approved MRFs, so all sourcing is tied to a hiring need someone signed off. |
| 8 | **"How many have we filled for this request?"** | Each passed final interview counts against the MRF's headcount. An MRF may go over its requested headcount. |
| 9 | **Duplicate applicants, and two recruiters chasing the same person.** | Applicants are matched by mobile number, and each can be active in only one MRF at a time ("Move to another MRF" to switch). |
| 10 | **Applicants dropping out of sight.** | Every applicant has a stage. Anyone released gets a reason (`not_passed`, `declined`, `withdrawn`, `moved`, `reserve`), so reserve candidates can be pooled again later. |
| 11 | **Paperwork slowing hiring, or skipped entirely.** | The 10 documents of the 201 file are collected and checked once the applicant accepts the job offer, and tracked with expiry dates. Missing documents don't hold up endorsement or training, only the EID, so speed and compliance don't compete. Expired documents go to a person in Recruitment to decide. |
| 12 | **Disorganized handoff to training.** This matters when hiring in volume. | Batch endorsement groups new hires into training batches with dates and a trainer. |

### Across both systems

| # | Problem | How the systems address it |
|---|---|---|
| 13 | **No single record from request to hire.** | EquiTrack holds a direct database reference (hard FK) to EquiSource's MRFs, so a hire traces back to the request and every approval behind it. |
| 14 | **Access and data privacy.** CVs and 201 files are personal data. | Logins, roles and site limits control who sees what. ⚠️ Both systems currently serve uploaded files publicly with no login (open item in both handoff notes), which works against this goal. |
| 15 | **Recruiters typing everything by hand.** This slows time to fill. | Planned: CSV import, email, interview calendar, and AI CV parsing and screening. |

### In short

Most of this fits into three goals:

- **Control:** only approved, budgeted, properly defined hiring happens.
- **Visibility:** anyone can see where each request and each applicant stands.
- **Traceability:** every hire links back to the request and approvals behind it.

---

## 2. Integration with EquiSource

EquiSource is the parent system. EquiTrack keeps a hard FK to `equisource.mrfs` and works from a copy of each approved MRF.

| Direction | What | Status |
|---|---|---|
| EquiSource → EquiTrack | MRF number, request type, status, position, department, rank, pay band, hiring track, date needed, reason, replacement details | Built |
| EquiTrack → EquiSource | Passed-final count against requested headcount | Planned. `mrfs.passed_final_count` is never saved today; the board works it out live |
| EquiTrack → EquiSource | Released-seat events when an applicant drops out | Planned |

**Gaps to close**

- `requested_headcount` is typed into EquiTrack by hand; EquiSource keeps headcount per site in `mrf_sites`.
- EquiTrack's `site_id` needs mapping from EquiSource's site codes.
- `position_name` should come from EquiSource `positions`.
- EquiSource dropped `mrfs.shift` on 2026-11-13; EquiTrack's copy still has it.

---

## 3. Open questions for Recruitment and HR

1. Is this the right list of problems? Is anything missing?
2. Which matter most? For example, is time to fill a bigger pain than approval control?
3. How was each of these handled before (paper forms, spreadsheets, email)? This gives a baseline to measure improvement against.
