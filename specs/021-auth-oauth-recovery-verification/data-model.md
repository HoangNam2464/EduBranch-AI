# Phase 1 Data Model & Migration V11: Auth, OAuth, Sessions, Password Reset & Lecturer Verification (`SLICE-03 / Spec 021`)

**Date**: `2026-12-06` | **Migration File**: `backend/migrations/V11__auth_verification_oauth_and_recovery.sql` *(tiếp nối tuần tự ngay sau `V10` của `Spec 020`)*

---

## 1. Mở rộng Bảng `users` (`A1, A2, A5`)

- `ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;` *(cho phép tài khoản tạo mới qua Google/Microsoft OAuth không cần mật khẩu ban đầu; `AuthService.login` bằng mật khẩu kiểm tra `password_hash IS NOT NULL` trước `bcrypt.compare`)*.
- Thêm các cột:
  - `student_code VARCHAR(64) NULL` (`A5` — Mã số sinh viên).
  - `department VARCHAR(255) NULL` (`A5` — Khoa / Bộ môn giảng viên hoặc sinh viên).
  - `lecturer_verification_status VARCHAR(24) NOT NULL DEFAULT 'NOT_APPLICABLE' CHECK (lecturer_verification_status IN ('NOT_APPLICABLE', 'PENDING', 'VERIFIED', 'REJECTED'))`.
  - `lecturer_verified_at TIMESTAMPTZ NULL`.
  - `lecturer_verified_by UUID NULL REFERENCES users(id) ON DELETE SET NULL`.
- Backfill an toàn cho dữ liệu hiện có:
  - `UPDATE users SET lecturer_verification_status = 'VERIFIED', lecturer_verified_at = COALESCE(lecturer_verified_at, created_at) WHERE role = 'LECTURER' AND lecturer_verification_status = 'NOT_APPLICABLE';`

---

## 2. Bảng Mới: `auth_sessions` (`#7`, `A7` — `8h` / `30d` & Session Revocation)

```sql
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
    ON auth_sessions (user_id) WHERE revoked_at IS NULL;
```

---

## 3. Bảng Mới: `user_oauth_accounts` & `oauth_link_verifications` (`#4, #5`, `A2–A4`)

```sql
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

CREATE TABLE IF NOT EXISTS oauth_link_verifications (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider           VARCHAR(32) NOT NULL CHECK (provider IN ('GOOGLE', 'MICROSOFT')),
    provider_subject   VARCHAR(255) NOT NULL,
    provider_email     VARCHAR(255) NOT NULL,
    ticket_hash        VARCHAR(64) NOT NULL UNIQUE,
    email_token_hash   VARCHAR(64) UNIQUE,
    expires_at         TIMESTAMPTZ NOT NULL,
    consumed_at        TIMESTAMPTZ NULL,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 4. Bảng Mới: `password_reset_tokens` (`#6`, `A6`)

```sql
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(64) NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_password_reset_user
    ON password_reset_tokens (user_id) WHERE consumed_at IS NULL;
```
