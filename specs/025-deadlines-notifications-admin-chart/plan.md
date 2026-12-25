# Implementation Plan, Migration V15, Tasks & Record: `SLICE-07 / Spec 025`

**Branch**: `feature/auth-oauth-recovery-verification` *(cumulative `Spec 021–025` workspace)* | **Migration**: `backend/migrations/V15__case_deadlines_and_notifications.sql` | **Spec**: [spec.md](spec.md)

## 1. Source Code File Allowlist (`G7` Approved + Pre-Flight Test & Mapper Alignment)
```text
backend/migrations/V15__case_deadlines_and_notifications.sql             [NEW]
docs/database/DATA-MODEL.md                                              [MODIFY]
docs/architecture/ADR-003-FULL-COMPLETION-EXTENSIONS.md                  [MODIFY — sync §2.4 V15 scheduler]
.agents/rules/feature-notification.md                                    [MODIFY — sync E4..E6]
.env.example                                                             [MODIFY — optional NOTIFICATION_REMINDER_INTERVAL_MS]
docker-compose.yml                                                       [MODIFY — pass NOTIFICATION_REMINDER_INTERVAL_MS]
backend/src/modules/case/dto/update-case.dto.ts                          [MODIFY — dueAt & latePolicy]
backend/src/modules/case/case.service.ts                                 [MODIFY — persist, return & clone dueAt/latePolicy]
backend/src/modules/case/case.service.spec.ts                            [MODIFY]
backend/src/modules/branching-attempt/branching-attempt.service.ts       [MODIFY — enforce CLOSE_AFTER_DEADLINE & set/return isLate]
backend/src/modules/branching-attempt/branching-attempt.service.spec.ts  [MODIFY]
backend/src/modules/review-study/review-study.service.ts                 [MODIFY — enforce CLOSE_AFTER_DEADLINE & set/return isLate]
backend/src/modules/review-study/review-study.service.spec.ts            [MODIFY]
backend/src/modules/lecturer-feedback/lecturer-feedback.service.ts       [MODIFY — return isLate on queue & submission detail]
backend/src/modules/lecturer-feedback/lecturer-feedback.service.spec.ts  [MODIFY]
backend/src/modules/notification/notification.module.ts                  [MODIFY — wire MailModule & NotificationService]
backend/src/modules/notification/notification.controller.ts              [MODIFY — GET /notifications, PATCH :id/read, POST read-all]
backend/src/modules/notification/notification.service.ts                 [NEW — 24H/2H deduplicated scheduler via setInterval + pg_try_advisory_lock + CRUD]
backend/src/modules/notification/notification.service.spec.ts            [NEW]
backend/src/modules/admin/dto/admin-query.dto.ts                         [MODIFY — AdminOverviewQueryDto range=7d|30d]
backend/src/modules/admin/dto/admin-query.dto.spec.ts                    [MODIFY]
backend/src/modules/admin/admin.controller.ts                            [MODIFY — pass range to getOverview]
backend/src/modules/admin/admin.service.ts                               [MODIFY — 7d/30d generate_series activity query]
backend/src/modules/admin/admin.service.spec.ts                          [MODIFY]
backend/test/migration.integration.e2e-spec.ts                           [MODIFY — V15]
backend/test/deadlines-notifications-admin.integration.e2e-spec.ts       [NEW — PG16 E2E for E3..E6 & FE-A03]
frontend/src/types/index.ts                                              [MODIFY]
frontend/src/services/caseService.ts                                     [MODIFY — dueAt & latePolicy request fields]
frontend/src/services/lecturerFeedbackService.ts                         [MODIFY — isLate on SubmissionReviewItem]
frontend/src/services/notificationService.ts                             [NEW]
frontend/src/services/notificationService.spec.ts                        [NEW]
frontend/src/services/adminService.ts                                    [MODIFY — getOverview(range)]
frontend/src/services/mappers/adminOverview.ts                           [MODIFY — activitySeries]
frontend/src/services/mappers/adminOverview.spec.ts                      [MODIFY]
frontend/src/services/mappers/case.ts                                    [MODIFY — dueAt & latePolicy]
frontend/src/services/mappers/case.spec.ts                               [MODIFY]
frontend/src/services/mappers/branchingAttempt.ts                        [MODIFY — isLate]
frontend/src/services/mappers/branchingAttempt.spec.ts                   [MODIFY]
frontend/src/services/mappers/reviewStudy.ts                             [MODIFY — isLate]
frontend/src/services/mappers/reviewStudy.spec.ts                        [MODIFY]
frontend/src/layouts/shell/HeaderActions.tsx                             [MODIFY — In-App Notification bell popover & unread badge]
frontend/src/pages/cases/CaseReviewPage.tsx                              [MODIFY — dueAt & latePolicy controls]
frontend/src/pages/cases/caseEdits.ts                                    [MODIFY — track & serialize dueAt & latePolicy]
frontend/src/pages/cases/caseEdits.spec.ts                               [MODIFY]
frontend/src/pages/branching/BranchingCasePlayerPage.tsx                 [MODIFY — dueAt, DEADLINE_CLOSED block & Late badge]
frontend/src/pages/branching/BranchingReviewPage.tsx                     [MODIFY — Late badge on attempt review]
frontend/src/pages/branching/StudentAttemptsHistoryPage.tsx              [MODIFY — Late badge on history rows]
frontend/src/pages/review-study/ReviewStudyPage.tsx                      [MODIFY — dueAt, DEADLINE_CLOSED block & Late badge]
frontend/src/components/feedback/SubmissionReviewList.tsx                [MODIFY — display Late badge on 04.1 queue table & master list]
frontend/src/pages/feedback/LecturerFeedbackPage.tsx                     [MODIFY — display Late badge on queue & inspector]
frontend/src/pages/feedback/StudentSubmissionFeedbackPage.tsx            [MODIFY — display Late badge on Review Study detail]
frontend/src/pages/dashboard/AdminDashboardPage.tsx                      [MODIFY — E3 7d/30d real activity chart]
frontend/src/pages/dashboard/AdminDashboardPage.spec.ts                  [MODIFY — update unit assertions for 7d/30d activity chart]
frontend/src/pages/admin/AdminUsersPage.tsx                              [MODIFY — FE-A03/R16 instant lockedUsers KPI update]
frontend/src/locales/vi.json                                             [MODIFY]
frontend/src/locales/en.json                                             [MODIFY]
docs/l10n/shared-copy-review.md                                          [MODIFY — PROPOSED keys]
```

## 2. Reviewer Checklist & Tasks (`T001`–`T008`)
- [ ] CHK001 — Biểu đồ `10.2` truy vấn chuỗi ngày thật từ PostgreSQL (`7d` & `30d`), tuân thủ bảng màu tối đa 3 chuỗi của `R01 §2`?
- [ ] CHK002 — Scheduler nhắc hạn `24h` & `2h` có cả `pg_try_advisory_lock` lẫn ràng buộc `UNIQUE (case_id, user_id, reminder_window, channel)` chống gửi lặp 100%?
- [ ] CHK003 — Hai chính sách `ALLOW_LATE_WITH_TAG` và `CLOSE_AFTER_DEADLINE` thực thi đồng bộ cho cả `Branching Study` lẫn `Review Study`?
- [ ] CHK004 — Màn `10.3` cập nhật tức thời KPI `lockedUsers` ngay sau thao tác khóa/mở khóa (`FE-A03` / `R16`)?
- [ ] T001 Create `backend/migrations/V15__case_deadlines_and_notifications.sql` and sync `docs/database/DATA-MODEL.md`, `ADR-003 §2.4`, `.agents/rules/feature-notification.md`, `.env.example`, and `docker-compose.yml`
- [ ] T002 Implement `due_at`, `late_policy` (`ALLOW_LATE_WITH_TAG` | `CLOSE_AFTER_DEADLINE`), and `is_late` enforcement & response mapping across `case`, `branching-attempt`, `review-study`, and `lecturer-feedback` modules (+ unit specs)
- [ ] T003 Implement `NotificationModule` (`GET /notifications`, `PATCH :id/read`, `POST read-all`, and `24H`/`2H` deduplicated In-App + Mailpit Email reminder scheduler using `OnModuleInit`/`setInterval` + `pg_try_advisory_lock`) + unit specs
- [ ] T004 Implement `7d` / `30d` real time-series activity query in `AdminService.getOverview` (+ DTO & unit specs)
- [ ] T005 Build `7d` / `30d` activity chart on `AdminDashboardPage.tsx` (`10.2`) and fix instant `lockedUsers` KPI update on `AdminUsersPage.tsx` (`10.3` — `FE-A03` / `R16`) (+ mapper specs)
- [ ] T006 Wire `dueAt` & `latePolicy` UI & `Late` badges across `CaseReviewPage.tsx`, `caseEdits.ts`, `BranchingCasePlayerPage.tsx`, `BranchingReviewPage.tsx`, `StudentAttemptsHistoryPage.tsx`, `ReviewStudyPage.tsx`, `LecturerFeedbackPage.tsx`, `StudentSubmissionFeedbackPage.tsx`, and In-App notification bell popover on `HeaderActions.tsx` (+ `PROPOSED` L10N keys & service/mapper specs)
- [ ] T007 Extend `migration.integration.e2e-spec.ts` (`V15`) and create `backend/test/deadlines-notifications-admin.integration.e2e-spec.ts`
- [ ] T008 Run full `QG1`, rebuild Docker + Mailpit, and hand off to `spec-independent-reviewer` (`QG2`) & Chrome `browser` QA (`QG3`)

## 3. Change Record
- **Parent Tasks & Findings**: `EBA-95` (`FE-031`), `EBA-96` (`FE-032`), `EBA-99` (`BE-032`), `PSD-03`, `OPT-D E3, E4, E5, E6`, `FE-A03` / `RUN-02` (`R16`).
- **Gate Status (`2026-12-06`)**: `G0–G6 COMPLETED` · `G7 AUTHORIZED BY PO` (`Migration V15`).
