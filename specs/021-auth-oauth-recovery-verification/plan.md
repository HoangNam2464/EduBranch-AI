# Implementation Plan: Xác thực Google/Microsoft OAuth, Khôi phục Mật khẩu, `Remember Me` Có Thu hồi Phiên, Admin Xác minh Giảng viên & Hồ sơ Học thuật (SLICE-03 / Spec 021)

**Branch**: `feature/auth-oauth-recovery-verification` | **Date**: `2026-12-06` | **Spec**: [spec.md](spec.md)

## Summary

Gói `BLOCK 03 / SLICE-03` (`Spec 021`) hoàn thiện toàn bộ các yêu cầu xác thực, phiên đăng nhập và hồ sơ học thuật của Phương án D (`#4` Google Login, `#5` Microsoft Login kèm `A2, A3, A4`, `#6` Quên/Đặt lại mật khẩu qua email `A6`, `#7` `Remember Me` `8h`/`30d` kèm thu hồi phiên `A7`, màn chờ Admin xác minh Giảng viên mới khóa toàn bộ quyền nghiệp vụ GV `A1`/`OPD-008`, lưu thật Mã SV & Khoa song ngữ `A5`/`FE-A02`, `ROLE_HOME.LECTURER = '/lecturer/dashboard'` `E1`, và điều hướng `/admin/login` `RUN-06` + `UI-ADM-01`) thông qua Migration tuần tự `V11`.

## Technical Context

**Language/Version**: TypeScript 5.3 / Node.js 20 LTS (`backend/`), TypeScript / React 19 (`frontend/`), SQL PostgreSQL 16 (`backend/migrations/V11`).

**Primary Dependencies**: NestJS 10 + `pg` + `bcrypt` + `@nestjs/jwt`, đề xuất bổ sung `nodemailer` + `@types/nodemailer`, `google-auth-library` và `jose` tại cổng Plan/G7 của `Spec 021` (`ADR-003 §2.4 & §2.5`), cùng `axllent/mailpit` trong `docker-compose.dev.yml` phục vụ kiểm thử hộp thư cục bộ.

**Storage**: PostgreSQL 16 (`V11__auth_verification_oauth_and_recovery.sql`: mở rộng `users`, tạo `auth_sessions`, `user_oauth_accounts`, `oauth_link_verifications`, `password_reset_tokens`).

**Testing**: Jest 29 (`backend` unit + fail-closed PG16 + Mailpit HTTP E2E), Vitest (`frontend`), `l10n-approval-check.mjs --strict`, và Chrome `Browser QA` trên đủ `390px` (auth) & `1024/1280/1440/1920px` (app).

**Constraints**:
- Không sửa `V1..V10`; thực thi `V11` sau khi `V10` (`Spec 020`) đã tích hợp.
- Không tự triển khai mã sản phẩm trước khi PO phê duyệt `ADR-003 §2.4–§2.5` và cấp `G7 Authorization` cho `Spec 021`.
- Cấm tuyệt đối tự động gộp tài khoản trùng email khi chưa xác minh quyền sở hữu (`A4`).

## Constitution Check

| Nguyên tắc Hiến pháp | Đánh giá | Ghi chú Bằng chứng |
|---|---|---|
| **1. Ranh giới dịch vụ (`FND §3`) & Công nghệ mới (`Workflow §4`)** | **PASS (Pending Plan/G7 ADR-003 §2.4–§2.5)** | Toàn bộ xác thực/email thuộc `backend/` (`FND §3`). Ba thư viện nhẹ (`nodemailer`, `google-auth-library`, `jose`) được nêu rõ trong `ADR-003 §2.4–§2.5` chờ PO duyệt cùng `G7`. |
| **2. Không suy diễn quy tắc mở (`AGENTS Rules 5–6`)** | **PASS** | `A1`, `A2`, `A3`, `A4`, `A5`, `A6`, `A7`, `E1` đều đã được PO chốt tường minh (`0` câu hỏi mở). |
| **3. Bảo mật & Phân quyền Cấp Máy chủ (`feature-authentication.md`)** | **PASS** | Mật khẩu băm BCrypt `12` rounds, token reset/link lưu băm `SHA-256`, thu hồi phiên cấp DB (`auth_sessions`), khóa quyền GV chưa xác minh bằng Backend Guard (`403`). |
| **4. Design Authority & Đa ngôn ngữ (`AGENTS Rules 9, 12`, `R01`)** | **PASS** | Khớp các màn Figma `00.3–00.5`, `08` (`483:20016..22430`), `09.1–09.2`, `10.3`; dịch toàn bộ 29 Khoa sang EN (`PROPOSED` trong `shared-copy-review.md`). |
| **5. Quy tắc Nhánh & Cổng Ủy quyền (`FND §7`, `Policy §7`)** | **PASS** | Nhánh chuẩn `feature/auth-oauth-recovery-verification`; dừng sau `G6` chờ `G7`. |

## Source Code File Allowlist (Proposed for `G7` Approval)

```text
# 1. Database Migration, Mailpit Dev Stack & Rules Sync
backend/migrations/V11__auth_verification_oauth_and_recovery.sql         [NEW]
docs/database/DATA-MODEL.md                                              [MODIFY]
docs/architecture/ADR-003-FULL-COMPLETION-EXTENSIONS.md                  [MODIFY — mark §2.4-§2.5 APPROVED on G7]
.agents/rules/feature-authentication.md                                  [MODIFY — sync A1..A7]
.env.example                                                             [MODIFY — OAuth & SMTP env vars]
docker-compose.yml                                                       [MODIFY — pass OAuth & SMTP env vars]
docker-compose.dev.yml                                                   [MODIFY — add mailpit local SMTP/Web service]

# 2. Backend Mail, Auth, OAuth, Session, User & Admin Verification
backend/package.json                                                     [MODIFY — nodemailer, google-auth-library, jose]
backend/package-lock.json                                                [MODIFY]
backend/src/app.module.ts                                                [MODIFY — register MailModule]
backend/src/common/config/env.validation.ts                              [MODIFY — optional OAuth/SMTP validation]
backend/src/common/mail/mail.module.ts                                   [NEW]
backend/src/common/mail/mail.service.ts                                  [NEW]
backend/src/common/mail/mail.service.spec.ts                             [NEW]
backend/src/modules/auth/auth.types.ts                                   [MODIFY — sid, verification status, profile fields]
backend/src/modules/auth/auth.module.ts                                  [MODIFY]
backend/src/modules/auth/auth.controller.ts                              [MODIFY — logout, forgot/reset, OAuth endpoints]
backend/src/modules/auth/auth.service.ts                                 [MODIFY — sessions, Remember Me, password reset, lecturer pending]
backend/src/modules/auth/oauth.service.ts                                [NEW — Google/MS OIDC + A4 link verification]
backend/src/modules/auth/oauth.service.spec.ts                           [NEW]
backend/src/modules/auth/auth.service.spec.ts                            [NEW/MODIFY]
backend/src/modules/auth/dto/register.dto.ts                             [MODIFY — studentCode & department]
backend/src/modules/auth/dto/login.dto.ts                                [MODIFY — rememberMe]
backend/src/modules/auth/dto/password-recovery.dto.ts                    [NEW]
backend/src/modules/auth/dto/oauth.dto.ts                                [NEW]
backend/src/modules/auth/guards/roles.guard.ts                           [MODIFY — block unverified LECTURER with 403]
backend/src/modules/auth/guards/roles.guard.spec.ts                      [NEW/MODIFY]
backend/src/modules/user/dto/update-profile.dto.ts                       [MODIFY — studentCode & department]
backend/src/modules/user/user.service.ts                                 [MODIFY — persist & return studentCode/department]
backend/src/modules/user/user.service.spec.ts                            [NEW/MODIFY]
backend/src/modules/admin/dto/admin-query.dto.ts                         [MODIFY — UpdateLecturerVerificationDto]
backend/src/common/audit/audit.types.ts                                  [MODIFY — LECTURER_VERIFIED & LECTURER_REJECTED]
backend/src/modules/admin/admin-format.ts                                [MODIFY — VI/EN log search labels for lecturer verification]
backend/src/modules/admin/admin.controller.ts                            [MODIFY — PATCH users/:id/lecturer-verification]
backend/src/modules/admin/admin.service.ts                               [MODIFY — list/verify lecturers + revoke sessions on lock]
backend/src/modules/admin/admin.service.spec.ts                          [MODIFY]
backend/test/auth-matrix.spec.ts                                         [MODIFY — align STUDENT /auth/register test payload]
backend/test/migration.integration.e2e-spec.ts                           [MODIFY — V11 verification]
backend/test/auth-oauth-recovery.integration.e2e-spec.ts                 [NEW — PG16 E2E for A1..A7]

# 3. Frontend Auth, OAuth, Password Recovery, Pending Screen, Profile & Admin Guard
frontend/src/types/index.ts                                              [MODIFY]
frontend/src/routes/paths.ts                                             [MODIFY — E1 + /lecturer/pending-verification + /auth/oauth/callback]
frontend/src/routes/paths.spec.ts                                        [MODIFY — align ROLE_HOME.LECTURER = /lecturer/dashboard]
frontend/src/utils/navigation.spec.ts                                    [MODIFY — align LECTURER default redirect = /lecturer/dashboard]
frontend/src/routes/guards.ts                                            [MODIFY — RUN-06 /admin/login + pending lecturer redirect]
frontend/src/routes/guards.spec.ts                                       [NEW/MODIFY]
frontend/src/routes/PrivateRoute.tsx                                     [MODIFY]
frontend/src/routes/AppRoutes.tsx                                        [MODIFY — add OAuthCallbackPage & LecturerPendingVerificationPage]
frontend/src/stores/authStore.ts                                         [MODIFY — localStorage vs sessionStorage for Remember Me]
frontend/src/stores/authStore.spec.ts                                    [MODIFY — dual storage & logout tests]
frontend/src/services/authService.ts                                     [MODIFY — logout, forgot/reset, OAuth methods]
frontend/src/services/userService.ts                                     [MODIFY — studentCode & department]
frontend/src/services/mappers/user.ts                                    [MODIFY]
frontend/src/services/adminService.ts                                    [MODIFY — verifyLecturer]
frontend/src/layouts/shell/Sidebar.tsx                                   [MODIFY — UI-ADM-01 logout redirect to /admin/login for ADMIN]
frontend/src/pages/auth/LoginPage.tsx                                    [MODIFY — wire Remember Me & Google/MS OAuth]
frontend/src/pages/auth/RegisterPage.tsx                                 [MODIFY — FE-A02 send studentCode/department + i18n faculties + OAuth]
frontend/src/pages/auth/ForgotPasswordPage.tsx                           [MODIFY — wire real forgot-password API]
frontend/src/pages/auth/ResetPasswordPage.tsx                            [MODIFY — wire real reset-password API]
frontend/src/pages/auth/OAuthCallbackPage.tsx                            [NEW — handle onboarding & A4 link verification]
frontend/src/pages/auth/LecturerPendingVerificationPage.tsx              [NEW — A1 dedicated pending verification screen]
frontend/src/pages/profile/ProfileEditPage.tsx                           [MODIFY — display/edit studentCode & department]
frontend/src/pages/admin/AdminUsersPage.tsx                              [MODIFY — Lecturer verification filter & approve/reject action]
frontend/src/pages/admin/adminLogLabels.ts                               [MODIFY — LECTURER_VERIFIED & LECTURER_REJECTED labels]
frontend/src/pages/auth/authPage.spec.ts                                 [MODIFY — OAuth, recovery, faculties & pending screen tests]
frontend/src/locales/vi.json                                             [MODIFY]
frontend/src/locales/en.json                                             [MODIFY]
docs/l10n/shared-copy-review.md                                          [MODIFY — PROPOSED keys]
```
