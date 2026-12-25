# Tasks: `SLICE-03 / Spec 021` — Auth, Google/Microsoft OAuth, Password Recovery, `Remember Me` & Lecturer Verification

**Prerequisites**: `G0–G6` completed (`Analyze PASS`). **Requires explicit `G7 Authorization` (including `ADR-003 §2.4–§2.5` approval) before executing product code.**

---

## Phase 1: Migration V11, Mailpit Dev Stack & Shared Mail Infrastructure

- [x] T001 Create `backend/migrations/V11__auth_verification_oauth_and_recovery.sql` (nullable `password_hash`, `student_code`, `department`, `lecturer_verification_status` with `'VERIFIED'` backfill for existing lecturers, `auth_sessions`, `user_oauth_accounts`, `oauth_link_verifications`, `password_reset_tokens`) and sync `docs/database/DATA-MODEL.md` & `.agents/rules/feature-authentication.md`
- [x] T002 [P] Add `nodemailer`, `google-auth-library`, and `jose` in `backend/package.json` (+ `package-lock.json`), configure OAuth & SMTP variables in `.env.example`, `docker-compose.yml`, `docker-compose.dev.yml` (adding `axllent/mailpit`), and `backend/src/common/config/env.validation.ts`, and update `ADR-003 §2.4–§2.5` status once approved
- [x] T003 Implement `MailModule` and `MailService` (`backend/src/common/mail/mail.module.ts`, `mail.service.ts`, `mail.service.spec.ts`) and register in `backend/src/app.module.ts`

## Phase 2: Foundational Session Management (`Remember Me` `8h`/`30d` & Revocation — `US2`)

- [x] T004 Update `backend/src/modules/auth/auth.types.ts`, `dto/login.dto.ts`, `auth.service.ts`, and `auth.controller.ts` to create `auth_sessions` (`8h` vs `30d`), embed `sid` in JWT, validate active session on every request, revoke sessions on `POST /auth/logout` and Admin account lock (`admin.service.ts`), and add unit tests in `auth.service.spec.ts`
- [x] T005 [P] Update `frontend/src/stores/authStore.ts` (+ `authStore.spec.ts`), `frontend/src/services/authService.ts`, and `frontend/src/pages/auth/LoginPage.tsx` to persist `rememberMe = true` in `localStorage` and `rememberMe = false` in `sessionStorage`, and call `POST /auth/logout` on sign-out

## Phase 3: User Story 1 — Google & Microsoft OAuth + Anti-Hijacking Link Verification (`#4, #5`, `A2–A4`)

- [x] T006 Implement `OAuthService` (`backend/src/modules/auth/oauth.service.ts`, `dto/oauth.dto.ts`, `auth.module.ts`) verifying Google & Microsoft (`common` tenant) OIDC tokens, handling `AUTHENTICATED`, `ONBOARDING_REQUIRED` (`A2`), and `LINK_VERIFICATION_REQUIRED` (`A4` via password OR one-time email confirmation link), and expose routes in `auth.controller.ts`
- [x] T007 [P] Write unit tests for Google/Microsoft OIDC verification, role onboarding, and email collision anti-hijacking in `backend/src/modules/auth/oauth.service.spec.ts`
- [x] T008 Build `frontend/src/pages/auth/OAuthCallbackPage.tsx` (role selection + `studentCode`/`department` onboarding & `A4` password/email link verification UI) and wire Google/Microsoft buttons in `LoginPage.tsx`, `RegisterPage.tsx`, `paths.ts`, and `AppRoutes.tsx`

## Phase 4: User Story 2 — Forgot & Reset Password via Email (`#6`, `A6`)

- [x] T009 Implement `forgotPassword` and `resetPassword` (`SHA-256` single-use `30m` token, anti-enumeration response, BCrypt `12` rounds, full session revocation) in `backend/src/modules/auth/auth.service.ts`, `dto/password-recovery.dto.ts`, and `auth.controller.ts` (+ unit tests in `auth.service.spec.ts`)
- [x] T010 Wire `frontend/src/pages/auth/ForgotPasswordPage.tsx` and `frontend/src/pages/auth/ResetPasswordPage.tsx` (`08` — `483:20016..22430`) to the real password recovery endpoints with full loading, success, and expired-token states

## Phase 5: User Story 3 — Lecturer Admin Verification Gate, Student Code/Department & Navigation Fixes (`A1, A5, E1, RUN-06, UI-ADM-01`)

- [x] T011 Enforce `lecturer_verification_status === 'VERIFIED'` in `backend/src/modules/auth/guards/roles.guard.ts` (+ `roles.guard.spec.ts`, returning `403 LECTURER_NOT_VERIFIED` on all Lecturer business endpoints), widen `audit_events` types (`V11`, `backend/src/common/audit/audit.types.ts`, `backend/src/modules/admin/admin-format.ts`), and add `PATCH /api/v1/admin/users/:id/lecturer-verification` in `backend/src/modules/admin/{admin.controller.ts, admin.service.ts, dto/admin-query.dto.ts}` (+ `admin.service.spec.ts`)
- [x] T012 [P] Persist and return `student_code` & `department` in `backend/src/modules/auth/dto/register.dto.ts`, `auth.service.ts`, and `backend/src/modules/user/{dto/update-profile.dto.ts, user.service.ts, user.service.spec.ts}` (and align `[AUTH-05]` payload in `backend/test/auth-matrix.spec.ts`)
- [x] T013 Create `frontend/src/pages/auth/LecturerPendingVerificationPage.tsx` (`A1`), add Admin lecturer verification controls on `frontend/src/pages/admin/AdminUsersPage.tsx` (`10.3` + `adminService.ts` + `adminLogLabels.ts`), and wire `ROLE_HOME.LECTURER = '/lecturer/dashboard'` (`E1` in `paths.ts`, `paths.spec.ts`, `navigation.spec.ts`), unauthenticated `/admin/*` -> `/admin/login` (`RUN-06` in `guards.ts` + `guards.spec.ts` + `PrivateRoute.tsx`), and Admin logout -> `/admin/login` (`UI-ADM-01` in `Sidebar.tsx`)
- [x] T014 Update `frontend/src/pages/auth/RegisterPage.tsx` (`FE-A02`), `frontend/src/pages/profile/ProfileEditPage.tsx`, `frontend/src/types/index.ts`, `frontend/src/services/{userService.ts, mappers/user.ts}`, add unit/SSR coverage in `frontend/src/pages/auth/authPage.spec.ts`, and localize all 29 Faculty options + new Auth/OAuth/Recovery/Verification/Audit keys in `vi.json`, `en.json`, and `docs/l10n/shared-copy-review.md` (`PROPOSED`)

## Phase 6: PostgreSQL 16 + Mailpit E2E & Live Browser Verification

- [x] T015 Extend `backend/test/migration.integration.e2e-spec.ts` for `V11` and create fail-closed PG16 HTTP E2E suite `backend/test/auth-oauth-recovery.integration.e2e-spec.ts` covering `A1..A7`, session revocation, password reset, OAuth email collision, and `studentCode`/`department`
- [x] T016 Run Backend `lint`/`build`/`unit`/`test:e2e`, Frontend `lint`/`test`/`build`, `l10n-approval-check.mjs --strict`, rebuild Docker + Mailpit, and hand off to `spec-independent-reviewer` (`QG2`) & Chrome `browser` QA (`QG3`)
