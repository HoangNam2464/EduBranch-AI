# Phase 0 Technical Research: `SLICE-03 / Spec 021` (Auth, Google/MS OAuth, Password Reset, Session Revocation & Lecturer Verification)

**Date**: `2026-12-06` | **Spec**: [spec.md](spec.md) | **Candidate ADR Sections**: [ADR-003 §2.4 & §2.5](../../docs/architecture/ADR-003-FULL-COMPLETION-EXTENSIONS.md) *(trình PO phê duyệt cùng cổng `G7` của `Spec 021`)*

---

## R1. OAuth 2.0 / OIDC Verification & Anti-Hijacking Link Flow (`#4, #5`, `A2–A4`)
- **Decision**:
  - Sử dụng `google-auth-library` (xác minh chữ ký Google ID Token / đổi Authorization Code) và `jose` (xác minh chữ ký JWKS chuẩn của Microsoft Entra v2.0 tại `https://login.microsoftonline.com/common/discovery/v2.0/keys`, kiểm tra `iss`, `aud`, `exp`, `email` cho cả tài khoản Microsoft cá nhân `9188040d-6c67-4c5b-b112-36a304b66dad` lẫn tổ chức theo `A3`).
  - Bảng `user_oauth_accounts (id, user_id, provider, provider_subject, provider_email, created_at)` với `UNIQUE (provider, provider_subject)` và `UNIQUE (user_id, provider)`.
  - **Ba nhánh kết quả khi callback OIDC hợp lệ**:
    1. Đã có dòng khớp `(provider, provider_subject)` → đăng nhập thẳng, tạo dòng `auth_sessions` và trả JWT.
    2. Chưa có `(provider, provider_subject)` VÀ `email` chưa tồn tại trong `users` → trả `{ status: "REGISTRATION_COMPLETION_REQUIRED", onboardingToken }` (JWT ngắn hạn `10 phút` ký bằng khóa nội bộ mang `{ provider, sub, email, name }`) để người dùng chọn `STUDENT` (nhập `studentCode`) hoặc `LECTURER` (chọn `department`) trên màn hoàn tất đăng ký OAuth (`A2, A5`).
    3. Chưa có `(provider, provider_subject)` NHƯNG `email` **đã tồn tại** trong `users` → **tuyệt đối không tự động liên kết** (`A4`). Tạo bản ghi tạm `oauth_link_verifications` (`15 phút`) và trả `{ status: "LINK_VERIFICATION_REQUIRED", linkTicket, hasPassword: Boolean(user.password_hash), maskedEmail }`. Người dùng xác minh bằng mật khẩu hiện tại (`POST /auth/oauth/verify-link-password`) HOẶC yêu cầu gửi liên kết xác nhận một lần vào chính email đó (`POST /auth/oauth/send-link-email` → `POST /auth/oauth/confirm-link-email`).

## R2. Transactional Email (`nodemailer` + Mailpit) & Password Reset (`#6`, `A6`)
- **Decision**:
  - Tạo `MailModule` dùng chung tại `backend/src/common/mail/` sử dụng `nodemailer` (phục vụ cả `Spec 021` đặt lại mật khẩu / xác minh gộp OAuth và `Spec 025` nhắc hạn nộp bài).
  - Bổ sung dịch vụ `axllent/mailpit:latest` vào `docker-compose.dev.yml` (cổng SMTP nội bộ `1025`, Web/REST API kiểm tra thư `127.0.0.1:8025` cho Browser QA & E2E test đọc liên kết thật trong hộp thư mà không phát tán email rác ra ngoài).
  - Token đặt lại mật khẩu sinh bằng `randomBytes(32).toString('hex')`, chỉ lưu `SHA-256(token)` vào `password_reset_tokens` (`expires_at = NOW() + INTERVAL '30 minutes'`, `consumed_at TIMESTAMPTZ NULL`). Khi đặt lại mật khẩu thành công: cập nhật `password_hash` (cho phép cả tài khoản OAuth trước đó `password_hash IS NULL` thiết lập mật khẩu lần đầu!), đánh dấu `consumed_at = NOW()` và chạy `UPDATE auth_sessions SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL`.

## R3. `Remember Me` (`8h` / `30d`) & Stateful Session Revocation (`#7`, `A7`)
- **Decision**:
  - Tạo bảng `auth_sessions (id UUID PK, user_id UUID FK, remember_me BOOLEAN, user_agent TEXT, ip_address VARCHAR(64), expires_at TIMESTAMPTZ, revoked_at TIMESTAMPTZ NULL, created_at TIMESTAMPTZ)`.
  - Khi đăng nhập (mật khẩu hoặc OAuth): chèn dòng `auth_sessions` với `expires_at = NOW() + (rememberMe ? INTERVAL '30 days' : INTERVAL '8 hours')`, nhúng `sid: sessionId` vào JWT payload và ký với cùng `expiresIn` (`28800`s vs `2592000`s).
  - Trong `AuthService.validateToken(payload)`: nếu có `payload.sid`, truy vấn kết hợp `users u JOIN auth_sessions s ON s.id = $2 AND s.user_id = u.id` kiểm tra `u.is_active = TRUE AND s.revoked_at IS NULL AND s.expires_at > NOW()`.
  - Trên Frontend (`authStore.ts` & `apiClient.ts`): khi `rememberMe = true` lưu phiên vào `localStorage`; khi `rememberMe = false` lưu vào `sessionStorage` (đóng toàn bộ trình duyệt tự xóa phiên ngắn hạn, tải lại tab `F5` vẫn giữ phiên mượt mà!).

## R4. Cổng Chờ Admin Xác minh Giảng viên (`A1` / `OPD-008`)
- **Decision**:
  - Thêm `lecturer_verification_status VARCHAR(24) NOT NULL DEFAULT 'VERIFIED' CHECK (lecturer_verification_status IN ('NOT_APPLICABLE', 'PENDING', 'VERIFIED', 'REJECTED'))` và `lecturer_verified_at TIMESTAMPTZ NULL`, `lecturer_verified_by UUID NULL REFERENCES users(id)` trên bảng `users` (`password_hash` chuyển sang `NULLABLE` để hỗ trợ tài khoản thuần OAuth).
  - Trong `V11`: đặt `'NOT_APPLICABLE'` cho `STUDENT`/`ADMIN`, giữ `'VERIFIED'` cho toàn bộ `LECTURER` đã có trước `V11`. Mọi `LECTURER` đăng ký mới từ `V11` đều nhận `'PENDING'`.
  - Tạo `RolesGuard` / `VerifiedLecturerGuard` kiểm tra tự động: mọi route gắn `@Roles('LECTURER')` (trừ `/auth/me`, `/auth/logout`, `/users/me`) bắt buộc `user.lecturerVerificationStatus === 'VERIFIED'`, nếu không trả `403 ForbiddenException({ code: 'LECTURER_NOT_VERIFIED' })`.
  - Trên Frontend: `LecturerLayout` / `PrivateRoute` kiểm tra nếu `user.role === 'LECTURER' && user.lecturerVerificationStatus !== 'VERIFIED'` thì điều hướng thẳng về `/lecturer/pending-verification`; khi đã `'VERIFIED'` thì `ROLE_HOME.LECTURER = '/lecturer/dashboard'` (`E1`).
