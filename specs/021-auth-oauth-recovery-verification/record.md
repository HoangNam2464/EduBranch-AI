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
| **G7 (Approval)** | **AWAITING PO `G7` AUTHORIZATION** | Cần PO cấp `G7` + phê duyệt `ADR-003 §2.4–§2.5` (và OAuth Client ID/Secret nếu nghiệm thu live cloud Google/Microsoft ngoài mock OIDC/Mailpit nội bộ). |

## Stage 6 (`/speckit-analyze`) — Đối chiếu Chéo `Spec 021`

- **Detection Passes (A–F)**: `0` trùng lặp · `0` mơ hồ (`0` `TODO`/`TBD`) · `0` thiếu đặc tả · `100%` tuân thủ Hiến pháp (`FND §3, §7`, `ADR-003` giữ `PROPOSED` đến `G7`) · `100%` độ phủ yêu cầu · `100%` đồng nhất tên bảng/cột `V11` (`user_oauth_accounts`, `password_reset_tokens`, `users.verification_status`).

| Yêu cầu & Tiêu chí | Task IDs Ánh xạ | Kiểm chứng Bắt buộc |
|---|---|---|
| `FR-001` & `SC-001` (Google & Microsoft OAuth + PKCE/`state` + auto-link verified email) | `T001`, `T002`, `T005`, `T009`, `T014`, `T016` | Unit + PG16 E2E OIDC handshake + Chrome `/login` OAuth flow. |
| `FR-002` & `SC-002` (Quên/Đặt lại mật khẩu token một lần `SHA-256` `30m` + anti-enumeration) | `T001`, `T003`, `T004`, `T010`, `T014`, `T016` | PG16 E2E + Mailpit email link + Chrome đặt lại mật khẩu & đăng nhập lại. |
| `FR-003` & `SC-003` (`Remember Me` `8h` vs `30d` JWT `exp` parity) | `T006`, `T009`, `T014`, `T016` | Unit JWT claim `exp` + PG16 HTTP E2E + Chrome reload. |
| `FR-004` & `SC-004` (Duyệt Giảng viên tự đăng ký `PENDING_VERIFICATION` trên `10.3`) | `T001`, `T007`, `T011`, `T014`, `T016` | Chrome tự đăng ký GV -> bị giữ chờ -> Admin duyệt trên `10.3` -> GV đăng nhập PASS. |
| `FR-005..007` & `SC-005` (`studentId`/`department` VI/EN, `RUN-06` & `UI-ADM-01` `/admin/login`) | `T008`, `T012`, `T013`, `T015`, `T016` | Vitest + `l10n --strict` + Chrome `/admin/*` guard & logout redirect về `/admin/login`. |
