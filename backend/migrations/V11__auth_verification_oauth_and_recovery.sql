-- ==============================================================================
-- V11__auth_verification_oauth_and_recovery.sql
-- BLOCK 03 / SLICE-03 (Spec 021):
--   1. Extend users for OAuth-only accounts (nullable password_hash), academic
--      profile fields (student_code, department — A5), and Lecturer Admin
--      Verification Gate (lecturer_verification_status — A1 / OPD-008) with
--      safe 'VERIFIED' backfill + legacy direct-SQL fixture compatibility trigger.
--   2. Create auth_sessions for Remember Me (8h vs 30d) & stateful revocation (A7).
--   3. Create user_oauth_accounts & oauth_link_verifications for Google/Microsoft
--      OIDC & anti-hijacking email-collision verification (A2, A3, A4).
--   4. Create password_reset_tokens for single-use SHA-256 30m recovery (A6).
--   5. Widen audit_events event_type check for LECTURER_VERIFIED / LECTURER_REJECTED.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Extend users table (A1, A2, A5)
-- ------------------------------------------------------------------------------
ALTER TABLE users
    ALTER COLUMN password_hash DROP NOT NULL;

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS student_code VARCHAR(64) NULL,
    ADD COLUMN IF NOT EXISTS department VARCHAR(255) NULL,
    ADD COLUMN IF NOT EXISTS lecturer_verification_status VARCHAR(24) NOT NULL DEFAULT 'NOT_APPLICABLE',
    ADD COLUMN IF NOT EXISTS lecturer_verified_at TIMESTAMPTZ NULL,
    ADD COLUMN IF NOT EXISTS lecturer_verified_by UUID NULL REFERENCES users(id) ON DELETE SET NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
          FROM pg_constraint
         WHERE conname = 'chk_users_lecturer_verification_status'
           AND conrelid = 'users'::regclass
    ) THEN
        ALTER TABLE users
            ADD CONSTRAINT chk_users_lecturer_verification_status
            CHECK (lecturer_verification_status IN ('NOT_APPLICABLE', 'PENDING', 'VERIFIED', 'REJECTED'));
    END IF;
END $$;

-- Backfill existing pre-V11 lecturers as VERIFIED so active data is uninterrupted (A1)
UPDATE users
   SET lecturer_verification_status = 'VERIFIED',
       lecturer_verified_at = COALESCE(lecturer_verified_at, created_at)
 WHERE role = 'LECTURER'
   AND lecturer_verification_status = 'NOT_APPLICABLE';

-- Compatibility trigger: direct SQL inserts of LECTURER rows omitting
-- lecturer_verification_status default to 'VERIFIED', while AuthService.register
-- and OAuthService.completeOnboarding explicitly insert 'PENDING'.
CREATE OR REPLACE FUNCTION fn_users_default_lecturer_verification()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.role = 'LECTURER'
       AND (NEW.lecturer_verification_status IS NULL OR NEW.lecturer_verification_status = 'NOT_APPLICABLE') THEN
        NEW.lecturer_verification_status := 'VERIFIED';
        NEW.lecturer_verified_at := COALESCE(NEW.lecturer_verified_at, NOW());
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_default_lecturer_verification ON users;
CREATE TRIGGER trg_users_default_lecturer_verification
    BEFORE INSERT ON users
    FOR EACH ROW
    EXECUTE FUNCTION fn_users_default_lecturer_verification();

CREATE INDEX IF NOT EXISTS idx_users_lecturer_verification
    ON users (role, lecturer_verification_status)
    WHERE role = 'LECTURER';

-- ------------------------------------------------------------------------------
-- 2. Stateful Auth Sessions (Remember Me 8h / 30d & Revocation — #7, A7)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS auth_sessions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    remember_me BOOLEAN NOT NULL DEFAULT FALSE,
    ip_address  VARCHAR(64),
    user_agent  VARCHAR(512),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked_at  TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS idx_auth_sessions_user_active
    ON auth_sessions (user_id)
    WHERE revoked_at IS NULL;

-- ------------------------------------------------------------------------------
-- 3. OAuth 2.0 / OIDC Accounts & Anti-Hijacking Link Verifications (#4, #5, A2–A4)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_oauth_accounts (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider         VARCHAR(32) NOT NULL CHECK (provider IN ('GOOGLE', 'MICROSOFT')),
    provider_subject VARCHAR(255) NOT NULL,
    provider_email   VARCHAR(255) NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_oauth_provider_subject UNIQUE (provider, provider_subject),
    CONSTRAINT uq_oauth_user_provider UNIQUE (user_id, provider)
);

CREATE INDEX IF NOT EXISTS idx_user_oauth_accounts_user_id
    ON user_oauth_accounts (user_id);

CREATE TABLE IF NOT EXISTS oauth_link_verifications (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider         VARCHAR(32) NOT NULL CHECK (provider IN ('GOOGLE', 'MICROSOFT')),
    provider_subject VARCHAR(255) NOT NULL,
    provider_email   VARCHAR(255) NOT NULL,
    ticket_hash      VARCHAR(64) NOT NULL UNIQUE,
    email_token_hash VARCHAR(64) UNIQUE,
    expires_at       TIMESTAMPTZ NOT NULL,
    consumed_at      TIMESTAMPTZ NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_oauth_link_verifications_user_id
    ON oauth_link_verifications (user_id)
    WHERE consumed_at IS NULL;

-- ------------------------------------------------------------------------------
-- 4. Single-Use SHA-256 Password Reset Tokens (#6, A6)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(64) NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_password_reset_user
    ON password_reset_tokens (user_id)
    WHERE consumed_at IS NULL;

-- ------------------------------------------------------------------------------
-- 5. Widen audit_events event_type check for Lecturer Verification (Contract §3)
-- ------------------------------------------------------------------------------
ALTER TABLE audit_events
    DROP CONSTRAINT IF EXISTS audit_events_event_type_check;

ALTER TABLE audit_events
    ADD CONSTRAINT audit_events_event_type_check CHECK (
        event_type IN (
            'LOGIN_SUCCEEDED',
            'LOGIN_FAILED',
            'USER_LOCKED',
            'USER_UNLOCKED',
            'USER_ROLE_CHANGED',
            'LECTURER_VERIFIED',
            'LECTURER_REJECTED',
            'CASE_GENERATED',
            'CASE_GENERATION_FAILED',
            'CASE_STATUS_CHANGED',
            'MATERIAL_UPLOADED',
            'SETTINGS_UPDATED'
        )
    );
