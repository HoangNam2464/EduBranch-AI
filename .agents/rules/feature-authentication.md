---
description: Rules for authentication and authorization implementation in EduBranch-AI.
trigger: model_decision
---

# Feature Rules: Authentication & Role Management

## Scope
Backend Gateway (NestJS `backend/`) — `auth/` and `user/` modules.
Frontend — `pages/auth/` (`LoginPage.tsx`, `RegisterPage.tsx`, `ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx`, `OAuthCallbackPage.tsx`, `LecturerPendingVerificationPage.tsx`, `AdminLoginPage.tsx`).

## Included
- User registration (`email`, `password`, `fullName`, `role`: `LECTURER | STUDENT`, plus mandatory `studentCode` for `STUDENT` and `department` for `LECTURER` per `OPT-D A5` / `Spec 021`)
- Self-registered `LECTURER` accounts start with `lecturer_verification_status = 'PENDING'` (`A1` / `OPD-008`), are routed to `/lecturer/pending-verification`, and are blocked with `403 LECTURER_NOT_VERIFIED` across Lecturer business endpoints until verified by an `ADMIN` on `10.3` (`PATCH /api/v1/admin/users/:id/lecturer-verification`). Existing pre-V11 lecturers remain `VERIFIED`
- Login with email/password + `Remember Me` (`8h` / `sessionStorage` when unchecked vs `30d` / `localStorage` when checked, backed by `auth_sessions` and `sid` claim with immediate server-side revocation on `POST /api/v1/auth/logout`, password reset, and Admin account lock — `OPT-D A7`)
- Forgot & Reset Password via single-use `SHA-256` email link (`30m` TTL, anti-enumeration response on `POST /api/v1/auth/forgot-password`, BCrypt `12` rounds + full session revocation on `POST /api/v1/auth/reset-password` — `OPT-D A6`)
- Role-based access control (RBAC): `LECTURER`, `STUDENT` and `ADMIN` roles (`ADMIN` added to MVP by PO decision 2026-11-12, `OPD-015` option B; admin login `/admin/login` without public registration or social buttons; unauthenticated `/admin/*` and Admin logout always redirect to `/admin/login` per `RUN-06` & `UI-ADM-01`; `ROLE_HOME.LECTURER = '/lecturer/dashboard'` per `E1`)
- Admin account lock/unlock via `users.is_active` (`BE-032` merged via PR #80; login rejects locked accounts, issued tokens fail validation, and active `auth_sessions` are revoked immediately)
- Sign in / sign up with Google and Microsoft (OAuth 2.0 / OpenID Connect, `common` tenant accepting any valid email per `OPT-D A3` / `PSD-09`) on the public login and register pages (`BE-034`, `Spec 021`): first-time users complete role selection (`A2`), and email collisions with existing unlinked accounts NEVER auto-merge — they require ownership verification (`A4`) via current password OR a one-time email confirmation link before linking `user_oauth_accounts`
- Password hashing using BCrypt (`BCRYPT_ROUNDS = 12`; never store plaintext)
- JWT authentication guard, role enforcement guard, and auth rate limiter (`RateLimiterGuard`)

## Excluded
- Social login other than Google and Microsoft (e.g. Facebook, GitHub) — out of scope
- Campus SSO (LDAP / SAML) — out of scope
- Multi-factor authentication — out of scope
- Admin self-registration — admin accounts are provisioned by the system operator, not through the public register form

## Service Owner
Backend Gateway (NestJS `backend/`)

## Constraints
- Passwords MUST be hashed with BCrypt before storage
- JWT secret loaded from environment variable JWT_SECRET — never hardcoded
- Failed login attempts should be logged (without exposing user data)
- Never expose passwordHash or internal user IDs in API responses
- Authorization is enforced server-side — never trust client-provided user ID
- Lecturer can only access their own courses/materials/cases
- Student can only access PUBLISHED cases

## Testing Expectations
- Unit tests for JWT generation/validation
- Integration test for login → token validation flow
- Test that student cannot access lecturer-only endpoints
- Test that unauthorized user receives 401
