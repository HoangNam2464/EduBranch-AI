# BẢN PHỤ LỤC TỔNG HỢP SỐ LIỆU CHO HỒ SƠ WORD & EXCEL (HẠN NỘP `06/12/2026`)

> - **Document Class**: `[TEAM HANDOFF COMPANION — VERIFIED BASELINE 33d9aea]`
> - **Mục đích**: Cung cấp bảng số liệu định lượng chuẩn xác `100%` theo baseline `origin/develop` @ `33d9aea5bc5af51b060f31c9c699a462c0d67670` để **Ngọc Đức** (đầu mối `QA-024` / `EBA-106`) và các thành viên điền trực tiếp vào **Báo cáo Word (SRS, SAD, Database/ERD, Test Report, User Guide)** và **Sổ theo dõi Excel (Sprint Backlog, Traceability, Test Summary, Member Contribution)** ngay trong ngày `06/12/2026` mà không phải chờ Phương án D hoàn tất.
> - **Tài liệu gốc đi kèm**: [DOCUMENTATION-HANDOFF.md](../DOCUMENTATION-HANDOFF.md) *(chứa đầy đủ sơ đồ Mermaid kiến trúc, ERD 17 bảng nghiệp vụ và danh mục API chính xác)*.

---

## 1. Quy tắc Ghi Trạng thái Trung thực Khi Nộp Hồ sơ Ngày `06/12/2026`

1. **Chỉ ghi `"Completed / Đã triển khai & Xác minh"`** cho các chức năng, API và bảng dữ liệu đang chạy thực tế trên `origin/develop` @ `33d9aea` (xem Bảng 2 & Bảng 3 bên dưới).
2. **Với 10 chức năng nâng cao của Phương án D** (Google/MS OAuth, Quên mật khẩu qua email, `Remember Me`, Màn `02.7` đọc danh sách đoạn trích, AI sinh `Review Study`, `Case Versioning`, AI gợi ý nhận xét GV, Biểu đồ Admin `7d/30d`, Hạn nộp & Thông báo nhắc hạn): ghi thống nhất trạng thái **`"Approved Scope — In Progress (Final Product Completion Phase 06/12–15/12)"`**, tuyệt đối không ghi thành đã hoàn thành tại mốc `06/12`.
3. **Với UAT người dùng thật (`QA-017`/`EBA-82`), WCAG toàn diện (`QA-018`/`EBA-83`), Đo tải có AI thật (`QA-016`/`EBA-81`) và Triển khai máy chủ Production (`QA-019`/`EBA-84`)**: ghi rõ **`"In Progress / Scheduled before Final Defense 15/12"`**.

---

## 2. Bảng Số liệu Tổng hợp Tiến độ Dự án Cho File Excel (`Project & Jira Summary @ 33d9aea`)

| Chỉ số Theo dõi Trên Excel | Con số Chính xác @ `33d9aea` (`06/12/2026`) | Diễn giải Chi tiết Để Ghi Chú Trong Sheet Tổng hợp |
|---|---:|---|
| **Quy mô Kế hoạch Gốc (`Proposal V1.2`)** | **`4` Sprints · `84` Tasks · `336` SP** | Khớp bản chuẩn `docs/C1SE_65-EduBranch-AI-Proposal_V1.2.docx` (`a85279c6...`). |
| **Tổng số Canonical Jira Issues (`EBA`)** | **`105` issues** (`EBA-1`..`EBA-106`, khuyết `EBA-13`) | Bao gồm `84` tasks gốc + `21` tasks mở rộng MVP (Enrollment/Student Desk, Lecturer Dashboard, Admin Portal, Evaluation Rubric, Restructure, OAuth/Docs). |
| **Phân bổ Trạng thái Live Jira tại `06/12`** | **`66` `Done` · `23` `review` · `15` `In Progress` · `1` `To Do`** | Tổng cộng `66 + 23 + 15 + 1 = 105` issues (`EBA-83` WCAG là mục duy nhất ở `To Do`; trong `66` mục `Done` có `11` mục FE sẽ được bổ sung biên bản QG7 / hoàn thiện biểu đồ `EBA-95` ở chặng hoàn thiện). |
| **Số Phân hệ Nghiệp vụ Cốt lõi (`REQ-01..16`)** | **`14 / 16` Vận hành thực tế** (`PASS WITH CONDITIONS`) | `14` cụm yêu cầu chạy đầu-cuối trên Docker; `REQ-02` (OAuth/Reset Email) mới có UI và `REQ-16` (UAT/WCAG/Prod) thực hiện ở chặng về đích `06/12–15/12`. |
| **Số Bảng CSDL Nghiệp vụ Hoạt động (`V1..V8`)** | **`17` bảng nghiệp vụ** (+ `1` `schema_migrations`) | Nguồn duy nhất tại `backend/migrations/V1..V8` (4 bảng khung V1 rỗng được dọn ở `V9` sau mốc `06/12`). |
| **Số Endpoints REST Công khai (`/api/v1/*`)** | **`49` endpoints** (+ `4` internal `/internal/v1/*`) | Toàn bộ giao tiếp trình duyệt đi qua `/api/v1/*`; FastAPI AI Service cô lập nội bộ bằng `X-Internal-API-Key`. |
| **Độ phủ Song ngữ Giao diện (`VI / EN`)** | **`2.116 / 2.116` khóa EN active `APPROVED`** | Cổng `l10n-approval-check.mjs --release` đạt `exit 0` (`2.146` khóa trong sổ, gồm `30` khóa `STALE` kế thừa). |

---

## 3. Bảng Tổng hợp Kết quả Kiểm thử Cho Sheet `Test Summary & QA Report` (`QA-024`)

> **Lưu ý quan trọng**: Tách bạch rõ kết quả **chạy mới trực tiếp trên `33d9aea`** và kết quả **tái sử dụng có đối chiếu SHA từ `RCV-04` (`ef5ca79`, tổ tiên trực tiếp của `33d9aea`)** đúng như Mục 5 của `DOCUMENTATION-HANDOFF.md`.

| Tầng / Loại Kiểm thử | Số lượng Bài đạt (`PASS`) | Bài Skip Có Chủ đích | Nguồn Thực thi & Ghi chú Cho Báo cáo Test |
|---|---:|---:|---|
| **Frontend Unit & Component Tests (`Vitest`)** | **`372 / 372` PASS** (`98` suites) | `0` | Chạy mới trực tiếp trên `33d9aea` (`lint` & `vite build` đạt `exit 0`). |
| **Kiểm thử Giao diện Chrome Thật (`VI/EN`, `1440px` & `1024px`)** | **`62 / 62` kịch bản màn hình** | `0` | Chạy mới trên `33d9aea` qua Admin, Lecturer, Student (`0px` tràn ngang ở Desktop/Tablet). |
| **Kiểm thử Bảo mật & Phân quyền Trực tiếp (`Security Probes`)** | **`16` kịch bản** (`P01`–`P16`) | `0` | Xác minh chặn `401`, `403` RBAC, `INV-01` (`PUBLISHED`-only), chống IDOR chéo GV/SV, ẩn `consequence` ở pha Experience (ghi nhận 3 điểm `BE-A01, A03, A06` sửa ngay ở `SLICE-01`). |
| **Kiểm thử Live Google Gemini Thật (`gemini-3.5-flash` & `768d`)** | **`4 / 4` luồng E2E AI thật** | `0` | Nạp PDF (`4,32s`), nạp DOCX (`1,20s`), sinh Branching Case 5 nodes (`12,49s`), phản biện Socratic 2 vòng (`20,08s` / `6,15s`) + chặn vòng 3 `409`. |
| **Backend Unit Tests (`Jest` — nguồn `RCV-04` @ `ef5ca79`)** | **`485 / 485` PASS** (`42` suites) | `0` | Tái sử dụng từ `specs/017/record.md` (`ef5ca79`); *(trên nhánh khắc phục `Spec 019` hôm nay đã nâng lên `501/501 PASS`)*. |
| **Backend PostgreSQL 16 HTTP E2E (`nguồn RCV-04` @ `ef5ca79`)** | **`427 / 427` PASS** (`17` suites) | **`43` tests** (`5` suites `QA_LIVE=1`) | `5` suites opt-in yêu cầu bật đồng thời MinIO + AI + khóa Gemini thật (`QA_LIVE=1`). |
| **AI Service Offline & `pgvector` PG16 (`pytest` @ `ef5ca79`)** | **`778` PASS** | Tách `4` suites live/MinIO | Tái sử dụng từ `specs/017/record.md`; *(trên nhánh `Spec 019` hôm nay đã nâng lên `794 passed, 3 skipped`)*. |

---

## 4. Bảng Tổng hợp Phân công & Đóng góp Thành viên Xác minh Tại `33d9aea` (Cho Sheet `Member Contribution`)

| Thành viên | Vai trò Chính | Cụm Công việc & Đóng góp Đã Xác minh Trên Repo / Jira (`33d9aea`) |
|---|---|---|
| **Nguyễn Hoàng Nam** | Product Owner · AI/RAG Architect · QA Lead | Thiết kế kiến trúc tổng thể & CSDL, đường ống FastAPI RAG/Ingestion/Retrieval (`PDF/DOCX → pgvector`), AI Case Generation (`Terminal A`) & Socratic Challenge Support (`gemini-3.5-flash`), module Evaluation Rubric & CSV ẩn danh (`BE-033`), thiết kế UI/UX nền tảng (`DES-001..015`), cổng kiểm duyệt L10N & hệ thống kiểm thử tích hợp/bảo mật (`QA-001..023`). |
| **Nguyễn Đức Anh** | Backend Gateway & Infrastructure Engineer | Phát triển các module NestJS API Gateway cốt lõi: Auth/JWT/RBAC (`BE-001, 002`), Course & Enrollment (`BE-003, 029, 030`), Material & MinIO (`BE-005, OPS-002, 003`), Case Lifecycle & Tree Persistence (`BE-016..019`), Branching Attempt / Reasoning / Review Study / Feedback / Statistics (`BE-020..026, 028`), User Profile & Admin APIs (`BE-031, 032`), `MigrationRunner` (`OPS-001`). |
| **Nguyễn Hướng** | Frontend Engineer (Lecturer, Review Study, Rubric & Admin UI) | Giao diện cổng Giảng viên & Quản trị: Auth Portal (`FE-002, 024`), Courses & Materials (`FE-003..006, 026`), AI Studio & Case Governance (`FE-007, 009, 011`), Review Study Student/Feedback & Statistics (`FE-018..020, 022`), Lecturer Dashboard (`FE-027`), Rubric Evaluation UI (`FE-029` — ghi nhận đúng tác giả thực hiện), Admin Management Pages (`FE-032`). |
| **Nguyễn Đức Bảo Hy** | Frontend Engineer (Architecture, Branching Player & Student UI) | Tái cấu trúc kiến trúc Frontend `paths.ts` SSOT, `AppShell` & i18n (`FE-001, 023, 025`), Canvas cây quyết định ReactFlow (`FE-008, 010`), toàn bộ luồng Sinh viên `Branching Case Player` 3 pha (`FE-012..017`), Dedicated Challenge Support UI (`FE-021`), Student Desk & Enrollment UI (`FE-028`), Profile (`FE-030`) & Admin Overview (`FE-031`). |
| **Ngọc Đức** | QA Documentation, UAT & Operational Readiness | Đầu mối tổng hợp hồ sơ tài liệu bàn giao kỹ thuật/kiểm thử, ma trận truy vết Word/Excel & User Guide sơ bộ (`QA-024` / `EBA-106`), điều phối kế hoạch UAT người dùng thật (`QA-017` / `EBA-82`) và sẵn sàng vận hành/demo (`QA-019` / `EBA-84`). |

*(Lưu ý tuân thủ `Q6`: Tài khoản phụ `THT154 <thangth.23ns@vku.udn.vn>` trên 1 commit lịch sử `f6436a8` được giữ nguyên nhãn `UNKNOWN` trong biên bản kỹ thuật cho đến khi thành viên xác nhận danh tính chính thức, không tự ý gộp tên).*
