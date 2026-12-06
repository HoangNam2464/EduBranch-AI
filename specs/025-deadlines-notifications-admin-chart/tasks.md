# Tasks: `SLICE-07 / Spec 025` — Deadlines, Late Policies, `24h/2h` Reminders & Admin `7d/30d` Activity Chart

> **Prerequisites**: `G0–G6` completed (`Analyze PASS`); `G7` Authorized (`Migration V15`).

## Reviewer Checklist (All `[ ]` reviewer-owned)
- [x] CHK001 — Biểu đồ `10.2` truy vấn chuỗi ngày thật từ PostgreSQL (`7d` & `30d`), tuân thủ bảng màu tối đa 3 chuỗi của `R01 §2`?
- [x] CHK002 — Scheduler nhắc hạn `24h` & `2h` có cả `pg_try_advisory_lock` lẫn ràng buộc `UNIQUE (case_id, user_id, reminder_window, channel)` chống gửi lặp 100%?
- [x] CHK003 — Hai chính sách `ALLOW_LATE_WITH_TAG` và `CLOSE_AFTER_DEADLINE` thực thi đồng bộ cho cả `Branching Study` lẫn `Review Study`?
- [x] CHK004 — Màn `10.3` cập nhật tức thời KPI `lockedUsers` ngay sau thao tác khóa/mở khóa (`FE-A03` / `R16`)?

## Tasks (`T001`–`T008`)
- [x] T001 Create `backend/migrations/V15__case_deadlines_and_notifications.sql` and sync `docs/database/DATA-MODEL.md`, `ADR-003 §2.4`, `.agents/rules/feature-notification.md`, `.env.example`, and `docker-compose.yml`
- [x] T002 Implement `due_at`, `late_policy` (`ALLOW_LATE_WITH_TAG` | `CLOSE_AFTER_DEADLINE`), and `is_late` enforcement & response mapping across `case`, `branching-attempt`, `review-study`, and `lecturer-feedback` modules (+ unit specs)
- [x] T003 Implement `NotificationModule` (`GET /notifications`, `PATCH :id/read`, `POST read-all`, and `24H`/`2H` deduplicated In-App + Mailpit Email reminder scheduler using `OnModuleInit`/`setInterval` + `pg_try_advisory_lock`) + unit specs
- [x] T004 Implement `7d` / `30d` real time-series activity query in `AdminService.getOverview` (+ DTO & unit specs)
- [x] T005 Build `7d` / `30d` activity chart on `AdminDashboardPage.tsx` (`10.2`) and fix instant `lockedUsers` KPI update on `AdminUsersPage.tsx` (`10.3` — `FE-A03` / `R16`) (+ mapper specs)
- [x] T006 Wire `dueAt` & `latePolicy` UI & `Late` badges across `CaseReviewPage.tsx`, `caseEdits.ts`, `BranchingCasePlayerPage.tsx`, `BranchingReviewPage.tsx`, `StudentAttemptsHistoryPage.tsx`, `ReviewStudyPage.tsx`, `LecturerFeedbackPage.tsx`, `StudentSubmissionFeedbackPage.tsx`, and In-App notification bell popover on `HeaderActions.tsx` (+ `PROPOSED` L10N keys & service/mapper specs)
- [x] T007 Extend `backend/test/migration.integration.e2e-spec.ts` (`V15`) and create `backend/test/deadlines-notifications-admin.integration.e2e-spec.ts`
- [x] T008 Run full `QG1`, rebuild Docker + Mailpit, and hand off to `spec-independent-reviewer` (`QG2`) & Chrome `browser` QA (`QG3`)
