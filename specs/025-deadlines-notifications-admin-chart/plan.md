# Implementation Plan, Migration V14, Tasks & Record: `SLICE-07 / Spec 025`

**Branch**: `feature/deadlines-notifications-admin-chart` | **Migration**: `backend/migrations/V14__case_deadlines_and_notifications.sql` | **Spec**: [spec.md](spec.md)

## 1. Source Code File Allowlist (Proposed for `G7` Approval)
```text
backend/migrations/V14__case_deadlines_and_notifications.sql             [NEW]
docs/database/DATA-MODEL.md                                              [MODIFY]
docs/architecture/ADR-003-FULL-COMPLETION-EXTENSIONS.md                  [MODIFY — mark §2.4 scheduler APPROVED on G7]
.agents/rules/feature-notification.md                                    [MODIFY — sync E4..E6]
backend/src/app.module.ts                                                [MODIFY — ensure NotificationModule active]
backend/src/modules/case/dto/update-case.dto.ts                          [MODIFY — dueAt & latePolicy]
backend/src/modules/case/case.service.ts                                 [MODIFY — persist & return dueAt/latePolicy]
backend/src/modules/branching-attempt/branching-attempt.service.ts       [MODIFY — enforce CLOSE_AFTER_DEADLINE & set is_late]
backend/src/modules/review-study/review-study.service.ts                 [MODIFY — enforce CLOSE_AFTER_DEADLINE & set is_late]
backend/src/modules/notification/notification.module.ts                  [NEW/MODIFY]
backend/src/modules/notification/notification.controller.ts              [NEW/MODIFY — list, mark read, read-all]
backend/src/modules/notification/notification.service.ts                 [NEW/MODIFY — 24h/2h deduplicated scheduler + CRUD]
backend/src/modules/notification/notification.service.spec.ts            [NEW]
backend/src/modules/admin/dto/admin-query.dto.ts                         [MODIFY — AdminOverviewQueryDto range=7d|30d]
backend/src/modules/admin/admin.controller.ts                            [MODIFY — pass range to getOverview]
backend/src/modules/admin/admin.service.ts                               [MODIFY — 7d/30d generate_series activity query]
backend/src/modules/admin/admin.service.spec.ts                          [MODIFY]
backend/test/migration.integration.e2e-spec.ts                           [MODIFY — V14]
backend/test/deadlines-notifications-admin.integration.e2e-spec.ts       [NEW — PG16 E2E for E3..E6]
frontend/src/types/index.ts                                              [MODIFY]
frontend/src/services/notificationService.ts                             [NEW]
frontend/src/services/adminService.ts                                    [MODIFY — getOverview(range)]
frontend/src/services/mappers/adminOverview.ts                           [MODIFY — activitySeries]
frontend/src/services/mappers/adminOverview.spec.ts                      [MODIFY]
frontend/src/layouts/shell/HeaderActions.tsx                             [MODIFY — In-App Notification bell popover & unread badge]
frontend/src/layouts/LecturerLayout.tsx                                  [MODIFY — wire unreadCount]
frontend/src/layouts/StudentLayout.tsx                                   [MODIFY — wire unreadCount]
frontend/src/layouts/AdminLayout.tsx                                     [MODIFY — wire unreadCount]
frontend/src/pages/cases/CaseReviewPage.tsx                              [MODIFY — dueAt & latePolicy controls]
frontend/src/pages/branching/BranchingCasePlayerPage.tsx                 [MODIFY — dueAt & late badge/closed state]
frontend/src/pages/review-study/ReviewStudyPage.tsx                      [MODIFY — dueAt & late badge/closed state]
frontend/src/pages/feedback/LecturerFeedbackPage.tsx                     [MODIFY — display Late badge on queue]
frontend/src/pages/dashboard/AdminDashboardPage.tsx                      [MODIFY — E3 7d/30d real activity chart]
frontend/src/pages/admin/AdminUsersPage.tsx                              [MODIFY — FE-A03/R16 instant lockedUsers KPI update]
frontend/src/locales/vi.json                                             [MODIFY]
frontend/src/locales/en.json                                             [MODIFY]
docs/l10n/shared-copy-review.md                                          [MODIFY — PROPOSED keys]
```

## 2. Reviewer Checklist & Tasks (`T001`–`T008`) — All `[ ]` Awaiting `G7`
- [ ] CHK001 — Biểu đồ `10.2` truy vấn chuỗi ngày thật từ PostgreSQL (`7d` & `30d`), tuân thủ bảng màu tối đa 3 chuỗi của `R01 §2`?
- [ ] CHK002 — Scheduler nhắc hạn `24h` & `2h` có cả `pg_try_advisory_lock` lẫn ràng buộc `UNIQUE (case_id, user_id, reminder_window, channel)` chống gửi lặp 100%?
- [ ] CHK003 — Hai chính sách `ALLOW_LATE_WITH_TAG` và `CLOSE_AFTER_DEADLINE` thực thi đồng bộ cho cả `Branching Study` lẫn `Review Study`?
- [ ] T001 Create `backend/migrations/V14__case_deadlines_and_notifications.sql` and sync `docs/database/DATA-MODEL.md` & `.agents/rules/feature-notification.md`
- [ ] T002 Implement `due_at`, `late_policy` (`ALLOW_LATE_WITH_TAG` | `CLOSE_AFTER_DEADLINE`), and `is_late` enforcement in `case`, `branching-attempt`, and `review-study` modules
- [ ] T003 Implement `NotificationModule` (`GET /notifications`, `PATCH :id/read`, `POST read-all`, and `24h`/`2h` deduplicated In-App + Email reminder scheduler) + unit specs
- [ ] T004 Implement `7d` / `30d` real time-series activity query in `AdminService.getOverview` (+ unit specs)
- [ ] T005 Build `7d` / `30d` activity chart on `AdminDashboardPage.tsx` (`10.2`) and fix instant `lockedUsers` KPI update on `AdminUsersPage.tsx` (`10.3` — `FE-A03` / `R16`)
- [ ] T006 Wire `dueAt` & `latePolicy` UI on `CaseReviewPage.tsx`, `BranchingCasePlayerPage.tsx`, `ReviewStudyPage.tsx`, `LecturerFeedbackPage.tsx`, and In-App notification tray on `HeaderActions.tsx` (+ `PROPOSED` L10N keys)
- [ ] T007 Extend `migration.integration.e2e-spec.ts` (`V14`) and create `backend/test/deadlines-notifications-admin.integration.e2e-spec.ts`
- [ ] T008 Run full `QG1`, rebuild Docker + Mailpit, and hand off to `spec-independent-reviewer` (`QG2`) & Chrome `browser` QA (`QG3`)

## 3. Change Record (`G0–G6`)
- **Parent Tasks & Findings**: `EBA-95` (`FE-031`), `EBA-96` (`FE-032`), `EBA-99` (`BE-032`), `PSD-03`, `OPT-D E3, E4, E5, E6`, `FE-A03` / `RUN-02` (`R16`).
- **Gate Status (`2026-12-06`)**: `G0–G5 COMPLETED` · `G6 Analyze PASS` (`0` Critical/High/Medium/Low, `0` open clarifications) · **AWAITING PO `G7` AUTHORIZATION**.
