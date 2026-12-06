---
description: Rules for case deadlines, late policies, and deduplicated 24H/2H notifications in EduBranch-AI.
trigger: model_decision
---

# Feature Rules: Case Deadlines, Late Policies & Notifications (`Spec 025`)

## Scope
Backend Gateway (`backend/src/modules/notification/`, `case/`, `branching-attempt/`, `review-study/`) & Frontend Header Bell (`frontend/src/layouts/shell/HeaderActions.tsx`). Approved by PO under Option D (`#9`, `E4–E6`, `PSD-03`, `ADR-003 §2.4`, Migration `V15`).

## Core Rules & Invariants
1. **Case Deadlines & Late Policies (`E4, E6`)**:
   - Lecturers may configure `due_at TIMESTAMPTZ NULL` and `late_policy ∈ {'ALLOW_LATE_WITH_TAG', 'CLOSE_AFTER_DEADLINE'}` (default `'ALLOW_LATE_WITH_TAG'`) on `DRAFT` / `REVIEWED` cases. Cloning a version (`POST /cases/:id/versions`) copies `due_at` and `late_policy`.
   - When `due_at IS NOT NULL` and `NOW() > due_at`:
     - **`CLOSE_AFTER_DEADLINE`**: Rejects starting a new `Branching Study` attempt, advancing/completing/submitting reflection on an incomplete attempt, or submitting a `Review Study` analysis with HTTP **`403 DEADLINE_CLOSED`**. Reading previously completed attempts/submissions/feedback and Lecturer grading remain permitted.
     - **`ALLOW_LATE_WITH_TAG`**: Permits completion/submission and sets `is_late = TRUE` on `branching_attempts` / `review_study_submissions`, surfacing the qualitative *Trễ hạn* (`Late`) badge to both Student and Lecturer without numeric score deduction (`Zero AI Grading`).
2. **Deduplicated `24H` & `2H` Deadline Reminders (`E5`)**:
   - `NotificationService` runs a lightweight NestJS `OnModuleInit`/`OnModuleDestroy` interval (`NOTIFICATION_REMINDER_INTERVAL_MS`, default `60000` ms; background timer skipped when `NODE_ENV === 'test'`).
   - Each scan acquires `pg_try_advisory_lock(2026025001)` on a dedicated PostgreSQL session (`try / finally` unlock + release) and dispatches reminders at two windows before `due_at`: **`24H`** (`[due_at - 24h, due_at - 2h)`) and **`2H`** (`[due_at - 2h, due_at)`).
   - Target recipients: active enrolled students (`course_enrollments` on active courses) on the latest `PUBLISHED` version of the case who have not yet completed an attempt (`BRANCHING_STUDY`) or submitted an analysis (`REVIEW_STUDY`) in that `case_group_id`.
   - Every dispatch (`IN_APP` and `EMAIL` via `MailService`) is coordinated through `notification_deliveries` (`UNIQUE (case_id, user_id, reminder_window, channel)`) so repeated scheduler runs produce zero duplicate notifications or emails.
3. **User Isolation on Bell Endpoints**:
   - `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`, and `POST /api/v1/notifications/read-all` are strictly scoped to `req.user.id` (`404` when `:id` does not belong to `req.user.id`).

## Out of Scope
- Mobile/Web Push notifications, WebSocket streaming, and granular per-channel preference matrices remain out of scope.
