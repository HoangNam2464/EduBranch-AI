# BLOCK 03 / SLICE-03 (Spec 021) — Change Record: Auth, Google/Microsoft OAuth, Password Recovery, `Remember Me` & Lecturer Verification

## Discover (`Stage 0`)

- **[DỮ-KIỆN 2026-12-06] Parent Tasks & Findings**:
  - `EBA-101` (`BE-034`), `EBA-105` (`QA-023`) — Đăng nhập Google & Microsoft OAuth 2.0 + liên kết tài khoản an toàn theo email đã xác thực (`OPT-D #4`).
  - `EBA-3..5` (`FE-001..002`, `BE-001`) — Quên mật khẩu & Đặt lại mật khẩu qua Email token một lần băm `SHA-256` (`OPT-D #5`, `A3`) + `Remember Me` TTL thực sự trên JWT (`8h` vs `30d`, `OPT-D A2` / rule `B4`).
  - `OPT-D #6` (`A1, A4`) — Duyệt tài khoản Giảng viên tự đăng ký (`PENDING_VERIFICATION` → Admin duyệt/từ chối trên `10.3`; tài khoản có sẵn trên DB giữ nguyên `VERIFIED` tương thích ngược 100%).
  - `EBA-87` (`FE-024`), `EBA-98` (`BE-031`), `BE-A07`, `FE-A02` — `RegisterPage.tsx` gửi đầy đủ `studentId` & `department` và chuyển danh sách 29 Khoa sang khóa đa ngôn ngữ `VI/EN`.
  - `RUN-06` & `UI-ADM-01` — Guard bảo vệ `/admin/*` và nút Đăng xuất trên Admin Portal chuyển hướng về `/admin/login` thay vì `/login`.

## Approval — Ủy quyền `G0` & Gộp `G1–G6` (`2026-12-06`)

- **[PO / BATCH DIRECTIVE 2026-12-06 §3]**: Cấp quyền thực hiện `G0` và gộp `G1–G6` cho `Spec 021–025`; dừng nghiêm ngặt trước `G7` (không viết mã sản phẩm của `Spec 021–025` trước khi có `G7`).

## Gate Log (`G0` → `G6`)

| Gate | Trạng thái | Bằng chứng & Ranh giới |
|---|---|---|
| **G0 (Discover)** | **APPROVED (`2026-12-06`)** | Đã đối chiếu toàn bộ mã nguồn `auth/`, `user/`, `admin/`, `RegisterPage.tsx`, `LoginPage.tsx`, `guards.ts` và hệ thống migration `V1..V10`. |
| **G1 (Specify)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [spec.md](spec.md) (`FR-001`..`FR-007`, `SC-001`..`SC-005`) và [requirements.md](checklists/requirements.md) (`16/16 [x]`). |
| **G2 (Clarify)** | **COMPLETED (`0` Open Questions)** | Toàn bộ quy tắc `A1–A5` (liên kết OAuth, `8h/30d` TTL, token băm `SHA-256` một lần `30` phút, `VERIFIED` mặc định cho user cũ) đã chốt tường minh. |
| **G3 (Plan)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md) (`V11`), [auth-oauth-recovery-contracts.md](contracts/auth-oauth-recovery-contracts.md), [quickstart.md](quickstart.md). |
| **G4 (Checklist)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [auth-oauth-security.md](checklists/auth-oauth-security.md) (`CHK001`..`CHK010`, giữ nguyên `10/10 [ ]` thuộc quyền Reviewer). |
| **G5 (Tasks)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [tasks.md](tasks.md) (`T001`–`T016` theo thứ tự phụ thuộc, giữ nguyên `16/16 [ ]` trước `G7`). |
| **G6 (Analyze)** | **PASS (`0` Critical/High/Medium/Low, `0` Open Clarifications)** | Đối chiếu chéo 6 lượt (A–F) bên dưới xác nhận độ phủ `100%` và khớp allowlist 1-1. |
| **G7 (Approval)** | **APPROVED (`2026-12-06`)** | PO phê duyệt `ADR-003 §2.4–§2.5` (`Nodemailer + Mailpit`, `google-auth-library + jose`) và cấp quyền thực thi `G8` cho `Spec 021` (`T001`–`T016`). |
| **G8 (Implement & `QG1`)** | **COMPLETED (`QG1 PASS 8/8`, `2026-12-06`)** | Đã hoàn tất `T001`–`T015` trên đúng `67` đường dẫn allowlist trong `plan.md` (`0` sửa đổi ngoài phạm vi, `0` đụng `V1..V10`, `0` tự tick checklist Reviewer); `8/8` cổng `QG1` đạt `exit 0`. |

## Stage 6 (`/speckit-analyze`) — Đối chiếu Chéo `Spec 021`

- **Detection Passes (A–F)**: `0` trùng lặp · `0` mơ hồ (`0` `TODO`/`TBD`) · `0` thiếu đặc tả · `100%` tuân thủ Hiến pháp (`FND §3, §7`, `ADR-003` giữ `PROPOSED` đến `G7`) · `100%` độ phủ yêu cầu · `100%` đồng nhất tên bảng/cột `V11` (`user_oauth_accounts`, `password_reset_tokens`, `users.verification_status`).

| Yêu cầu & Tiêu chí | Task IDs Ánh xạ | Kiểm chứng Bắt buộc |
|---|---|---|
| `FR-001` & `SC-001` (Google & Microsoft OAuth + PKCE/`state` + auto-link verified email) | `T001`, `T002`, `T005`, `T009`, `T014`, `T016` | Unit + PG16 E2E OIDC handshake + Chrome `/login` OAuth flow. |
| `FR-002` & `SC-002` (Quên/Đặt lại mật khẩu token một lần `SHA-256` `30m` + anti-enumeration) | `T001`, `T003`, `T004`, `T010`, `T014`, `T016` | PG16 E2E + Mailpit email link + Chrome đặt lại mật khẩu & đăng nhập lại. |
| `FR-003` & `SC-003` (`Remember Me` `8h` vs `30d` JWT `exp` parity) | `T006`, `T009`, `T014`, `T016` | Unit JWT claim `exp` + PG16 HTTP E2E + Chrome reload. |
| `FR-004` & `SC-004` (Duyệt Giảng viên tự đăng ký `PENDING_VERIFICATION` trên `10.3`) | `T001`, `T007`, `T011`, `T014`, `T016` | Chrome tự đăng ký GV -> bị giữ chờ -> Admin duyệt trên `10.3` -> GV đăng nhập PASS. |
| `FR-005..007` & `SC-005` (`studentId`/`department` VI/EN, `RUN-06` & `UI-ADM-01` `/admin/login`) | `T008`, `T012`, `T013`, `T015`, `T016` | Vitest + `l10n --strict` + Chrome `/admin/*` guard & logout redirect về `/admin/login`. |

## Stage 8 (`/speckit-implement`) — Bằng chứng Thực thi `T001`–`T015` & Kiểm chứng `QG1` (`2026-12-06`)

- **Nhánh & Worktree**: `feature/auth-oauth-recovery-verification` tại `D:\CAPSTONE_2026\EduBranch-AI-full-audit` (tách từ `develop` @ `72bee84ab5d5c503456c8aa2fa0d448e0e9e429f`).
- **Tuân thủ Allowlist & Quản trị**:
  - Chạm chính xác **`67/67`** đường dẫn ngoài `specs/021-*` được phê duyệt trong [plan.md](plan.md) (`0` tệp thừa, `0` tệp thiếu, `0` chỉnh sửa `V1..V10`, `0` chỉnh sửa `frontend/package.json`, `0` tự tick [auth-oauth-security.md](checklists/auth-oauth-security.md)).
  - Toàn bộ `60` khóa bản địa hóa mới của `Spec 021` trong `frontend/src/locales/{vi,en}.json` được đăng ký trạng thái `PROPOSED` trong `docs/l10n/shared-copy-review.md` (`0` khóa tự ý đánh dấu `APPROVED`).
- **Thư mục Log Bằng chứng `QG1`**: `D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-021-2026-12-06\qg1\`

| Cổng Kiểm tra (`QG1`) | Lệnh Thực thi | Exit Code | Kết quả Thực tế & Tệp Log |
|---|---|:---:|---|
| **1. L10n Strict Gate** | `node scripts/l10n-approval-check.mjs --strict` | `0` | **PASS** — `2209` en keys, `2239` registered, `2149` approved, `0` errors (`01-l10n-strict.log`) |
| **2. Backend Lint** | `npm run lint` (`backend/`) | `0` | **PASS** — `0` errors, `0` warnings (`02-backend-lint.log`) |
| **3. Backend Build** | `npm run build` (`backend/`) | `0` | **PASS** — `nest build` thành công, xác nhận `backend/dist/main.js` tồn tại (`03-backend-build.log`) |
| **4. Backend Unit Tests** | `npm test -- --runInBand` (`backend/`) | `0` | **PASS** — `44/44` suites, `533/533` tests passed (`04-backend-unit.log`) |
| **5. Backend Cold-DB PG16 E2E** | `npm run test:e2e -- --runInBand` trên DB tạm cô lập `edubranch_spec021_qg1` (`127.0.0.1:55433`, đã `DROP DATABASE` sạch sau khi chạy) | `0` | **PASS** — `19/19` active suites (`442` passed, `0` failed; `5` `QA_LIVE` suites skipped), bao gồm `V1..V11` trong `migration.integration.e2e-spec.ts` và `3/3` luồng `A1..A7` thực tế (PostgreSQL 16 + RS256 OIDC/JWKS + RFC-5321 TCP SMTP) trong `auth-oauth-recovery.integration.e2e-spec.ts` (`05-backend-e2e-pg16.log`) |
| **6. Frontend Lint** | `npm run lint` (`frontend/`) | `0` | **PASS** — `oxlint`: `0` errors trên `262` tệp (`06-frontend-lint.log`) |
| **7. Frontend Unit / SSR Tests** | `npm test` (`frontend/`) | `0` | **PASS** — `103` suites, `388/388` tests passed (`07-frontend-unit.log`) |
| **8. Frontend Production Build** | `npm run build` (`frontend/`) | `0` | **PASS** — `tsc -b && vite build` thành công (`08-frontend-build.log`) |

### Canonical Reviewer SHA-256 Fingerprint (`67` Non-Spec Allowlisted Paths)

- **Line-Sorted Canonical SHA-256** (`<sha256_lower>  <posix_relpath>\n` sorted lexicographically, UTF-8):
  `41cdf5f64944c956ce0296aa9416a5cd8a5ee935cf3e62250c637dc7b5ab3e02`
- **ASCII Path-Sorted Cross-Check SHA-256** (`<sha256_lower>  <posix_relpath>\n` sorted by `<posix_relpath>`, UTF-8):
  `c45a0a64111d3653cb9c9eff657a244b770d7ac00754e1a301bed068a7ce0bdc`
- **Manifest đầy đủ**: `D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-021-2026-12-06\qg1\09-sha256-manifest.txt`

## Remediation Batch 1 (`QG2` Round 1 Findings `F-QG2-01`..`F-QG2-05`) & `QG1-R2` Verification (`2026-12-06`)

- **Phạm vi Khắc phục (`0` tệp mới, `0` khóa L10N mới, 100% trong `67`-path allowlist)**:
  1. **`F-QG2-01` (`HIGH` — `roles.guard.ts`)**: Thực thi chặn `403 LECTURER_NOT_VERIFIED` cho mọi Giảng viên có `lecturerVerificationStatus` là `'PENDING'` hoặc `'REJECTED'` trên toàn bộ controller nghiệp vụ không công khai ngoài `AuthController` (`GET /auth/me`, `POST /auth/logout`), kể cả các endpoint không gắn `@Roles(...)` (`GET /courses/:id`, `GET /cases/:id`, `PATCH/DELETE /materials/:id`, v.v.), đồng thời giữ kiểm tra lệch vai trò (`@Roles('ADMIN')` / `@Roles('STUDENT')`) chạy trước. Đã bổ sung kiểm thử hồi quy trong `roles.guard.spec.ts` và `auth-oauth-recovery.integration.e2e-spec.ts`.
  2. **`F-QG2-02` (`HIGH` — `oauth.service.ts`)**: Bắt buộc tham số `state` hợp lệ có chứa `nonce` khi đổi `code` OAuth (`400 BadRequestException` khi thiếu `state` hoặc sai lệch `redirectUri`), và siết kiểm tra `if (expectedNonce && payload.nonce !== expectedNonce)` tại cả 3 nhánh xác thực ID token (Google JWKS, Google `OAuth2Client`, Microsoft Entra JWKS) để từ chối `401 UnauthorizedException` nếu ID token bỏ trống hoặc sai `nonce`. Đã bổ sung kiểm thử trong `oauth.service.spec.ts` và `auth-oauth-recovery.integration.e2e-spec.ts`.
  3. **`F-QG2-03` (`MEDIUM` — `auth.service.ts`)**: Bọc `sendPasswordResetEmail` trong `try/catch`; khi SMTP lỗi, thu hồi ngay bản ghi `password_reset_tokens` vừa chèn (`SET consumed_at = NOW()`), ghi log lỗi đã làm sạch (không chứa `rawToken`/URL), và vẫn trả `200 { accepted: true }` chống dò tài khoản. Đã bổ sung kiểm thử trong `auth.service.spec.ts`.
  4. **`F-QG2-04` (`MEDIUM` — `oauth.service.ts`)**: Kiểm tra xung đột liên kết trong giao dịch `FOR UPDATE` (`assertAndLinkOAuthAccount`) ở cả `verifyLinkWithPassword` và `confirmLinkVerificationEmail`, trả `409 ConflictException` khi `(provider, provider_subject)` thuộc user khác hoặc `(user_id, provider)` đã gắn với `provider_subject` khác, đồng thời ánh xạ mã lỗi PostgreSQL `23505` sang `409 ConflictException`. Đã bổ sung kiểm thử trong `oauth.service.spec.ts`.
  5. **`F-QG2-05` (`LOW` — `authService.ts` & `OAuthCallbackPage.tsx`)**: Bổ sung `resolveOAuthCallbackErrorKey` phân tách mã lỗi HTTP (`429 -> g1.errors.tooManyAttempts`, `409 -> g1.errors.emailTaken`, mất mạng/`502+` -> `g1.errors.network`, `401 -> g1.errors.invalidCredentials`, `400 -> onboardingExpired / linkTokenExpired`, `503 -> providerNotConfigured`). Đã bổ sung kiểm thử trong `authPage.spec.ts`.
- **Thư mục Log Bằng chứng `QG1-R2`**: `D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-021-2026-12-06\qg1-r2\`

| Cổng Kiểm tra (`QG1-R2`) | Lệnh Thực thi | Exit Code | Kết quả Thực tế & Tệp Log |
|---|---|:---:|---|
| **1. L10n Strict Gate** | `node scripts/l10n-approval-check.mjs --strict` | `0` | **PASS** — `2209` en keys, `2239` registered, `2149` approved, `0` errors (`01-l10n-strict.log`) |
| **2. Backend Lint** | `npm run lint` (`backend/`) | `0` | **PASS** — `0` errors (`02-backend-lint.log`) |
| **3. Backend Build** | `npm run build` (`backend/`) | `0` | **PASS** — `backend/dist/main.js` tồn tại (`03-backend-build.log`) |
| **4. Backend Unit Tests** | `npm test -- --runInBand` (`backend/`) | `0` | **PASS** — `44/44` suites, `536/536` tests passed (`04-backend-unit.log`) |
| **5. Backend Cold-DB PG16 E2E** | `npm run test:e2e -- --runInBand` trên DB tạm `edubranch_spec021_qg1` (đã `DROP DATABASE` sạch sau khi chạy) | `0` | **PASS** — `19/19` active suites, `442` passed, `0` failed (`5` `QA_LIVE` suites skipped) (`05-backend-e2e-pg16.log`) |
| **6. Frontend Lint** | `npm run lint` (`frontend/`) | `0` | **PASS** — `oxlint`: `0` errors trên `262` tệp (`06-frontend-lint.log`) |
| **7. Frontend Unit / SSR Tests** | `npm test` (`frontend/`) | `0` | **PASS** — `103` suites, `389/389` tests passed (`07-frontend-unit.log`) |
| **8. Frontend Production Build** | `npm run build` (`frontend/`) | `0` | **PASS** — `tsc -b && vite build` thành công (`08-frontend-build.log`) |

### Updated Canonical Reviewer SHA-256 Fingerprint (`QG1-R2` — `67` Non-Spec Allowlisted Paths)

- **Line-Sorted Canonical SHA-256** (`<sha256_lower>  <posix_relpath>\n` sorted lexicographically, UTF-8):
  `4834f02f03d76ea687a7fda6a438f653120009feebd3dc27007510f102c214c8`
- **ASCII Path-Sorted Cross-Check SHA-256** (`<sha256_lower>  <posix_relpath>\n` sorted by `<posix_relpath>`, UTF-8):
  `fd48136030d17e2df77751b6fa288e5f09ea29a97a03146827fdb83e14a0037a`
- **Manifest đầy đủ (`QG1-R2`)**: `D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-021-2026-12-06\qg1-r2\09-sha256-manifest.txt`




## QG4 & L10N Release Approval (`2026-12-07`)
- **[PO-ĐÃ-XÁC-NHẬN 2026-12-07]**: Phê duyệt `60/60` khóa tiếng Anh của `Spec 021` sang `APPROVED` (`node scripts/l10n-approval-check.mjs --release` -> `2209/2209 APPROVED, 0 errors`) và chấp thuận `QG4 PASS WITH CONDITIONS` (giữ `EXT-OAUTH-CLOUD-CREDENTIALS` cho kiểm thử Google/Microsoft Cloud OAuth khi có Client ID/Secret thật).
