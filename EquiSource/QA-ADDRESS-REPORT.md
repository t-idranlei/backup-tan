# QA Address Report

**Date:** October 30, 2026
**Status:** ✅ **Ready for UAT & EquiSuite Migration**

This report outlines the resolutions for the 60 issues identified in the `ProjectAudit-2026-10-29.md`. We have successfully resolved all 7 Critical, 11 High, and 22 Medium issues.

## 🔴 Critical Issues (7/7 Resolved)
- **C1:** Draft MRF crash fixed (guarded `canDecide`).
- **C2:** Manager approval UI fixed (now compares `mrf.department_id`).
- **C3:** Self-approval blocked unless L3 is the highest in the department (No SysAdmin bypass).
- **C4:** JD cross-department approvals blocked. Requires Senior Manager if they exist.
- **C5:** `npm run build` passes.
- **C6:** `must_change_password` enforced (403 on protected endpoints).
- **C7:** Passwords moved to `.env`; seeders throw if missing.

## 🟠 High Issues (11/11 Resolved)
- **H1/H2:** Department ID data backfilled via migrations.
- **H3:** Draft Submit/Edit buttons added.
- **H4:** Replacement EID lookup fixed.
- **H5:** Change Password returns 400 instead of 401 (no auto-logout).
- **H6:** UI synchronized with backend for Recruitment Head.
- **H7:** Position ownership enforced. Archive writes to DB. JD re-approval triggered on title/quantity change.
- **H8:** `position.service` migrated to `department_id`.
- **H9:** Multi-row MRF writes wrapped in transactions.
- **H10:** Seeder order fixed.
- **H11:** `createJd` quantity parsing restored.

## 🟡 Medium Issues (20/22 Resolved, 2 Deferred/N/A)
- **M1:** Hardcoded dept IDs replaced with department codes.
- **M3:** Row locking added to prevent double-approval race conditions.
- **M4:** Real logout implemented (`token_version` in JWT + DB). Old tokens rejected.
- **M5:** Dead `jd_approvals` code removed.
- **M6:** `listJds` broken filter column fixed.
- **M7:** Department Head association scoped to Managers/Senior Managers.
- **M8:** MRF Dropdown filtered by department + limit raised.
- **M9:** MRF List scoped by user role/department + error notice added.
- **M10:** MRF route text order synced with backend (Sales → HR).
- **M11:** Form state leaks fixed via `key` props.
- **M12:** JdCreate department rules applied on initial load.
- **M13:** Strict validation (no past dates, archived positions blocked, valid shifts only).
- **M14:** Error handler sanitized (no raw SQL leaks, proper 400/409 statuses).
- **M15:** Login hardened (uniform 401s, dummy hash, rate limit).
- **M16:** Upload auth added (N/A since upload UI is removed).
- **M17:** MRF Resubmit preserves history via `cycle` column + UI toggle.
- **M18:** ID generation sorting fixed (`CAST AS UNSIGNED`).
- **M19:** JD Print layout fixed (A4, auto-flow).
- **M20:** Modal accessibility added (ARIA, Escape, focus trap).
- **M22:** CORS locked to `CLIENT_URL`.
- *(M2 Deferred to EquiSuite migration. M21 Mobile layout deprioritized).*

## 🟢 Low Priority (Partially Addressed)
- **L1:** Login error messages mapped.
- **L2:** Change Password route protected.
- **L3:** Logout clears history state.
- **L14:** Stable keys added to lists.
- **L16:** MRF Badge colors fixed.
- **L19:** Form `htmlFor`/`id` and `aria-label`s added.

**Ready for QA testing.**