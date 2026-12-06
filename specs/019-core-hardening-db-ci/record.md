# SLICE-01 (Spec 019) — Change Record: Core Security Hardening, Query Integrity, Legacy Schema V9 Cleanup & CI Gate Standardization

## Discover

- **[DỮ-KIỆN 2026-12-06] Workspace & Git Baseline**:
  - Worktree thực thi tài liệu & Spec Kit: `D:/CAPSTONE_2026/EduBranch-AI-full-audit`
  - Nhánh: `fix/core-hardening-backend` (tạo trực tiếp từ `origin/develop` @ `33d9aea5bc5af51b060f31c9c699a462c0d67670`)
  - Checkout gốc của PO (`D:/CAPSTONE_2026/EduBranch-AI`, nhánh `fix/recovery-backend` @ `6260d85652cc1d0dd17c6d168eb125611b85f1a4`) cùng 6 worktrees lịch sử có thay đổi chưa commit được bảo toàn nguyên vẹn mã nguồn/bằng chứng/secrets (11 worktrees sạch đã tích hợp được gỡ an toàn trong bước Storage Recovery theo chỉ đạo PO ngày `06/12/2026`, toàn bộ dữ liệu khôi phục đã xác minh qua bundle + zip).
  - Mã sản phẩm (`backend/`, `ai-service/`, `docker-compose*.yml`, `.github/workflows/`) trên nhánh `fix/core-hardening-backend` đã được triển khai cho `T001`–`T026` sau khi PO cấp `G7 Authorization` ngày `2026-12-06` (đang ở trạng thái candidate chưa commit để bàn giao cho `Independent Reviewer` thực hiện `QG2/QG3`).

- **[DỮ-KIỆN] Parent Tasks & Nguồn Truy vết (`03-engineering-and-task-standards.md §1`)**:
  - `BE-029` / Jira `EBA-97` & `FE-028` / Jira `EBA-92` & `QA-021` / Jira `EBA-103`: Bàn học Sinh viên (`07.2`) dính lỗi SQL Cartesian fan-out (`BE-A01` tại `backend/src/modules/course/course.service.ts:348`).
  - `BE-032` / Jira `EBA-99` & `QA-022` / Jira `EBA-104`: Màn Nhật ký hệ thống Admin (`10.9`, Figma frame `536:9348` trên page `483:9634`) thiếu tìm kiếm theo nhãn sự kiện/lý do tiếng Việt & tiếng Anh (`EBA-114` đang kẹt trên PR `#103` `6260d85`).
  - `BE-005` / Master `EBA-208` / Jira `EBA-18` & `QA-003` / Master `EBA-217` / Jira `EBA-27`: `MaterialController` thiếu `limits.fileSize` ở `FileInterceptor`, thiếu `ParseUUIDPipe` (trả `500` trên Probe `P06`), và `AiClientService.processMaterial` thiếu timeout (`BE-A03`).
  - `BE-001` / Master `EBA-105` / Jira `EBA-5`: `RateLimiterGuard` đọc thẳng `req.headers["x-forwarded-for"]` cho phép giả mạo IP vượt giới hạn `429` (Probe `P15`, `BE-A06`).
  - `OPS-001` / Master `EBA-108` / Jira `EBA-85`: `MigrationRunner` thiếu listener bắt sự kiện `error` trên `PoolClient` đang giữ khóa tư vấn (`EBA-115` trên PR `#103`); `docker-compose.yml` mở cổng `0.0.0.0:8000` của `ai-service` và thiếu chặn secret mẫu ở `production` (`BE-A04`); còn 4 bảng cấm V1 (`simulation_sessions`, `student_arguments`, `debate_sessions`, `debate_messages`), thiếu `UNIQUE` index cấp DB trên `lecturer_feedback`, và còn thư mục trùng lặp `infrastructure/postgres/migrations/` (`T6`, `BE-A08`).
  - `QA-020` / Jira `EBA-90`: 9 tệp `*.integration.e2e-spec.ts` tự bỏ qua báo xanh khi mất kết nối PostgreSQL (`BE-A05`); `backend/package.json` thiếu `eslint` + biên dịch lệch `dist/src/main.js` (`BE-A09`, `Rule B1`); `test_live_flow2.py` hardcode cổng DB và chưa tách `QA_LIVE` / `Terminal A` (`AI-A04`); CI workflows thiếu `pgvector:pg16` cho AI CI và `l10n-approval-check --release` cho FE CI (`T9`, `GH-06`).

- **[DỮ-KIỆN] Trạng thái T / I / V hiện tại trên `33d9aea`**:
  - `BE-A01`, `BE-A03`, `BE-A04`, `BE-A05`, `BE-A06`, `BE-A08`, `BE-A09`, `AI-A04`, `GH-06`: **T** đã xác định trong quy chuẩn/kiểm toán; **I** chưa sửa trên `33d9aea` (đã tái hiện lỗi thực tế ở Probes `P06, P09, P15`); **V** chưa đạt.
  - `EBA-114` & `EBA-115`: **I** tồn tại trên nhánh phụ `fix/recovery-backend` (`6260d85`, PR `#103`) nhưng bị trộn chung với hunk `null`-terminal lỗi thời nên chưa tích hợp lên `33d9aea`.

---

## Approval — Nguyên văn Product Owner (`2026-12-06`)

- **[PO-ĐÃ-XÁC-NHẬN 2026-12-06]**:
  > “PO phê duyệt Phương án D — Full Product Completion, toàn bộ phạm vi Mục I–VI và lộ trình SLICE-00 đến SLICE-09.
  > Q5: Chọn Proposal V1.2 trong repository làm bản chuẩn chính thức. Q6: Giữ THT154 ở trạng thái UNKNOWN đến khi xác minh được danh tính.
  > Cho phép thực hiện SLICE-00 và cấp quyền G0, gộp G1–G6 cho SLICE-01 / Spec 019.
  > ...
  > Sau khi hoàn tất SLICE-00, thực hiện G0–G6 theo batch cho SLICE-01. Đọc source thực tế, đối chiếu yêu cầu gốc và lập đầy đủ Spec, Plan, Checklist, Tasks, Analyze.
  > Chuẩn bị phạm vi sửa CI workflows thuộc T9 trong kế hoạch Spec 019. Chưa thay đổi GitHub Ruleset hoặc thực hiện cập nhật Jira hàng loạt.
  > Trình kết quả SLICE-00, đường dẫn tài liệu bàn giao, bằng chứng sao lưu, kết quả G6, các quyết định còn cần xác nhận và phạm vi G7 đề xuất.
  > Chưa được triển khai product code SLICE-01 khi chưa có G7 Authorization. Không tự phê duyệt, không tự thu hẹp phạm vi, không cleanup và không merge.”

- **[PO-ĐÃ-XÁC-NHẬN 2026-12-06 — Clarify `Q19-1..Q19-3` & Storage Recovery]**:
  > “Điều chỉnh yêu cầu về môi trường triển khai: tiếp tục sử dụng ổ D, không tạo thêm workspace, worktree, dependencies hoặc bản sao lưu trên ổ C. Thực hiện Storage Recovery có kiểm soát trước khi triển khai Spec 019...
  > Nếu PO xác nhận ba quyết định Clarify sau, cập nhật Spec 019:
  > - Q19-1 → B: Bàn học hiển thị mọi lượt làm đang dở hợp lệ của chính sinh viên, kể cả direct-link Case PUBLISHED, không tự ghi danh hoặc mở rộng quyền khóa học.
  > - Q19-2 → A: Kiểm tra kích thước và chữ ký tệp tại Gateway, giữ kiểm tra nội dung thực sự tại parser.
  > - Q19-3 → A: Internal AI Service mặc định chỉ hoạt động trong mạng Docker, có cấu hình riêng phục vụ phát triển.
  > Chạy lại G6 sau Clarify và đính chính nhanh DOCUMENTATION-HANDOFF.md nếu phát hiện lệch nhỏ với source 33d9aea.
  > Trình kết quả Storage Recovery và bản Spec 019 cuối cùng để nhận G7 Authorization, sẵn sàng chuyển ngay cho Implementer.”

- **[PO-ĐÃ-XÁC-NHẬN 2026-12-06 — `G7 Authorization` cho `SLICE-01 / Spec 019`]**:
  > “PO cấp G7 Authorization cho SLICE-01 / Spec 019 — Core Hardening, cho phép triển khai toàn bộ T001–T026 trong phạm vi plan.md đã duyệt.
  > Sử dụng trực tiếp workspace D:/CAPSTONE_2026/EduBranch-AI-full-audit, nhánh fix/core-hardening-backend. Không tạo thêm worktree, không sử dụng ổ C để lưu workspace, dependencies hoặc evidence mới. Tận dụng môi trường hiện có và kiểm soát dung lượng ổ D trong quá trình thực thi.
  > Thực hiện toàn bộ nhiệm vụ đã duyệt, bao gồm sửa lỗi nghiệp vụ, bảo mật, Backend, Docker, database migration V9, CI workflows, kiểm thử và selective-port EBA-114/EBA-115 từ PR #103. Bảo toàn đóng góp thành viên, dữ liệu và lịch sử Git.
  > Tuân thủ Q19-1 → B, Q19-2 → A, Q19-3 → A.
  > Đối với migration V9, kiểm chứng dữ liệu, phụ thuộc và ràng buộc trước khi loại bỏ bảng legacy hoặc bổ sung unique constraints...
  > Hoàn thành G8 Implementation và QG1, chạy đầy đủ các kiểm thử bắt buộc của Spec 019 trên môi trường Docker cô lập. Phân biệt rõ kết quả chạy thật, skipped và chưa xác minh.
  > Chuyển candidate diff, danh sách file thay đổi, kết quả test và vấn đề còn lại cho Independent Reviewer thực hiện QG2/QG3. Không tự thực hiện QG2/QG3 hoặc tự phê duyệt. Chưa commit, push, merge, thay đổi GitHub Ruleset, cập nhật Jira hàng loạt hoặc xóa thêm worktree/volume.”

---

## Gate Log

| Gate | Trạng thái | Bằng chứng & Ranh giới |
|---|---|---|
| **G0 (Discover)** | **APPROVED bởi PO (`2026-12-06`)** | Ủy quyền trực tiếp trong chỉ đạo trên cho `SLICE-01 / Spec 019`. |
| **G1 (Specify)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [spec.md](spec.md) (`4` User Stories, `FR-001`..`FR-010`, `SC-001`..`SC-005`) và [requirements.md](checklists/requirements.md) (`16/16 PASS`). |
| **G2 (Clarify)** | **APPROVED bởi PO (`2026-12-06`)** | PO chốt `Q19-1 → B`, `Q19-2 → A`, `Q19-3 → A`; đã mã hóa đồng bộ vào `spec.md`, `research.md`, `plan.md`, `contracts/api-and-ci-contracts.md`, `tasks.md` (`0` câu hỏi mở). |
| **G3 (Plan)** | **COMPLETED (Batched `G1–G6`, cập nhật sau Clarify)** | Đã xuất bản [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [api-and-ci-contracts.md](contracts/api-and-ci-contracts.md), [quickstart.md](quickstart.md). Constitution Check đạt `6/6 PASS`. |
| **G4 (Checklist)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [security-db-ci.md](checklists/security-db-ci.md) (`CHK001`..`CHK024`, giữ nguyên `[ ]` thuộc quyền đánh giá của Reviewer/PO). |
| **G5 (Tasks)** | **COMPLETED (Batched `G1–G6`, cập nhật sau Clarify + Remediation)** | Đã xuất bản [tasks.md](tasks.md) (`T001`–`T026` + `T027`–`T034` Remediation Batch `F-01`..`F-07`). |
| **G6 (Analyze — Re-run Post-Clarify)** | **PASS (`0` Critical, `0` High, `0` Medium, `0` Low, `0` Open Clarifications)** | Đối chiếu chéo lần 2 sau khi tích hợp `Q19-1..Q19-3` đạt đồng nhất 100% trên toàn bộ 10 tệp Spec Kit. |
| **G7 (Approval)** | **APPROVED bởi PO (`2026-12-06`)** | PO cấp phép thực thi `T001`–`T026` và batch remediation `F-01`–`F-07` (`T027`–`T034`) với allowlist mở rộng có kiểm soát trên nhánh `fix/core-hardening-backend` (`D:/CAPSTONE_2026/EduBranch-AI-full-audit`). |
| **G8 (Implement + Remediation `F-01`..`F-07`) & QG1 (Re-run)** | **PASS (`2026-12-06` — Remediation Candidate)** | Đã hoàn tất `34/34` nhiệm vụ (`T001`–`T034`) và chạy lại trọn bộ `QG1` + Docker/Chrome `QG3` sau chỉnh sửa cuối (`D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-019-2026-12-06/remediation-01/`). |
| **QG2 (Independent Review)** | **PASS (`2026-12-06`)** | Phiên `spec-independent-reviewer` tách biệt ngữ cảnh (`6891040a`, tuân thủ chuẩn mực `Implementer ≠ Reviewer` tại `02-agent-operating-policy.md §3, §6, §10` & `FEATURE-DELIVERY-WORKFLOW.md §5 QG2, §7`) xác minh khớp `72/72` tệp (`b46162a4...4c1d`), patch `ed2a4ccb...30fe9`, đánh giá đủ `24/24` mục `[x]` tại `checklists/security-db-ci.md`, chạy lại độc lập trọn bộ `QG1` + HTTP/DB probes (`0` lỗi — `independent-re-review-qg2/`). |
| **QG3 (Agent Autonomous Browser QA)** | **PASS WITH CONDITIONS (`2026-12-06`)** | Phiên `Browser QA` Chrome thật (`344297e2`, `browser-live-qg3/` + `browser-live-qg3-supplement/`, phân loại **`AGENT AUTONOMOUS BROWSER QA — không ghi thành Human UAT hay PO trực tiếp nghiệm thu`** theo `Addendum §1`) xác minh `100% PASS` toàn bộ phạm vi `Spec 019` trên đủ 5 độ rộng `390px` (`/login`, `/admin/login`), `1024px`, `1280px`, `1440px`, `1920px` (`VI/EN`, `overflowPx = 0` toàn bộ trang), đăng nhập/đăng xuất/đăng nhập lại 3 vai trò, tải cả PDF & DOCX thật (`201` + bền vững sau `F5`), xóa tài liệu qua modal + `F5`, lọc/phân trang/modal `Esc` trên `10.9` (cột `"Mã"` ẩn `<1280px`, hiện `>=1280px`), `50 MB` `10.10`, và regression đi cây `07.2 → 05.1` (`BUS302` & direct-link `LAW204`). Giữ `OPEN` minh bạch `UI-SD-01`, `UI-SD-02` (`Spec 026`), `UI-MAT-01` (`Spec 022`) + ghi nhận bổ sung `UI-ADM-01`/`RUN-06` (`Spec 021`), `UI-DC-01` (`Spec 024`). |
| **QG4 (Release Gate) / QG5–QG7** | **QG4 APPROVED (`PASS WITH CONDITIONS` — `2026-12-06`)** | PO phê duyệt `QG4 PASS WITH CONDITIONS` dựa trên kết quả `Independent Review` và `Agent Autonomous Browser QA` (tuyệt đối không ghi thành `Human UAT` hay `PO trực tiếp kiểm thử`), cấp quyền thực hiện 2 commit sạch, bổ sung liên kết `Master Execution` vào `AGENTS.md`, push mở PR về `develop`, kiểm tra `QG5` CI, merge `QG6` và chạy `QG7` hậu kiểm trên `develop` ([qg4-dossier.md](qg4-dossier.md)). |

---

## Stage 6 (`/speckit-analyze` — Lần chạy 2 sau khi PO xác nhận `Q19-1..Q19-3`) — Báo cáo Đối chiếu Chéo Toàn gói

### 1. Bảng Kết quả Phát hiện (`Detection Passes` A–F)

| Hạng mục Kiểm tra | Mức độ | Kết quả Đối chiếu Sau Clarify |
|---|---|---|
| **A. Duplication Detection** | **PASS (`0` findings)** | Không có yêu cầu hoặc nhiệm vụ trùng lặp giữa `FR-001`..`FR-010` và `T001`..`T026`. |
| **B. Ambiguity Detection** | **PASS (`0` findings)** | Cả 3 điểm `Q19-1 → B`, `Q19-2 → A`, `Q19-3 → A` đã được mã hóa định lượng; `0` nhãn `[CHƯA-QUYẾT]` / `TODO` / `TBD` còn lại. |
| **C. Underspecification** | **PASS (`0` findings)** | Mọi nhiệm vụ `T001`..`T026` đều gắn đúng đường dẫn tệp trong danh sách cho phép của `plan.md` (`38` đường dẫn/mẫu tệp khớp 1-1). |
| **D. Constitution & Rule Alignment** | **PASS (`0` findings)** | Tuân thủ đầy đủ `AGENTS.md`, `FND §1.2, §3, §7`, `02-agent-operating-policy.md`, `03-engineering-and-task-standards.md` và `FEATURE-DELIVERY-WORKFLOW.md`. |
| **E. Coverage Gaps** | **PASS (`0` findings)** | `10/10` Functional Requirements và `5/5` Success Criteria đều có cả nhiệm vụ cài đặt lẫn nhiệm vụ kiểm thử đơn vị/tích hợp/âm tính. |
| **F. Cross-Artifact Consistency** | **PASS (`0` findings)** | Đồng nhất hoàn toàn giữa `spec.md`, `research.md`, `plan.md`, `data-model.md`, `contracts/api-and-ci-contracts.md`, `quickstart.md`, `checklists/*` và `tasks.md`. |

### 2. Bảng Độ phủ Yêu cầu → Nhiệm vụ (`Coverage Summary`)

| Mã Yêu cầu / Tiêu chí | Có Nhiệm vụ? | Task IDs ánh xạ | Ghi chú kiểm chứng (Sau Clarify) |
|---|:---:|---|---|
| `FR-001` & `SC-001` (`BE-A01` Student Desk SQL — `Q19-1 → B`) | ✅ | `T006`, `T008`, `T026` | Bỏ `JOIN course_enrollments` khỏi `attemptsRes`; kiểm chứng cả lớp `>= 3` SV lẫn direct-link `PUBLISHED` không tự ghi danh. |
| `FR-002` & `SC-002` (`EBA-114` Admin `10.9` VI/EN search) | ✅ | `T007`, `T009`, `T010`, `T026` | Port sạch từ PR `#103` khớp Figma `10.9` (`536:9348`) + HTTP integration test. |
| `FR-003` & `SC-003` (`BE-A03` Multer 50MB & magic bytes — `Q19-2 → A`) | ✅ | `T011`, `T012`, `T014`, `T026` | Chặn `> 50 MB` và sai chữ ký `%PDF-`/`PK\x03\x04` với `400` tại Gateway; giữ kiểm tra nội dung ở parser (`FAILED`, `chunk_count = 0`). |
| `FR-004` (`BE-A03` `ParseUUIDPipe` & Ingestion timeout) | ✅ | `T011`, `T014`, `T015`, `T026` | Bao phủ cả 5 endpoints tài liệu + `AbortController` `60s`. |
| `FR-005` & `SC-003` (`BE-A06` RateLimiter `X-Forwarded-For` defense) | ✅ | `T013`, `T016`, `T026` | Kết hợp `TRUST_PROXY` tường minh + khóa `ip` & `email`. |
| `FR-006` (`BE-A04` AI Docker-only isolation — `Q19-3 → A`, prod secrets) | ✅ | `T017`, `T019`, `T020`, `T026` | Gỡ `ports:` của `ai-service` trên `docker-compose.yml`, tách `docker-compose.dev.yml`, bảo toàn volume `casetree-ai_postgres_data`. |
| `FR-007` (`EBA-115` `MigrationRunner` `PoolClient` error handler) | ✅ | `T004`, `T005`, `T026` | Port sạch từ PR `#103`, không chạm `case-tree.validator`. |
| `FR-008` & `SC-004` (`T6` & `BE-A08` Migration `V9` + xóa bản sao `V1..V4`) | ✅ | `T018`, `T021`, `T022`, `T026` | Kiểm tra `COUNT(*) = 0` trước khi `DROP`, tạo `UNIQUE` partial indexes trên `lecturer_feedback`. |
| `FR-009` (`BE-A05` fail-closed DB tests & `AI-A04` `test_live_flow2.py`) | ✅ | `T003`, `T023`, `T024`, `T026` | Áp dụng trên toàn bộ 9 tệp `*.integration.e2e-spec.ts` + chuẩn `Terminal A`. |
| `FR-010` & `SC-005` (`Rule B1`, `BE-A09` ESLint & `T9` CI workflows) | ✅ | `T001`, `T002`, `T025`, `T026` | Bao phủ cả 4 tệp `.github/workflows/*.yml`. |

- **Chỉ số tổng hợp `G6` cuối cùng**: `10/10` FRs & `5/5` SCs có task (`Coverage = 100%`), `26` tasks (`0` unmapped tasks), `16/16` `checklists/requirements.md` PASS, `0` Critical, `0` High, `0` Medium, `0` Low, `0` Open Clarifications.

---

## Stage 8 & QG1 — Implementation, Pre-Migration Audit & Verification Evidence (`2026-12-06`)

### 1. Kiểm chứng Dữ liệu & Phụ thuộc Trước Migration `V9` (`PASS`)

- **Quét phụ thuộc mã nguồn & SQL**: `0` truy vấn hoặc model đang hoạt động trong `backend/src/`, `ai-service/app/`, `frontend/src/` tham chiếu tới 4 bảng di sản V1 (`simulation_sessions`, `student_arguments`, `debate_sessions`, `debate_messages`).
- **Kiểm tra dữ liệu thực tế (read-only) trên cả 2 Docker PostgreSQL volumes hiện có của PO**:
  1. Volume `casetree-ai_postgres_data`: cả 4 bảng di sản V1 đều có `0` dòng (`simulation_sessions=0`, `student_arguments=0`, `debate_sessions=0`, `debate_messages=0`); bảng `lecturer_feedback` có `4` bản ghi với `0` khóa trùng lặp (`dup_attempt=0`, `dup_submission=0`).
  2. Volume `edubranch-ai_postgres_data`: cả 4 bảng di sản V1 đều có `0` dòng; bảng `lecturer_feedback` có `2` bản ghi với `0` khóa trùng lặp (`dup_attempt=0`, `dup_submission=0`).
- **Cơ chế an toàn trong `V9__legacy_cleanup_and_constraints.sql`**: Khối `DO $$ ... $$` kiểm tra fail-closed `COUNT(*) = 0` trên từng bảng di sản trước khi `DROP TABLE` theo thứ tự khóa ngoại (`debate_messages` → `debate_sessions` → `student_arguments` → `simulation_sessions`) và kiểm tra `HAVING COUNT(*) > 1` trên `lecturer_feedback` trước khi tạo `uq_feedback_branching_attempt` & `uq_feedback_review_submission`. Không xóa hoặc sửa bất kỳ dữ liệu nào của PO.

### 2. Tóm tắt Nguyên nhân Gốc & Triển khai theo Nhóm Nhiệm vụ (`T001`–`T026`)

- **Phase 1 (`T001`–`T002` — `Rule B1` & `BE-A09`)**:
  - *Nguyên nhân gốc*: `backend/tsconfig.json` bao gồm cả `test/` làm `nest build` xuất `dist/src/main.js` thay vì `dist/main.js`; `backend/package.json` thiếu `eslint` và còn 2 gói dư `@nestjs/swagger`, `@nestjs/throttler`, trong khi `update-course.dto.ts` dùng `@nestjs/mapped-types` chỉ tồn tại gián tiếp qua `@nestjs/swagger`.
  - *Triển khai*: Tạo `backend/tsconfig.build.json` (`rootDir: "src"`), cập nhật `backend/.dockerignore`, tạo `backend/.eslintrc.cjs`, cập nhật `backend/package.json` + `backend/package-lock.json` (gỡ `@nestjs/swagger` & `@nestjs/throttler`, khai báo tường minh `@nestjs/mapped-types@^2.0.5` để `npm ci` và `nest build` đồng bộ, bổ sung `eslint@^8.57.1` & `@typescript-eslint/*@^7.18.0`).
- **Phase 2 (`T003`–`T005` — `BE-A05` & `EBA-115`)**:
  - *Nguyên nhân gốc*: Các suite tích hợp nuốt lỗi kết nối PostgreSQL thành `0` lỗi báo xanh giả; `MigrationRunner` chưa gắn listener `error` trên `PoolClient` đang giữ advisory lock.
  - *Triển khai*: Tạo `backend/test/helpers/require-postgres.ts` (`verifyPostgresOrFailClosed` chỉ cho phép skip khi `ALLOW_SKIP_DB_TESTS=true`); selective-port `EBA-115` từ PR `#103` (`ff5252d` / `6260d85`, tác giả Git thực tế xác minh là `HoangNam2464 <hoangnam01012005@gmail.com>`, bảo toàn nguyên vẹn Jira assignee `Đức Anh Nguyễn` trên `EBA-85` và không bịa đặt địa chỉ email `.local` giả) vào `migration-runner.ts` & `migration-runner.spec.ts`.
- **Phase 3 (`US1`: `T006`–`T010` — `BE-A01` & `EBA-114`)**:
  - *Nguyên nhân gốc*: Truy vấn `attemptsRes` trong `CourseService.getStudentDashboard` nối thừa `JOIN course_enrollments ce ON ce.course_id = cs.course_id` mà thiếu điều kiện `ce.student_id = ba.student_id`, gây tích Đề-các `N` lần theo tổng sĩ số lớp và làm ẩn lượt làm hợp lệ từ direct-link `PUBLISHED` (`OPD-001 → A`); `AdminService.listLogs` chỉ tìm theo mã enum thô `USER_LOCKED` / `BAD_PASSWORD` mà chưa khớp nhãn hiển thị VI/EN trên màn `10.9` (`536:9348`).
  - *Triển khai*: Gỡ `JOIN course_enrollments` khỏi `attemptsRes` theo `Q19-1 → B` (giữ `ba.student_id = $1 AND ba.is_completed = FALSE AND cs.status = 'PUBLISHED' AND c.is_active = TRUE`, không tự ghi danh); selective-port `matchingAuditEventTypes` & `matchingLoginFailureReasons` (`EBA-114` từ PR `#103`) vào `admin-format.ts` & `admin.service.ts` cùng kiểm thử đơn vị và tích hợp HTTP + PG16.
- **Phase 4 (`US2`: `T011`–`T016` — `BE-A03` & `BE-A06`)**:
  - *Nguyên nhân gốc*: `FileInterceptor("file")` không đặt `limits.fileSize` nên tệp lớn nạp hết vào RAM trước khi kiểm tra; `MaterialController` thiếu `ParseUUIDPipe` (trả `500` khi UUID sai); chưa kiểm tra chữ ký nhị phân đầu tệp tại Gateway; `AiClientService.processMaterial` không có timeout; `RateLimiterGuard` đọc thẳng `req.headers["x-forwarded-for"]` cho phép xoay IP giả mạo vô hiệu hóa ngưỡng `429`.
  - *Triển khai*: Áp dụng `limits: { fileSize }` + `MulterFileSizeExceptionFilter` (`400` chứa `"50MB"`), `new ParseUUIDPipe()` trên cả 5 endpoints tài liệu, kiểm tra chữ ký `%PDF-` / `PK\x03\x04` tại Gateway trước MinIO theo `Q19-2 → A` (giữ kiểm tra cấu trúc nội dung ở `ai-service` parser), gắn `AbortController` (`AI_INGESTION_TIMEOUT_MS` mặc định `60000` ms) cho `processMaterial`, chỉ bật `trust proxy` khi `TRUST_PROXY === "true"` và bổ sung khóa chuẩn hóa `ratelimit:acct:<email>:<path>` trong `RateLimiterGuard`.
- **Phase 5 (`US3`: `T017`–`T022` — `BE-A04`, `T6`, `BE-A08`)**:
  - *Nguyên nhân gốc*: `docker-compose.yml` mở cổng `ai-service` ra host mặc định; cấu hình `production` chưa chặn chuỗi mẫu `changeme*` / `minioadmin`; `verify_internal_api_key` so sánh chuỗi trực tiếp; còn 4 bảng cấm V1, thiếu `UNIQUE` partial index cấp DB trên `lecturer_feedback`, và còn bản sao `infrastructure/postgres/migrations/V1..V4`.
  - *Triển khai*: Cô lập `ai-service` trong mạng nội bộ Docker ở `docker-compose.yml` (`expose: ["8000"]`) và tách `docker-compose.dev.yml` (`127.0.0.1:${AI_SERVICE_PORT:-8000}:8000`) theo `Q19-3 → A`, tham số hóa `${POSTGRES_VOLUME_NAME:-casetree-ai_postgres_data}`; chặn secret mẫu ở `production` trong `env.validation.ts` & `config.py`; dùng `hmac.compare_digest` trong `security.py`; tạo `V9__legacy_cleanup_and_constraints.sql`, xóa `infrastructure/postgres/migrations/V1..V4` và cập nhật `docs/database/DATA-MODEL.md`.
- **Phase 6 (`US4`: `T023`–`T025` — `BE-A05`, `AI-A04`, `T9` / `GH-06`)**:
  - *Triển khai*: Áp dụng `verifyPostgresOrFailClosed` cho cả 9 tệp `*.integration.e2e-spec.ts` (đồng thời chuẩn hóa 2 fixture cũ chèn trùng `lecturer_feedback` trên cùng một `branching_attempt_id` trong `statistics-aggregation` và `mvp-completion` cho khớp ràng buộc `V9`); sửa `test_live_flow2.py` đọc động `(settings.postgres_host, settings.postgres_port)`, kiểm thử offline cây `Terminal A` và đặt `@pytest.mark.skipif(QA_LIVE != "1")` cho lời gọi LLM thật; chuẩn hóa cả 4 tệp `.github/workflows/{backend-ci,ai-service-ci,frontend-ci,ci}.yml`.

### 3. Bảng Bằng chứng Thực thi Kiểm thử `QG1` (`D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-019-2026-12-06/`)

#### A. Kết quả ĐÃ CHẠY THẬT (`REAL EXECUTED — PASS`)

| STT | Hạng mục Kiểm chứng | Lệnh thực thi | Mã thoát | Kết quả thực tế & Tệp log bằng chứng |
|---:|---|---|:---:|---|
| 1 | Backend ESLint (`BE-A09`) | `npm run lint` (`backend/`) | `0` | `0` lỗi trên toàn bộ `src/**/*.ts` & `test/**/*.ts` (`01-backend-lint.log`). |
| 2 | Backend Build & Entrypoint (`Rule B1`) | `npm run build` + kiểm tra `dist/main.js` | `0` | Xuất đúng `backend/dist/main.js` (`02-backend-build.log`). |
| 3 | Backend `node dist/main.js` Prod Guard (`Rule B1` + `BE-A04`) | `NODE_ENV=production node dist/main.js` với secret mẫu `change_me_*` | `1` *(expected)* | Nạp sạch `dist/main.js` không lỗi `MODULE_NOT_FOUND` và chặn đứng khởi chạy ngay lập tức do secret mẫu (`12-node-dist-main-prod-guard.log`). |
| 4 | Backend Unit Tests (`T004`–`T020`) | `npm test -- --runInBand` (`backend/`) | `0` | **`42/42` suites PASS, `496/496` tests PASS, `0` skipped** (`03-backend-unit.log`). |
| 5 | Negative Fail-Closed DB-Down Check (`BE-A05`) | `POSTGRES_PORT=54399 npm run test:e2e -- test/migration.integration.e2e-spec.ts --runInBand` | `1` *(expected)* | Chặn đứng ngay với lỗi `[FAIL-CLOSED DB TEST GUARD]`, tuyệt đối không báo xanh giả (`04-backend-db-down-negative.log`). |
| 6 | Backend E2E & Real PostgreSQL 16 (`pgvector:pg16` cô lập `:55432`, nạp `V1..V9`) | `npm run test:e2e -- --runInBand` (`QA_LIVE=0`) | `0` | **`17/17` suites chạy thật PASS (`430/430` tests chạy thật PASS, `0` bài tích hợp DB bị skip)** — bao gồm cả 9 tệp `*.integration.e2e-spec.ts` (`V1..V9` positive + negative rollback + `23505` unique index, `BE-A01`, `EBA-114`, `Q19-2 → A` upload `50MB`) (`07-backend-e2e-pg16.log`). |
| 7 | AI Service Pytest trên PostgreSQL 16 (`pgvector:pg16` cô lập `:55432`, đã nạp `V1..V9`) | `pytest --cov=app --cov-report=xml -v` (`QA_LIVE=0`) | `0` | **`782` tests chạy thật PASS** — toàn bộ `test_retrieval_boundary.py`, `test_core_security.py` và kiểm thử đồ thị `Terminal A` trong `test_live_flow2.py` đều chạy thật không skip DB (`08-ai-service-pytest-pg16.log`). |
| 8 | L10N Approval Gate & Unit Test (`T9`) | `node --test scripts/l10n-approval-check.test.mjs` & `node scripts/l10n-approval-check.mjs --release` | `0` | `26/26` unit tests PASS (`05-l10n-unit.log`); `2116/2116` bản dịch approved, `0` lỗi (`06-l10n-release.log`). |
| 9 | Docker Compose Config Validation (`Q19-3 → A`) | `docker compose config --quiet` & `docker compose -f docker-compose.yml -f docker-compose.dev.yml config --quiet` | `0` | Cả cấu hình cô lập mặc định lẫn cấu hình dev override hợp lệ 100% (`06-l10n-release.log`). |
| 10 | Frontend Regression Check (`lint` + `unit` + `build`) | `npm run lint`, `npm test`, `npm run build` (`frontend/`) | `0` | `0` lỗi lint (`09-frontend-lint.log`), `372/372` tests PASS (`10-frontend-unit.log`), `vite build` thành công (`11-frontend-build.log`). |

#### B. Các Bài Kiểm thử ĐƯỢC SKIP CÓ CHỦ ĐÍCH (`SKIPPED BY DESIGN — Opt-in QA_LIVE / Register Open Items`)

- **Backend E2E (`5` suites / `43` tests trong `remediation-01/07-backend-e2e-pg16.log`)**: Là chính xác **5 suite live opt-in thực tế trong `backend/test/`** yêu cầu `QA_LIVE=1` (và `QA_EMBEDDINGS=1` / `QA_AI_DOWN=1` khi kiểm stack + MinIO + AI service + Gemini key thật): `backend/test/feedback-stats.live.spec.ts`, `backend/test/ingestion-pipeline-integration.spec.ts`, `backend/test/material-storage-security.spec.ts`, `backend/test/material-upload.spec.ts` và `backend/test/reasoning-access.live.spec.ts`. Toàn bộ **43 tests** và các hạng mục tồn đọng tương ứng trong Master Completion Register giữ nguyên trạng thái mở (`0` test bị đóng hoặc chuyển sang Post-MVP). Toàn bộ **9/9** suite tích hợp PostgreSQL cốt lõi (`*.integration.e2e-spec.ts`) chạy thật và **PASS (`0` DB skips)**.
- **AI Service Pytest (`3` tests skipped / `794` tests passed trong `remediation-01/08-ai-service-pytest-pg16-minio.log`)**: Sau khi bổ sung dịch vụ MinIO tạm (`ci-minio`), sửa dynamic config trên `test_live_flow1.py` và gating `QA_LIVE=1` cho embedding thật (`F-04`), toàn bộ `test_retrieval_boundary.py`, `test_challenge_retrieval_db.py`, `test_ingestion_edge_live.py` (`10/10`) và `test_live_flow1.py` (`1/1`) đều **chạy thật và PASS trên PostgreSQL 16 + MinIO khi `QA_LIVE=0`**. Chỉ còn **`3` tests** gọi LLM Gemini thật gắn `@pytest.mark.skipif` opt-in sau `QA_LIVE` (`tests/test_challenge_support/test_live_qa015.py` x2 và `tests/test_generation/test_live_flow2.py::test_full_flow2_generation_and_lifecycle` x1).

*(Lưu ý đính chính `F-05`: Mục B của bản `record.md` nộp lần đầu ghi nhầm tên 5 suite BE (`material-ingestion-live`, `case-generation-live`, `challenge-support-live`, `concurrent-attempts-load`, `embedding-latency-bench`) và liệt kê nhầm `test_ingestion_edge_live` / `test_live_flow1` vào nhóm skip `QA_LIVE=1`; đồng thời `docs/DOCUMENTATION-HANDOFF.md` đã được đính chính tách bạch rõ kết quả chạy mới tại `33d9aea` với `485` BE unit / `427` BE E2E / `778` AI offline tái sử dụng từ `RCV-04` (`ef5ca79`, `specs/017-review-study-challenge/record.md`) và cập nhật số lượng khóa L10N `2.116/2.146`)*

#### C. Các Cổng CHƯA XÁC MINH / CHỜ NGHIỆM THU ĐỘC LẬP (`PENDING INDEPENDENT REVIEWER`)

- **`QG2` (Independent Review Re-Verification)**: Đợi `Independent Reviewer` đánh giá lại `F-01`..`F-07` và `CHK004, CHK006, CHK008, CHK011` trên gói remediation.
- **`QG3` (Independent Visual/Runtime Acceptance)**: Implementer đã tự chạy kiểm chứng Docker + Chrome sau sửa lỗi (`remediation-01/13..16`), nhưng kết luận chính thức `QG3` vẫn thuộc thẩm quyền `Independent Reviewer`.
- **`QG5` (GitHub Actions Live Workflow Run trên PR)**: Chưa xác minh trên GitHub Runners vì tuân thủ lệnh chưa commit/push/mở PR trước `QG2–QG4`.

---

## Stage 8 Remediation Batch (`F-01`–`F-07` — `2026-12-06`)

Sau khi `Independent Reviewer` chặn `QG2/QG3` với 7 findings `F-01`..`F-07`, PO cấp quyền remediation batch mở rộng allowlist có kiểm soát sang `frontend/nginx.conf`, `frontend/src/services/materialService.ts` (+ unit test + `frontend/package.json`), `backend/src/common/config/trusted-proxy.ts`, `ai-service/app/ingestion/service.py` (+ test), `ai-service/tests/test_ingestion/test_live_flow1.py`, giữ nguyên `3` tài liệu `SLICE-00` tách commit sau nghiệm thu (`ADR-003` giữ `PROPOSED`).

### 1. Bảng Đối chiếu Khắc phục `F-01` → `F-07`

| Finding | Nguyên nhân gốc xác nhận | Khắc phục triển khai (`T027`–`T033`) | Bằng chứng kiểm chứng mới (`remediation-01/`) |
|---|---|---|---|
| **F-01** | `busboy` kích hoạt limit ngay khi `fileSize === limits.fileSize` (`50 MB`) khiến đúng `50 MB` bị từ chối `400`; `frontend/nginx.conf` đặt `client_max_body_size 50M` chặn cả đúng `50 MB` lẫn `> 50 MB` bằng HTML `413`. | `material.controller.ts` đặt `limits.fileSize = resolveMaxUploadBytes() + 1` (để đúng `maxBytes` đi qua tới `MaterialService` check `file.size > maxBytes` còn `maxBytes + 1 B` bị cắt luồng `400`); `frontend/nginx.conf` nâng `client_max_body_size 52m`. | Unit test biên đúng `1 MB` -> `201` & `1 MB + 1 B` -> `400` (`03-backend-unit.log`); live Nginx Docker đúng `52.428.800 B` valid PDF -> **`201 COMPLETED`** (`chunks=1`), `52.428.801 B` -> JSON **`400 "50MB"`** qua cả Nginx & Direct Gateway (`15-qg3-http-50mb-ratelimit.log`). |
| **F-02** | `RateLimiterGuard` tự cắt `x-forwarded-for.split(",")[0]` nên không tin `req.ip` chuẩn của Express, đồng thời Docker Compose đặt `TRUST_PROXY=false` khiến mọi user sau Nginx dùng chung IP container `frontend`. | Tạo `TrustedProxyResolver` (`backend/src/common/config/trusted-proxy.ts`) chỉ tin proxy trực tiếp ở hop TCP 0 khớp `TRUSTED_PROXY_HOST` (mặc định `frontend`) / `TRUSTED_PROXY_IPS`; `RateLimiterGuard` chỉ dùng `req.ip || req.socket?.remoteAddress` (bỏ đọc thô `x-forwarded-for`). | Express/Supertest HTTP test trong `rate-limiter.guard.spec.ts` (`03-backend-unit.log`); live Docker trực tiếp `:58081` & Nginx `:55175` xoay XFF đều bị chặn **`429`** (#101 / #91), trong khi peer khác sau cùng Nginx vẫn nhận `401` (không khóa đồng loạt) (`15-qg3-http-50mb-ratelimit.log`). |
| **F-03** | `env.validation.ts` chỉ kiểm tra chuỗi cố định cũ của `JWT_SECRET`, bỏ lọt `changeme_generate_a_strong_random_jwt_secret_here` của `.env.example`; `.env.example` thiếu `NODE_ENV=development`. | Kiểm tra `toLowerCase().startsWith("changeme")` cho cả `JWT_SECRET` và `POSTGRES_PASSWORD`; bổ sung `NODE_ENV=development`, `TRUSTED_PROXY_HOST`, `EDUBRANCH_NETWORK_NAME` vào `.env.example`. | Unit test `.env.example` placeholder (`env.validation.spec.ts` — `03-backend-unit.log`); chạy thật `NODE_ENV=production node dist/main.js` với `.env.example` `JWT_SECRET` và `changeme_custom_db_secret` đều thoát `1` (`12-node-dist-main-prod-guard.log`). |
| **F-04** | `test_live_flow1.py` hardcode `localhost:5432`/`9000` và coi khóa giả CI là key thật; `ai-service-ci.yml` & `ci.yml` thiếu MinIO và thiếu fail-closed skip-ban toàn diện. | Cập nhật `test_live_flow1.py` đọc `settings.*` động & gating `QA_LIVE` cho embeddings thật; bổ sung `ci-minio` + biến `MINIO_*` + fail-closed `grep` skip-ban vào `ai-service-ci.yml` và cho cả BE E2E + AI trong `ci.yml`. | `pytest --cov=app -rs -v` với `PG16` + `MinIO` + `GEMINI_API_KEY=ci-fake-key` & `QA_LIVE=0` đạt **`794 passed, 3 skipped`** (`0` infra skips, `test_ingestion_edge_live` `10/10` + `test_live_flow1` `1/1` PASS) (`08-ai-service-pytest-pg16-minio.log`). |
| **F-05** | `DOCUMENTATION-HANDOFF.md` trộn số liệu tái sử dụng từ `RCV-04` (`ef5ca79`) thành chạy mới trên `33d9aea` và sai số khóa L10N `2.026`; `record.md` ghi sai tên 5 suite BE skip & danh sách AI skip. | Đính chính rạch ròi nguồn `RCV-04` (`ef5ca79`) vs chạy mới `33d9aea` + `2.116/2.146` L10N trong `docs/DOCUMENTATION-HANDOFF.md`; sửa chính xác danh mục 5 suite BE (`43` tests) và `3` AI opt-in tests trong `record.md`. | Đối chiếu chéo với `specs/017/record.md`, `specs/018/record.md`, `06-l10n-release.log` (`2116 approved`), `07-backend-e2e-pg16.log` & `08-ai-service-pytest-pg16-minio.log`. |
| **F-06** | `docker-compose.yml` cố định `networks.edubranch_network.name: edubranch_network` gây xung đột khi dựng stack kiểm thử cô lập song song. | Tham số hóa `name: ${EDUBRANCH_NETWORK_NAME:-edubranch_network}` trong `docker-compose.yml` cùng `TRUST_PROXY=${TRUST_PROXY:-true}` và `TRUSTED_PROXY_HOST=${TRUSTED_PROXY_HOST:-frontend}`. | `docker compose -p eba-spec019-qg3 --env-file NUL -f docker-compose.yml up -d --build --wait` dựng sạch **không cần YAML override**, `6/6` container `Healthy`, giữ nguyên volume `casetree-ai_postgres_data` (`13-docker-rebuild-qg3.log`). |
| **F-07** | `AdminService.getSettings` hardcode tĩnh `MAX_SIZE_BYTES`; Frontend `materialService.uploadMaterial` kế thừa timeout global `30s` (< `60s` Gateway); AI `service.py` không kiểm tra trạng thái khi chốt `COMPLETED`, dễ ghi đè `FAILED` nếu Gateway đã timeout. | `AdminService.getSettings` gọi `resolveMaxUploadMb()`; `materialService.ts` đặt `MATERIAL_UPLOAD_TIMEOUT_MS = 75_000`; `ai-service/app/ingestion/service.py` kiểm `WHERE processing_status IN ('PENDING','PROCESSING')` khi update `COMPLETED` và rollback/dọn chunk khi `UPDATE 0` (`StaleIngestionError`). | Unit test `admin.service.spec.ts` (`03`), `materialService.spec.ts` (`10`), `test_ingestion_failure_cleanup.py` (`08`); live Docker kiểm `MAX_UPLOAD_SIZE_MB=25` -> `"25 MB"`, test timeout `150ms` -> `201 FAILED` + AI `ingestion_stale_aborted` + sau `6s` DB giữ nguyên `FAILED` / `chunk_count=0` / `0` chunks rồi khôi phục `50 MB` (`16`). |

### 2. Bảng Kết quả QG1 & Runtime Chạy lại Sau Remediation (`remediation-01/`)

| Hạng mục Kiểm chứng | Mã thoát | Kết quả Quan sát Trực tiếp | Tệp Bằng chứng (`remediation-01/`) |
|---|:---:|---|---|
| Backend `npm run lint` & `npm run build` (`dist/main.js`) | `0` | `0` lỗi lint; tạo đúng `backend/dist/main.js` | `01-backend-lint.log`, `02-backend-build.log` |
| Backend Prod Guard (`node dist/main.js` với `.env.example` secrets) | `1` *(expected)* | Chặn khởi động ngay với `JWT_SECRET` của `.env.example` & `POSTGRES_PASSWORD=changeme_custom_db_secret` | `12-node-dist-main-prod-guard.log` |
| Backend Unit Tests | `0` | **`42/42` suites PASS, `501/501` tests PASS, `0` skipped** | `03-backend-unit.log` |
| Backend DB-Down Fail-Closed Check | `1` *(expected)* | Chặn đứng ngay khi Postgres `:54399` tắt (`0` skip giả xanh) | `04-backend-db-down-negative.log` |
| Backend E2E PG16 (`QA_LIVE=0`) | `0` | **`17/22` suites PASS (`430/430` tests PASS)**; giữ nguyên `5` suites (`43` tests) `QA_LIVE=1` | `07-backend-e2e-pg16.log` |
| AI Service Pytest trên PG16 + MinIO (`QA_LIVE=0`) | `0` | **`794 passed, 3 skipped`** (`0` PG/MinIO infra skips; chỉ 3 LLM opt-in tests) | `08-ai-service-pytest-pg16-minio.log` |
| Frontend `lint` + `unit` + `build` + `l10n --release` | `0` | `oxlint` `0` errors; **`373/373` unit tests PASS (`99` suites)**; `vite build` sạch; L10N `26/26` test & `2116/2116` approved (`30` stale) | `05`, `06`, `09`, `10`, `11` |
| Live Docker Compose + Playwright Google Chrome + HTTP Checks (`F-01, F-02, F-06, F-07`) | `0` | Rebuild `6/6` Healthy; Admin `10.9`/`10.10`, Student Desk `07.2`, Lecturer Upload `201` (VI/EN `1440`/`1024px`, `0px` tràn); `50 MB` `201` vs `+1 B` `400`; `429` anti-spoof + non-blocking peer `401`; timeout `150ms` rollback `StaleIngestionError` giữ `FAILED` / `0` chunks | `13`, `14`, `15`, `16` |

### 3. Gói Bàn giao `QG2/QG3` (Sau Remediation)

- **Bản vá ứng viên hợp nhất mới**: `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-019-2026-12-06/remediation-01/candidate-spec-019-remediation.patch` *(giữ nguyên toàn bộ bằng chứng nộp lần đầu tại thư mục cha không xóa/sửa)*.
- **Bảng băm SHA-256 trạng thái tệp mới**: `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-019-2026-12-06/remediation-01/candidate-fingerprint-remediation-sha256.json`.
- **Phân tách commit sau nghiệm thu**: Theo ủy quyền `QG4` ngày `2026-12-06`, tách riêng Commit 1 cho product code + tests + `specs/019-*` (ghi chú rõ nguồn commits `ff5252d` / `36ee14b` của `HoangNam2464 <hoangnam01012005@gmail.com>` từ PR `#103`, bảo toàn Jira assignee `Đức Anh Nguyễn` cho `EBA-85`/`EBA-99`, không sinh trailer email giả `.local`) và Commit 2 cho `AGENTS.md` + tài liệu `SLICE-00` + `docs/master-execution/` + `specs/020-*`.

---

## Independent Re-Review (`QG2`) & Browser First Acceptance (`QG3`) — Verified `2026-12-06`

- **Phiên `Independent Reviewer (QG2)` độc lập** (`conversationId: 6891040a-5c04-4a98-bbc3-09c4a74893ef`, tách biệt hoàn toàn ngữ cảnh với phiên Implementer):
  - **Đối chiếu tính hợp lệ theo quy chuẩn dự án (`02-agent-operating-policy.md §3, §6, §10` & `FEATURE-DELIVERY-WORKFLOW.md §5 QG2, §7`)**: Quy chuẩn dự án yêu cầu bắt buộc *"người đánh giá không bao giờ là người vừa viết bản thay đổi đó (`the reviewer of a change is never its implementer`; dùng agent/phiên tách biệt)"* và không bắt buộc đổi họ nhà cung cấp LLM riêng. Phiên subagent `spec-independent-reviewer` (`6891040a`) được khởi tạo mới hoàn toàn sau khi mã remediation đã hoàn tất ở phiên trước, không sửa bất kỳ tệp mã sản phẩm nào, tự kiểm chứng lại toàn bộ diff và chạy lại độc lập bộ test trên CSDL cô lập → **Đủ tư cách chuẩn mực làm `Independent Reviewer` hợp lệ; kế thừa trực tiếp kết quả `QG2: PASS` không kiểm toán lại từ đầu**.
  - Xác minh trước review: `72/72` tệp khớp SHA-256 (`b46162a4618d823ae34a10ee0617ad45a8283fbb6cb28065c9941f2af6af4c1d`), patch `ed2a4ccb834edcbcf276e3c609dfa038ef00a3bfc380a7804e58351d87d30fe9`, `0` tệp ngoài allowlist, `git diff --check HEAD` `exit 0`.
  - Đánh giá độc lập mã nguồn & chạy lại kiểm thử trên DB cô lập `edubranch_qg2_reverify` (`D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-019-2026-12-06/independent-re-review-qg2/`): Backend `lint` `0`, `build` `dist/main.js` `0`, prod secret guard `exit 1` x3, unit `501/501 PASS`, DB-down fail-closed `exit 1`, E2E PG16 `430/430 PASS` (`0` DB skips, giữ `5` suites / `43` tests `QA_LIVE=1` ở trạng thái `OPEN`); AI `pytest` PG16+MinIO `794 passed, 3 skipped` (`0` PG/MinIO skips, giữ `3` LLM opt-in tests ở trạng thái `OPEN`); Frontend `lint` `0`, unit `373/373 PASS`, `build` `0`, L10N `--release` `exit 0` (`2.116/2.116 APPROVED`); HTTP boundary probes (`52.428.800 B` -> `201`, `52.428.801 B` -> JSON `400 "50MB"` qua cả Nginx `:55175` & `:58081`, bad magic -> `400`, 5x non-UUID -> `400`, XFF anti-spoof -> `429` và peer khác sau Nginx vẫn `401`).
  - Đã cập nhật `checklists/security-db-ci.md` đạt **`24/24 [x]`** → **`QG2: PASS`**.
- **Phiên `Browser QA (QG3)` trên Google Chrome thật** (`conversationId: 344297e2-b696-475c-b5a7-f841c88b6772`, `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-019-2026-12-06/browser-live-qg3/`):
  - Thao tác trực tiếp qua form đăng nhập thật trên stack 6 dịch vụ `http://127.0.0.1:55175` với dữ liệu học phần đại học (`BUS302` 3 SV ghi danh, `LAW204` direct-link): xác nhận `100% PASS` cho `BE-A01`, `Q19-1 → B` (`Bài làm đang dở = 2`, `Lớp học đã tham gia = 1`, `0` lặp thẻ, bền vững sau reload), chặn `403` `/admin/logs` với SV, từ chối `400` tệp sai chữ ký & tải thành công `201` PDF thật (`1 đoạn trích`, bền vững sau reload), `400` `ErrorState` khi sai UUID, tìm kiếm nhãn VI/EN trên `10.9` (`Khóa tài khoản` `2`, `Sai mật khẩu` `1`, `Account locked` `2`, `Wrong password` `1`), hiển thị `50 MB` trên `10.10`, `0` lỗi console/`5xx`, `overflowPx = 0` cấp trang ở `1440px` & `1024px` (VI/EN).
  - Ghi nhận minh bạch **`3` OPEN UI findings** ngoài allowlist của `Spec 019` (`UI-SD-01` sót chuỗi `"Lượt làm #1"` trên `07.2` `EN` & `UI-SD-02` nhãn thẻ KPI trên `07.2` tràn viền thẻ `+14..19px` riêng ở `EN 1024px` — đã xác nhận không tràn ở `1280px`/`1920px` → phân bổ về `Spec 026`; `UI-MAT-01` nhãn phụ modal upload khi HTTP `400` → phân bổ về `Spec 022`) cùng 2 quan sát hồi quy mới ở lượt bổ sung (`UI-ADM-01` gộp vào `RUN-06` ở `Spec 021` cho nút Đăng xuất Admin về `/admin/login`; `UI-DC-01` ở `Spec 024` cho request phụ lấy tên học phần của direct-link case).
  - **Lượt Kiểm thử Bổ sung (`browser-live-qg3-supplement/`, tuân thủ `Addendum §1, §2, §6`)**: Bổ sung trọn vẹn các độ rộng bắt buộc **`1280x800`**, **`1920x1080`** (`VI/EN`, `overflowPx = 0` toàn bộ) và **`390x844`** trên `/login` & `/admin/login` (`overflowPx = 0`); kiểm chứng **Đăng xuất → Chặn route → Đăng nhập lại** trên cả 3 vai trò; tải **2 tệp `.docx` thật** (`De-cuong-Hoc-phan-BUS302.docx`, `Tai-lieu-Tam-Xoa-BUS302.docx` → `201 COMPLETED`) + **xóa 1 tệp qua Modal xác nhận** + `F5` reload; lọc dropdown `"Đăng nhập"` (`10/16` sự kiện) + phân trang (`Trang 2` `6/16`) + mở/đóng Modal chi tiết sự kiện bằng phím `Escape` + kiểm chứng cột `"Mã"` ẩn ở `1279px` và hiện ở `>=1280px` trên `10.9`; regression đi cây từ `07.2` vào cả `BUS302` lẫn direct-link `LAW204` (`0` lỗi console JS, `0` `5xx`).
  - **Phân loại chuẩn mực**: **`AGENT AUTONOMOUS BROWSER QA — QG3: PASS WITH CONDITIONS`** *(không ghi thành `Human UAT` hay `PO trực tiếp nghiệm thu`; hồ sơ đầy đủ tại [qg4-dossier.md](qg4-dossier.md) sẵn sàng tích hợp ngay khi PO cấp quyền batch `QG4 + QG6`)*.

---

## `QG4` → `QG7` Integration & Post-Merge Verification Complete (`PR #114` → `develop` @ `fa78101`, `2026-12-06`)

- **Ủy quyền PO (`EDUBRANCH AI — BATCH AUTHORIZATION & CONTINUOUS EXECUTION §1`, `2026-12-06`)**: Chấp thuận `QG4 PASS WITH CONDITIONS` (không ghi nhận là `Human UAT`) và cấp quyền thực hiện liên tục Commit → Push → PR → `QG5` → `QG6` Merge → `QG7` hậu kiểm trên `develop` → đồng bộ Jira.
- **Commits & Pull Request `#114`** (`https://github.com/HoangNam2464/EduBranch-AI/pull/114`):
  - `f08ca93`: `fix(backend): harden core security, v9 schema cleanup and fail-closed ci gates [BE-001][BE-005][BE-029][BE-032][OPS-001][QA-020]`
  - `a4987ac`: `docs(docs): add option-d master execution suite, 06-12 handoff and spec-020 plan`
  - `3917657`: `fix(ci): use public cgr.dev/chainguard/minio image for ephemeral ci storage [OPS-001][QA-020]`
- **`QG5` GitHub Actions CI (`100% GREEN`)**: `Backend CI / NestJS Build & Test` (`SUCCESS`), `AI Service CI / FastAPI Tests (Python 3.12)` (`SUCCESS`), `Frontend CI / React Build (Node 20)` (`SUCCESS`).
- **`QG6` Merge into `develop`**: Hợp nhất thành công vào `develop` tại commit **`fa781014e38e4ce3dcdabaff9a9d66069d7b5068` (`fa78101`)**.
- **`QG7` Post-Merge Verification trên `develop` @ `fa78101`** (`D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-019-2026-12-06/post-merge-qg7-fa78101/`):
  - Kỹ thuật: `l10n --release` (`exit 0`), Backend `lint`/`build` (`exit 0`), Unit `42/42` (`501/501`), PG16 E2E `17/17` (`430` passed), AI `pytest` PG16+MinIO `794 passed, 3 skipped`, Frontend `lint` (`0` errors) + Unit `99/99` (`373/373`) + `build` (`exit 0`), Docker `6/6 Healthy`.
  - **`Agent Post-Merge QG7 Browser Smoke`** (`344297e2`): Kiểm chứng trực tiếp trên Chrome qua cả 3 vai trò (`Student` `07.2` `Bài làm đang dở = 2` + `F5`, `Lecturer` `02.3–02.5` PDF+DOCX `50 MB` + `F5`, `Admin` `10.9` tìm kiếm nhãn `VI/EN` & `10.10` `50 MB`; `0` lỗi JS, `0` lỗi `4xx`/`5xx` trên `73` requests).
- **Đồng bộ Live Jira (`twg` trên `hoangnam2005.atlassian.net`)**: Đã chuyển **`EBA-85` (`OPS-001`)** và **`EBA-97` (`BE-029`)** sang **`Done`** (bảo toàn nguyên vẹn Assignee gốc `Đức Anh Nguyễn`), đồng thời gắn biên bản bằng chứng `QG7` lên `EBA-5, 18, 27, 90, 99, 103, 104` (giữ nguyên trạng thái đang mở cho các issue còn hạng mục thuộc `Spec 021/025/026`).
