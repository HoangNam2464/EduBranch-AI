# Phase 1 API & UI Contracts: `SLICE-03 / Spec 021`

**Date**: `2026-12-06` | **Spec**: [spec.md](../spec.md)

---

## 1. Auth, Session & Profile Endpoints (`/api/v1/auth/*` & `/api/v1/users/me`)

1. **`POST /api/v1/auth/register`**:
   - Body: `{ email, password, fullName, role: 'STUDENT' | 'LECTURER', studentCode?: string, department?: string }` (`studentCode` bắt buộc khi `role === 'STUDENT'`; `department` bắt buộc khi `role === 'LECTURER'`).
   - Response `201`: `{ accessToken, tokenType, expiresIn: 28800, user: { id, email, fullName, role, studentCode, department, lecturerVerificationStatus } }` (`'PENDING'` cho `LECTURER` mới, `'NOT_APPLICABLE'` cho `STUDENT`).
2. **`POST /api/v1/auth/login`**:
   - Body: `{ email, password, rememberMe?: boolean }` (`rememberMe = false` → `expiresIn: 28800`; `rememberMe = true` → `expiresIn: 2592000`).
   - Chỉ nhận email Student và Lecturer. Từ chối tài khoản Admin.
   - Admin dùng riêng **`POST /api/v1/auth/admin/login`** với `{ username: "admin", password, rememberMe?: boolean }`. Cùng giới hạn tần suất và thời hạn phiên như đăng nhập bằng email.
3. **`POST /api/v1/auth/logout`** *(Protected JWT)*:
   - Thu hồi `auth_sessions` hiện tại (`revoked_at = NOW()`), trả `200 { status: "SUCCESS" }`.
4. **`POST /api/v1/auth/forgot-password`** *(Public + Rate Limited)*:
   - Body: `{ email }` → luôn trả `200 { status: "SUCCESS", data: { accepted: true } }`; nếu tài khoản hoạt động tồn tại thì gửi email chứa `/reset-password?token=<rawToken>`.
5. **`POST /api/v1/auth/reset-password`** *(Public + Rate Limited)*:
   - Body: `{ token, newPassword }` → xác thực `SHA-256(token)` còn hạn & chưa dùng, cập nhật BCrypt hash, thu hồi toàn bộ `auth_sessions` của user, trả `200`.

---

## 2. Google & Microsoft OAuth 2.0 / OIDC Endpoints

1. **`GET /api/v1/auth/oauth/:provider/authorize`** (`provider ∈ {'google', 'microsoft'}`):
   - Trả URL chuyển hướng OAuth PKCE/state hợp lệ (hoặc `503` nếu provider chưa cấu hình Client ID).
2. **`POST /api/v1/auth/oauth/:provider/exchange`**:
   - Body: `{ code, redirectUri, rememberMe?: boolean }` (hoặc `idToken` đã ký chuẩn từ provider).
   - Trả 1 trong 3 kết quả:
     - `AUTHENTICATED`: `{ outcome: "AUTHENTICATED", accessToken, expiresIn, user }`
     - `ONBOARDING_REQUIRED`: `{ outcome: "ONBOARDING_REQUIRED", onboardingToken, profile: { email, fullName } }`
     - `LINK_VERIFICATION_REQUIRED`: `{ outcome: "LINK_VERIFICATION_REQUIRED", linkTicket, maskedEmail, methods: ["PASSWORD", "EMAIL"] }`
3. **`POST /api/v1/auth/oauth/complete-onboarding`**:
   - Body: `{ onboardingToken, role: 'STUDENT' | 'LECTURER', fullName, studentCode?, department?, rememberMe? }` → tạo `users` + `user_oauth_accounts` + `auth_sessions`.
4. **`POST /api/v1/auth/oauth/verify-link-password`** & **`POST /api/v1/auth/oauth/request-link-email`** / **`POST /api/v1/auth/oauth/confirm-link-email`**:
   - Xác minh quyền sở hữu tài khoản trùng email theo đúng `A4` trước khi chèn `user_oauth_accounts` và cấp phiên.

---

## 3. Admin Lecturer Verification Endpoint (`10.3`)

- **`PATCH /api/v1/admin/users/:id/lecturer-verification`** (`@Roles('ADMIN')`):
  - Body: `{ status: 'VERIFIED' | 'REJECTED', note?: string }`.
  - Cập nhật `lecturer_verification_status`, `lecturer_verified_at`, `lecturer_verified_by` và ghi `audit_events` (`LECTURER_VERIFIED` / `LECTURER_REJECTED`).
