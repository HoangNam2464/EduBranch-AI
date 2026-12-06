-- =============================================================================
-- Migration V15: Case Deadlines, Late Policies, In-App Notifications &
--                Deduplicated 24H/2H Reminder Ledger (Spec 025 / ADR-003 §2.4)
-- =============================================================================

ALTER TABLE cases
    ADD COLUMN IF NOT EXISTS due_at TIMESTAMPTZ NULL,
    ADD COLUMN IF NOT EXISTS late_policy VARCHAR(32) NOT NULL
        DEFAULT 'ALLOW_LATE_WITH_TAG'
        CONSTRAINT chk_cases_late_policy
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
    reminder_window VARCHAR(16) NOT NULL
        CONSTRAINT chk_notification_deliveries_window
        CHECK (reminder_window IN ('24H', '2H')),
    channel         VARCHAR(16) NOT NULL
        CONSTRAINT chk_notification_deliveries_channel
        CHECK (channel IN ('IN_APP', 'EMAIL')),
    delivered_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_notification_delivery_once
        UNIQUE (case_id, user_id, reminder_window, channel)
);
