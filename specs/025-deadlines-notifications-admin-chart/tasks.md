# Tasks: `SLICE-07 / Spec 025` — Deadlines, Late Policies, `24h/2h` Reminders & Admin `7d/30d` Activity Chart

> **Prerequisites**: `G0–G6` completed (`Analyze PASS`). **Requires explicit `G7 Authorization` before executing product code.**

- [ ] T001 Create `backend/migrations/V14__case_deadlines_and_notifications.sql` and sync `docs/database/DATA-MODEL.md`, `ADR-003 §2.4`, and `.agents/rules/feature-notification.md`
- [ ] T002 Implement `due_at`, `late_policy` (`ALLOW_LATE_WITH_TAG` | `CLOSE_AFTER_DEADLINE`), and `is_late` enforcement in `case`, `branching-attempt`, and `review-study` modules
- [ ] T003 Implement `NotificationModule` (`GET /notifications`, `PATCH :id/read`, `POST read-all`, and `24h`/`2h` deduplicated In-App + Email reminder scheduler) + unit specs
- [ ] T004 Implement `7d` / `30d` real time-series activity query in `AdminService.getOverview` (+ unit specs)
- [ ] T005 Build `7d` / `30d` activity chart on `AdminDashboardPage.tsx` (`10.2`) and fix instant `lockedUsers` KPI update on `AdminUsersPage.tsx` (`10.3` — `FE-A03` / `R16`)
- [ ] T006 Wire `dueAt` & `latePolicy` UI on `CaseReviewPage.tsx`, `BranchingCasePlayerPage.tsx`, `ReviewStudyPage.tsx`, `LecturerFeedbackPage.tsx`, and In-App notification tray on `HeaderActions.tsx` (+ `PROPOSED` L10N keys)
- [ ] T007 Extend `migration.integration.e2e-spec.ts` (`V14`) and create `backend/test/deadlines-notifications-admin.integration.e2e-spec.ts`
- [ ] T008 Run full `QG1`, rebuild Docker + Mailpit, and hand off to `spec-independent-reviewer` (`QG2`) & Chrome `browser` QA (`QG3`)
