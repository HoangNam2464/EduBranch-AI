# Phase 1 Data Model (`V15`) & API Contracts: `SLICE-07 / Spec 025` (`Deadlines, Late Policies, Reminders & Admin 7d/30d Chart`)

**Date**: `2026-12-06` | **Migration**: `backend/migrations/V15__case_deadlines_and_notifications.sql` | **Spec**: [spec.md](spec.md)

---

## 1. Migration `V15` DDL (`ADR-003 §2.4`)

```sql
-- V15: Case Deadlines, Late Policies, In-App Notifications & Deduplicated Reminder Ledger (Spec 025)

ALTER TABLE cases
    ADD COLUMN IF NOT EXISTS due_at TIMESTAMPTZ NULL,
    ADD COLUMN IF NOT EXISTS late_policy VARCHAR(32) NOT NULL
        DEFAULT 'ALLOW_LATE_WITH_TAG'
        CHECK (late_policy IN ('ALLOW_LATE_WITH_TAG', 'CLOSE_AFTER_DEADLINE'));

ALTER TABLE branching_attempts
    ADD COLUMN IF NOT EXISTS is_late BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE review_study_submissions
    ADD COLUMN IF NOT EXISTS is_late BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS notifications (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    case_id     UUID NULL REFERENCES cases(id) ON DELETE CASCADE,
    type        VARCHAR(50) NOT NULL,
    title       VARCHAR(255) NOT NULL,
    body        TEXT NOT NULL,
    link_path   VARCHAR(255) NULL,
    read_at     TIMESTAMPTZ NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
    ON notifications (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS notification_deliveries (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id         UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reminder_window VARCHAR(16) NOT NULL CHECK (reminder_window IN ('24H', '2H')),
    channel         VARCHAR(16) NOT NULL CHECK (channel IN ('IN_APP', 'EMAIL')),
    delivered_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_notification_delivery_once UNIQUE (case_id, user_id, reminder_window, channel)
);
```

---

## 2. Public REST API Contracts (`E3–E6`, `FE-A03`)

1. **`GET /api/v1/admin/overview?range=7d|30d`** (`@Roles('ADMIN')`):
   - Trả kèm mảng `activitySeries` (`7` hoặc `30` điểm ngày liên tục từ `generate_series` theo múi giờ chuẩn) gồm `{ date, logins, learningCompletions, publishedCases }` (tối đa `3` chuỗi màu theo `R01 §2`).
2. **`PUT /api/v1/cases/:id`** (`@Roles('LECTURER')`):
   - Cho phép cấu hình `dueAt: string | null` (ISO-8601) và `latePolicy: 'ALLOW_LATE_WITH_TAG' | 'CLOSE_AFTER_DEADLINE'`.
   - Khi `due_at IS NOT NULL` và `NOW() > due_at`: `CLOSE_AFTER_DEADLINE` từ chối bắt đầu/nộp mới với `403 DEADLINE_CLOSED`; `ALLOW_LATE_WITH_TAG` cho phép hoàn thành và gắn `is_late = TRUE`.
3. **`GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`, `POST /api/v1/notifications/read-all`** (`Bearer JWT`):
   - Trả danh sách thông báo của chính người dùng đang đăng nhập kèm `unreadCount`, hỗ trợ đánh dấu đã đọc từng mục hoặc tất cả.
