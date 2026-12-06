# BLOCK 04 / SLICE-05 (Spec 023) — Change Record: Case Versioning (`v1, v2...`), `C6` Lineage & Governance Bar

## Discover (`Stage 0`)

- **[DỮ-KIỆN 2026-12-06] Parent Tasks & Findings**:
  - `OPD-007` → thay thế bởi `OPT-D #10` (`D1–D4`): Phiên bản hóa tình huống học tập (`v1, v2...`), bắt buộc nhân bản sang `v2 DRAFT` khi sửa Case đã có sinh viên tham gia, giữ nguyên 4 trạng thái chuẩn, bảo toàn lịch sử `v1` cho sinh viên đang học và đưa sinh viên mới vào `v2`.
  - `OPT-D C6`: Áp dụng 1 bài nộp `Review Study` / sinh viên / `case_group_id` xuyên suốt các phiên bản.
  - `EBA-36, 39, 43, 44` (`FE-008, FE-011, BE-017, BE-018`), `FE-A04` (nút lùi `REVIEWED → DRAFT` trên `CaseGovernanceBar.tsx`), `RUN-04` (`aria-label` nút icon trên `03.4`).

## Gate Log (`G0` → `G6`)

| Gate | Trạng thái | Bằng chứng & Ranh giới |
|---|---|---|
| **G0–G2 (Discover, Specify, Clarify)** | **COMPLETED (`0` Open Questions)** | Đã xuất bản [spec.md](spec.md) (`FR-001`..`FR-005`, `SC-001`..`SC-004`) và [requirements.md](checklists/requirements.md). |
| **G3 (Plan)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [plan.md](plan.md), [data-model.md](data-model.md) (`V12` + hợp đồng REST), [quickstart.md](quickstart.md). |
| **G4–G5 (Checklist & Tasks)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [case-versioning.md](checklists/case-versioning.md) (`4/4 [ ]`) và [tasks.md](tasks.md) (`T001`–`T008` `[ ]`). |
| **G6 (Analyze)** | **PASS (`0` Critical/High/Medium/Low, `0` Open Clarifications)** | Đối chiếu chéo 6 lượt (A–F) xác nhận độ phủ `100%` và khớp allowlist `25` đường dẫn 1-1. |
| **G7 (Approval)** | **APPROVED BY PO (Rolling `G7` + `ADR-003 §2.6`)** | PO cấp phép triển khai cuốn chiếu `Spec 023` trên cây làm việc tích lũy `D:\CAPSTONE_2026\EduBranch-AI-full-audit`. |
| **G8 (Implement `T001`–`T007`) & `QG1` (`8/8` Local Gates)** | **PASS (`25/25` allowlisted paths, `UNEXPECTED_COUNT = 0`)** | Hoàn tất `T001`–`T007` và đạt `8/8` cổng `QG1` cục bộ (`0` lỗi lint/l10n, `559/559` BE unit, `20/20` PG16 E2E `448` passed, `395/395` FE unit, build BE + FE sạch). |
| **QG2 Round 1 → Batch 1 Remediation & `QG1-R2` (`8/8` Local Gates)** | **REMEDIATED & `QG1-R2 PASS` (`F-QG2-01`, `F-QG2-02` Closed)** | Đã khắc phục triệt để đảo thứ tự khóa `40P01` (`F-QG2-01`) và chặn lùi `PUBLISHED → DRAFT` khi đã có nhánh phiên bản mới (`F-QG2-02`) hoàn toàn bên trong `25` đường dẫn allowlist; đạt `8/8` cổng `QG1-R2` (`560/560` BE unit, `20/20` PG16 E2E `449` passed, `395/395` FE unit). Sẵn sàng tái kiểm định `QG2-R2`. |

## Stage 6 (`/speckit-analyze`) — Coverage Matrix `Spec 023`

| Yêu cầu & Tiêu chí | Task IDs Ánh xạ | Kiểm chứng Bắt buộc |
|---|---|---|
| `FR-001..002` & `SC-001` (`V13` lineage + deep clone `POST /cases/:id/versions` giữ DAG `Terminal A` & 4 trạng thái) | `T001`, `T002`, `T004`, `T007`, `T008` | Migration `V13` test + PG16 E2E + Chrome tạo `v2` từ `v1` đã có SV học -> duyệt 4 bước lên `PUBLISHED`. |
| `FR-003..004` & `SC-002..003` (Phân luồng SV cũ `v1` vs SV mới `v2` + `C6` `1` bài `Review Study` / `case_group_id`) | `T002`, `T003`, `T007`, `T008` | PG16 HTTP E2E + Chrome kiểm chứng SV A trên `v1`, SV B vào `v2`, và `409` khi SV A nộp lần 2 ở `v2`. |
| `FR-005` & `SC-004` (`FE-A04` nút `REVIEWED → DRAFT`, bộ chọn phiên bản & `RUN-04` `aria-label`) | `T005`, `T006`, `T008` | Vitest + `l10n --strict` + Chrome `03.4–03.7` kiểm tra bàn phím & `aria-label`. |

---

## Stage 8 (`Implement T001–T007`) & `QG1` Local Quality Gate Evidence (`2026-12-06`)

- **Thư mục bằng chứng (`D:` drive only)**: `D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-023-2026-12-06\qg1\`
- **Kiểm toán phạm vi Allowlist**:
  - Tổng số đường dẫn ngoài `specs/` thuộc `Spec 023`: **`25 / 25`** (khớp 1-1 `specs/023-case-versioning/plan.md`).
  - Bảo toàn nguyên trạng toàn bộ thay đổi chưa commit của `Spec 021` + `Spec 022` trên cùng worktree (`UNEXPECTED_COUNT = 0`, `V1..V12` bất biến).
  - Canonical `25`-path SHA-256 Fingerprint (`09-sha256-manifest.txt`):
    - **Path-sorted SHA-256** (`<sha256_lower>  <posix_relpath>\n` sắp theo đường dẫn): `1af221fcc459f61f3b7c1a5b11f352f2b1b2811c05debd5d2d72622f7a450d10`
    - **Line-sorted SHA-256** (`<sha256_lower>  <posix_relpath>\n` sắp theo toàn dòng): `b8052ad4d2d4c26e00988a2376a3187c7df0b4a5ed7b70b55eeca06a734398a8`

| # | Kiểm tra `QG1` | Lệnh thực thi | Exit Code | Kết quả & Log |
|---|---|---|:---:|---|
| 1 | L10N Registry Check | `node scripts/l10n-approval-check.mjs --strict` | `0` | **PASS** — `2271` en keys, `2301` registered, `2149` approved, `0` errors (`17` khóa mới của `Spec 023` ở trạng thái `PROPOSED`, không chạm bất kỳ khóa `APPROVED` nào) (`01-l10n-strict.log`) |
| 2 | Backend Lint | `npm run lint` (`backend/`) | `0` | **PASS** — `0` errors (`02-backend-lint.log`) |
| 3 | Backend Build | `npm run build` (`backend/`) | `0` | **PASS** — `backend/dist/main.js` xác nhận tồn tại (`03-backend-build.log`) |
| 4 | Backend Unit | `npm test -- --runInBand` (`backend/`) | `0` | **PASS** — `45/45` suites, `559/559` tests passed (`04-backend-unit.log`) |
| 5 | Backend Cold-DB PG16 E2E | `npm run test:e2e -- --runInBand` (`backend/`, DB cô lập `edubranch_spec023_qg1` trên PG16 + pgvector) | `0` | **PASS** — `20/20` active suites (`5` skipped), `448` passed (`V1..V13` migration + backfill + `case-versioning.integration.e2e-spec.ts` kiểm chứng `D1–D5`, `FE-A04`, Student Desk + Course Cases routing, và `C6` `409`); đã `DROP DATABASE edubranch_spec023_qg1` & xóa bucket tạm sạch sẽ (`05-backend-e2e-pg16.log`) |
| 6 | Frontend Lint | `npm run lint` (`frontend/`) | `0` | **PASS** — `0` errors (`49` baseline warnings không đổi, `0` cảnh báo mới) (`06-frontend-lint.log`) |
| 7 | Frontend Unit | `npm test` (`frontend/`) | `0` | **PASS** — `105/105` suites, `395/395` tests passed (`07-frontend-unit.log`) |
| 8 | Frontend Production Build | `npm run build` (`frontend/`) | `0` | **PASS** — `tsc -b && vite build` thành công (`2746` modules) (`08-frontend-build.log`) |

---

## `QG2` Batch 1 Remediation (`F-QG2-01` & `F-QG2-02`) & `QG1-R2` Evidence (`2026-12-06`)

1. **`F-QG2-01` (`HIGH` — Khắc phục đảo thứ tự khóa hàng AB-BA `40P01` -> `HTTP 500`)**:
   - Đã loại bỏ hoàn toàn bước tiền khóa đơn dòng `WHERE id = $1 FOR UPDATE` trên `ReviewStudyService.submit` (`review-study.service.ts`) và `CaseService.createCaseVersion` (`case.service.ts`).
   - Chuẩn hóa thứ tự khóa 3 bước không deadlock trên toàn bộ `case_group_id`:
     1) Truy vấn `case_group_id` bất biến không giữ khóa (`0` row locks);
     2) Khóa toàn bộ các dòng thuộc `case_group_id` theo thứ tự tất định `ORDER BY id ASC FOR UPDATE`;
     3) Thực thi câu lệnh `SELECT` độc lập sau khi `FOR UPDATE` hoàn tất để lấy snapshot `READ COMMITTED` mới nhất (phát hiện tức thì bản nháp anh em vừa insert hoặc bài nộp vừa commit ở phiên bản song song -> trả đúng `409 UNPUBLISHED_VERSION_EXISTS` / `409 ALREADY_SUBMITTED_IN_CASE_GROUP`, kèm bắt `23505` phòng vệ chiều sâu).
   - Bổ sung kiểm thử đồng thời thực tế `Promise.all([createVersion(v1), createVersion(v2)])` và `Promise.all([submit(v1), submit(v2)])` trong `backend/test/case-versioning.integration.e2e-spec.ts` xác nhận trả chính xác `[201, 409]` (`0` lỗi `500`).
2. **`F-QG2-02` (`MEDIUM` — Chặn đa bản nháp đồng thời & lùi `PUBLISHED -> DRAFT` trên phiên bản đã phân nhánh/bị thay thế)**:
   - Trong `CaseService.updateCaseStatus` (`PUBLISHED -> DRAFT`): áp dụng đúng thứ tự khóa `WHERE case_group_id = $1 ORDER BY id ASC FOR UPDATE` + đọc lại danh sách anh em sau khóa; từ chối `409 UNPUBLISHED_VERSION_EXISTS` (kèm `draftCaseId`) nếu có phiên bản anh em chưa `PUBLISHED`, hoặc `409 CASE_VERSION_SUPERSEDED` nếu đã tồn tại phiên bản cao hơn (`version > currentVersion`).
   - Trong `CaseGovernanceBar.tsx` và `CaseReviewPage.tsx`: truyền `isSuperseded` và ẩn nút *"Trả về bản nháp"* trên Case `PUBLISHED` bất cứ khi nào `hasStudentActivity || Boolean(unpublishedDraftCaseId) || isSuperseded`.
   - Bổ sung unit test trong `case.service.spec.ts` và PG16 E2E regression trong `case-versioning.integration.e2e-spec.ts`.

- **Thư mục bằng chứng `QG1-R2`**: `D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-023-2026-12-06\qg1-r2\`
- **Kiểm toán Allowlist**: **`25 / 25`** đường dẫn ngoài `specs/` (`0` tệp mới ngoài allowlist, `0` khóa L10N mới, `UNEXPECTED_COUNT = 0`).
- **Canonical `25`-Path SHA-256 Fingerprint (`qg1-r2\09-sha256-manifest.txt`)**:
  - **Path-sorted SHA-256**: `ea0f340aafc567bc520e5ba54bb6a5bcfe870a6693fcc108ad8de30804374987`
  - **Line-sorted SHA-256**: `93ec30c71e568faab9489551499b3819353111e6d39fd6d2e65d0f6dbbdfbda0`

| # | Kiểm tra `QG1-R2` | Lệnh thực thi | Exit Code | Kết quả & Log (`qg1-r2\`) |
|---|---|---|:---:|---|
| 1 | L10N Registry Check | `node scripts/l10n-approval-check.mjs --strict` | `0` | **PASS** — `2271` en keys, `2301` registered, `2149` approved, `0` errors (`01-l10n-strict.log`) |
| 2 | Backend Lint | `npm run lint` (`backend/`) | `0` | **PASS** — `0` errors (`02-backend-lint.log`) |
| 3 | Backend Build | `npm run build` (`backend/`) | `0` | **PASS** — `backend/dist/main.js` xác nhận tồn tại (`03-backend-build.log`) |
| 4 | Backend Unit | `npm test -- --runInBand` (`backend/`) | `0` | **PASS** — `45/45` suites, `560/560` tests passed (`04-backend-unit.log`) |
| 5 | Backend Cold-DB PG16 E2E | `npm run test:e2e -- --runInBand` (`backend/`, DB cô lập `edubranch_spec023_qg1`) | `0` | **PASS** — `20/20` active suites (`5` skipped), `449` passed (`F-QG2-01` concurrent `[201, 409]` + `F-QG2-02` `409` regressions verified); đã `DROP DATABASE edubranch_spec023_qg1` & xóa bucket tạm (`05-backend-e2e-pg16.log`) |
| 6 | Frontend Lint | `npm run lint` (`frontend/`) | `0` | **PASS** — `0` errors (`49` baseline warnings giữ nguyên, `0` cảnh báo mới) (`06-frontend-lint.log`) |
| 7 | Frontend Unit | `npm test` (`frontend/`) | `0` | **PASS** — `105/105` suites, `395/395` tests passed (`07-frontend-unit.log`) |
| 8 | Frontend Production Build | `npm run build` (`frontend/`) | `0` | **PASS** — `tsc -b && vite build` thành công (`08-frontend-build.log`) |

---

## `QG3` Batch 1 UI Remediation (Defects #1, #2, #3) & `QG1-R3` Evidence (`2026-12-06`)

1. **Defect #1 (`CaseGovernanceBar.tsx` — Tràn dọc xuống dưới `<footer>` ở `1440x900` chắn nút *"Return to draft"* `FE-A04`)**:
   - Đổi `min-[1440px]:h-[84px] min-[1440px]:grid-cols-[auto_minmax(min-content,720px)_auto]` thành `relative z-10 px-5 py-3 min-[1440px]:min-h-[84px] min-[1440px]:grid-cols-[auto_minmax(0,1fr)_auto]` (kèm `mx-auto max-w-[720px] min-w-0` trên `CaseLifecycleStepper`), giúp thanh quản trị tự giãn chiều cao sạch sẽ phía trên `<footer>` và giữ mọi nút bấm (`FE-A04`) phản hồi click `100%` ở `1440x900`.
2. **Defect #2 (`CaseReviewPage.tsx` — Trạng thái `versions` / `unpublishedDraftCaseId` cũ sau `PATCH /cases/:id/status` tại chỗ)**:
   - Ngay trong `requestStatus(target)`, sau khi `updateCaseStatus` thành công sẽ gọi lại `caseService.getCaseVersions(caseId)` và cập nhật nguyên tử cả `versions`, `saved` và `draft` (`status`, `latestPublishedVersion`, `unpublishedDraftCaseId` lọc `id !== saved.id`, `hasStudentActivity`), đồng thời ưu tiên suy dẫn từ `versions` + `status` thực tế để giao diện cập nhật tức thì mà không cần `F5` trên cả `03.4` (Branching) và `03.5`/`03.7` (Review Study).
3. **Defect #3 (`CasesPage.tsx` — Tràn ngang `+134px` ở `1024x768`)**:
   - Bổ sung `grid-cols-[minmax(0,1fr)]` + `[&>*]:min-w-0 [&>*]:max-w-full [&>*]:overflow-hidden` cùng bố cục đáp ứng `grid-cols-2 gap-6 xl:flex xl:flex-wrap xl:gap-14 min-w-0` cho vùng thống kê trạng thái, khóa `min-w-0` / `max-w-full` / `flex-wrap` trên toàn bộ thanh công cụ, lưới thẻ `minmax(0,1fr)`, skeleton và phân trang để đạt `0px` tràn ngang trên cả `1024x768`, `1280x800`, `1440x900` và `1920x1080` (`VI` & `EN`).

- **Thư mục bằng chứng `QG1-R3`**: `D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-023-2026-12-06\qg1-r3\`
- **Kiểm toán Allowlist**: **`25 / 25`** đường dẫn ngoài `specs/` (`0` tệp mới ngoài allowlist, `0` khóa L10N mới, `UNEXPECTED_COUNT = 0`).
- **Canonical `25`-Path SHA-256 Fingerprint (`qg1-r3\09-sha256-manifest.txt`)**:
  - **Path-sorted SHA-256**: `6120864f426de1070b446f8d8abcd009792941ba81b0db7fff8875cb3ba4cf3c`
  - **Line-sorted SHA-256**: `91f4588426ddbed93384378669a00b563cabaed27c979d65ddf1f2457d4f179a`

| # | Kiểm tra `QG1-R3` | Lệnh thực thi | Exit Code | Kết quả & Log (`qg1-r3\`) |
|---|---|---|:---:|---|
| 1 | L10N Registry Check | `node scripts/l10n-approval-check.mjs --strict` | `0` | **PASS** — `2271` en keys, `2301` registered, `2149` approved, `0` errors (`01-l10n-strict.log`) |
| 6 | Frontend Lint | `npm run lint` (`frontend/`) | `0` | **PASS** — `0` errors (`49` baseline warnings giữ nguyên, `0` cảnh báo mới) (`06-frontend-lint.log`) |
| 7 | Frontend Unit | `npm test` (`frontend/`) | `0` | **PASS** — `105/105` suites, `395/395` tests passed (`07-frontend-unit.log`) |
| 8 | Frontend Production Build | `npm run build` (`frontend/`) | `0` | **PASS** — `tsc -b && vite build` thành công (`08-frontend-build.log`) |

## QG4 PO Approval (2026-12-07)
- **L10N**: 17/17 Spec 023 English keys marked APPROVED by PO (Nguyễn Hoàng Nam, 2026-12-07). 
ode scripts/l10n-approval-check.mjs --release passed (  errors).
- **QG4**: PASS WITH CONDITIONS granted by PO in consolidated authorization (2026-12-07) for sequential merge into develop (Agent Autonomous Browser QA != Human UAT).