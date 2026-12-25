# BẢN PHỤ LỤC TỔNG HỢP SỐ LIỆU CHO HỒ SƠ WORD & EXCEL (HẠN NỘP `06/12/2026` — BASELINE `fa78101`)

> - **Document Class**: `[TEAM HANDOFF COMPANION — VERIFIED BASELINE fa78101]`
> - **Mục đích**: Cung cấp bảng số liệu định lượng chuẩn xác `100%` theo baseline chính thức đã nghiệm thu `origin/develop` @ **`fa781014e38e4ce3dcdabaff9a9d66069d7b5068`** (`PR #114` merged & `QG7 PASS`) để **Ngọc Đức** (đầu mối `QA-024` / `EBA-106`) và các thành viên điền trực tiếp vào **Báo cáo Word (SRS, SAD, Database/ERD, Test Report, User Guide)** và **Sổ theo dõi Excel (Sprint Backlog, Traceability, Test Summary, Member Contribution)** trước `21h00` ngày `06/12/2026` mà không phải chờ `Spec 020–027` hoàn tất.
> - **Bộ hồ sơ bàn giao đầy đủ 14 hạng mục trên ổ `D:`**: `D:/CAPSTONE_2026/DOCUMENTATION-SUBMISSION-2026-12-06/` *(gồm 8 tài liệu Markdown chi tiết, script seed SQL, 6 sơ đồ `.mmd`/`.png`/`.svg` và 24 ảnh chụp màn hình `1440px` `VI`)*.
> - **Tài liệu gốc đi kèm**: [DOCUMENTATION-HANDOFF.md](../DOCUMENTATION-HANDOFF.md).

---

## 1. Quy tắc Ghi Trạng thái Trung thực Khi Nộp Hồ sơ Ngày `06/12/2026`

1. **Chỉ ghi `"Completed / Đã triển khai & Xác minh"`** cho các chức năng, API và bảng dữ liệu đang chạy thực tế trên `origin/develop` @ `fa78101` (xem Bảng 2 & Bảng 3 bên dưới).
2. **Với 10 chức năng nâng cao của Phương án D** (`Spec 020` → `Spec 025`: Màn `02.7` đọc danh sách đoạn trích, AI sinh `Review Study`, Google/MS OAuth, Quên mật khẩu qua email, `Remember Me`, `Case Versioning`, AI gợi ý nhận xét GV, Biểu đồ Admin `7d/30d`, Hạn nộp & Thông báo nhắc hạn): ghi thống nhất trạng thái **`"Approved Scope — In Progress (Final Product Completion Phase 06/12–15/12)"`**. **Baseline tài liệu đợt nộp `06/12/2026` đã được PO chốt cố định tại `fa781014e38e4ce3dcdabaff9a9d66069d7b5068` (gói gửi thành viên: `D:/CAPSTONE_2026/DOCUMENTATION-SUBMISSION-2026-12-06.zip`) — không thay đổi chạy theo các Spec hợp nhất sau mốc này.**
3. **Với `Human UAT` người dùng thật (`QA-017`/`EBA-82`), WCAG toàn diện (`QA-018`/`EBA-83`), Đo tải có AI thật (`QA-016`/`EBA-81`) và Triển khai máy chủ Production (`QA-019`/`EBA-84`)**: ghi rõ **`"Scheduled before Final Defense 15/12"`** — tuyệt đối không ghi `Agent Autonomous Browser QA` thành `Human UAT`.

---

## 2. Bảng Số liệu Tổng hợp Tiến độ Dự án Cho File Excel (`Project & Jira Summary @ fa78101`)

| Chỉ số Theo dõi Trên Excel | Con số Chính xác @ `fa78101` (`06/12/2026`) | Diễn giải Chi tiết Để Ghi Chú Trong Sheet Tổng hợp |
|---|---:|---|
| **Quy mô Kế hoạch Gốc (`Proposal V1.2`)** | **`4` Sprints · `84` Tasks · `336` SP** | Khớp bản chuẩn `docs/C1SE_65-EduBranch-AI-Proposal_V1.2.docx` (`a85279c6...`). |
| **Tổng số Canonical Jira Issues (`EBA`)** | **`105` issues** (`EBA-1`..`EBA-106`, khuyết `EBA-13`) | Bao gồm `84` tasks gốc + `21` tasks mở rộng MVP. |
| **Phân bổ Trạng thái Live Jira tại `fa78101`** | **`68` `Done` · `21` `review` · `15` `In Progress` · `1` `To Do`** | Tổng cộng `68 + 21 + 15 + 1 = 105` issues (`EBA-85` & `EBA-97` vừa chuyển `Done` sau `QG7` của `PR #114`; `EBA-83` WCAG ở `To Do`). |
| **Số Phân hệ Nghiệp vụ Cốt lõi (`REQ-01..16`)** | **`14 / 16` Vận hành thực tế** (`PASS WITH CONDITIONS`) | `14` cụm yêu cầu chạy đầu-cuối trên Docker; `REQ-02` (OAuth/Reset Email) thuộc `Spec 021` và `REQ-16` (UAT/WCAG/Prod) thuộc `Spec 026–027`. |
| **Số Bảng CSDL Nghiệp vụ Hoạt động (`V1..V9`)** | **`17` bảng nghiệp vụ** (+ `1` `schema_migrations` = `18` bảng vật lý) | Nguồn duy nhất tại `backend/migrations/V1..V9` (`4` bảng khung V1 rỗng đã xóa sạch ở `V9`; **`0` bảng rác**). |
| **Số Endpoints HTTP Thực tế Trên Mã Nguồn** | **`66` REST `/api/v1/*`** + **`5` Internal AI** (`= 71` tổng) | Đếm chính xác từng `@Get/@Post/@Put/@Patch/@Delete` trên `16` NestJS Controllers và `5` FastAPI routes (`05-API-CATALOG-FA78101.md`). |
| **Độ phủ Song ngữ Giao diện (`VI / EN`)** | **`2.116 / 2.116` khóa EN active `APPROVED`** | Cổng `l10n-approval-check.mjs --release` đạt `exit 0` (`30` khóa `STALE` kế thừa). |

---

## 3. Bảng Tổng hợp Kết quả Kiểm thử Chạy Mới 100% Tại `fa78101` (`QA-024`)

| Tầng / Loại Kiểm thử | Số lượng Bài đạt (`PASS`) | Bài Skip Có Chủ đích | Nguồn Thực thi & Ghi chú Cho Báo cáo Test (`post-merge-qg7-fa78101/`) |
|---|---:|---:|---|
| **GitHub Actions Cloud CI (`PR #114`)** | **`4 / 4` Workflows `SUCCESS`** | `0` | Chạy trên Ubuntu 24.04 với `pgvector:pg16` + `cgr.dev/chainguard/minio` fail-closed. |
| **Backend Unit Tests (`Jest` @ `fa78101`)** | **`501 / 501` PASS** (`42` suites) | `0` | Chạy mới trực tiếp trên `fa78101` (`04-backend-unit.log`). |
| **Backend PostgreSQL 16 HTTP E2E (`@ fa78101`)** | **`430 / 430` PASS** (`17` suites) | **`43` tests** (`5` suites `QA_LIVE=1`) | Chạy mới với `V1..V9` fail-closed (`05-backend-e2e-pg16.log`; `43` bài opt-in giữ `OPEN` cho `BLOCK 05–06`). |
| **AI Service PG16 + MinIO (`pytest` @ `fa78101`)** | **`794` PASS** | **`3` tests** (`QA_LIVE` LLM) | `0` skip hạ tầng DB/MinIO (`06-ai-pytest-pg16-minio.log`). |
| **Frontend Unit & Build (`tsx --test` & `vite`)** | **`373 / 373` PASS** (`99` suites) | `0` | `oxlint` `0` errors, `vite build` sạch (`07..09-frontend-*.log`). |
| **Agent Autonomous Browser QA (Chrome Thật)** | **`PASS`** (`Admin`, `Lecturer`, `Student`) | `0` | Kiểm chứng `390/1024/1280/1440/1920px` `VI/EN`, tải PDF+DOCX `50 MB`, Bàn học `Q19-1 → B`, Admin `10.9`/`10.10` (`0` lỗi JS, `0` lỗi `5xx` — **không phải `Human UAT`**). |

---

## 4. Bảng Tổng hợp Phân công & Đóng góp 5 Thành viên Tại `fa78101`

| Thành viên | Vai trò Chính | Jira Issues (`105`) | Cụm Công việc & Đóng góp Đã Xác minh Trên Repo / Jira (`fa78101`) |
|---|---|---:|---|
| **Nguyễn Hoàng Nam** | Product Owner · AI/RAG Architect · QA Lead | `45` | Kiến trúc hệ thống & CSDL `V1..V9`, toàn bộ `ai-service` (PDF/DOCX → `pgvector` HNSW → `gemini-3.5-flash` `Terminal A` & Socratic Challenge 2 vòng), Evaluation Rubric & CSV ẩn danh (`BE-033`), thiết kế Figma (`DES-001..015`), CI fail-closed & kiểm thử tích hợp/bảo mật (`QA-001..023`, `PR #76–#114`). |
| **Nguyễn Đức Anh** | Backend Gateway & Infrastructure Engineer | `25` | Các module NestJS API Gateway: Auth/JWT/RBAC (`BE-001, 002`), Course & Enrollment (`BE-003, 029, 030`), Material & MinIO (`BE-005, OPS-002, 003`), Case Lifecycle & Tree Persistence (`BE-016..019`), Attempts / Reasoning / Review / Feedback / Statistics (`BE-020..026, 028`), Profile & Admin APIs (`BE-031, 032`), `MigrationRunner` (`OPS-001`), đo tải 50 SV (`13a99f9`) & fail-closed RAG (`908df48`). |
| **Nguyễn Hướng** | Frontend Engineer (Lecturer, Review Study, Rubric & Admin UI) | `17` | Auth Portal (`FE-002, 024`), Courses & Materials (`FE-003..006, 026`), AI Studio & Case Governance (`FE-007, 009, 011`), Review Study & Statistics (`FE-018..020, 022`), Lecturer Dashboard (`FE-027`), Rubric Evaluation UI (`FE-029`), Admin Management Pages (`FE-032`). |
| **Nguyễn Đức Bảo Hy** | Frontend Engineer (SPA Architecture, Branching Player & Student UI) | `15` | Kiến trúc `paths.ts` SSOT, `AppShell` & i18n (`FE-001, 023, 025`), Canvas ReactFlow (`FE-008, 010`), `Branching Case Player` 3 pha (`FE-012..017`), `AI Challenge Support` UI (`FE-021`), Student Desk & Enrollment (`FE-028`), Profile (`FE-030`) & Admin Overview (`FE-031`). |
| **Ngọc Đức** | QA Documentation, UAT & Operational Readiness | `3` | Tổng hợp hồ sơ tài liệu bàn giao kỹ thuật/kiểm thử Word & Excel, Test Cases & User Guide (`QA-024` / `EBA-106`), kế hoạch UAT người dùng thật (`QA-017` / `EBA-82`) và sẵn sàng vận hành/demo (`QA-019` / `EBA-84`). |
