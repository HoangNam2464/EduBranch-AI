# EDUBRANCH AI — FEATURE DELIVERY & QA BOARD (`F01–F35`)

> - **Document Class**: `[MASTER EXECUTION — 35-SCOPE DELIVERY & QA TRACKING BOARD]`
> - **Cập nhật mới nhất**: `2026-12-07` (`35/35` phạm vi hợp nhất trên `origin/develop` @ `31c438b` + hậu kiểm `Spec 027`)
> - **Nguồn đối chiếu gốc**: Kế thừa trực tiếp `35` phạm vi chức năng (`F01–F35`) từ `D:/CAPSTONE_2026/EDUBRANCH-INDEPENDENT-QA-AUDIT-2026-12-06.md` (§3), cập nhật theo chuỗi hợp nhất liên tục trên `origin/develop`:
>   - **Wave 1 (`Spec 019`)**: `PR #114` → `fa78101` (`4` IDs: `F08, F21, F25, F26`) — `QG7 PASS`
>   - **Wave 2 (`Spec 020`)**: `PR #115` → `72bee84` (`6` IDs: `F09, F10, F11, F12, F19, F35`; tổng Wave 1+2 = **`10` IDs**) — `QG7 PASS`
>   - **Wave 3 (`Specs 021–023`)**: `PR #116` → `ee30250` (`V11`), `PR #117` → `cddc7f3` (`V12`), `PR #118` → `2fb25c1` (`V13`) — `QG7 PASS`
>   - **Wave 4 (`Specs 024–025`)**: `PR #119` → `ebf98d7` (`V14`, `QG7 PASS`) & `PR #120` → `f63b87e` (`V15`, `QG7 PASS`)
>   - **Wave 5 (`Spec 026` + `Spec 027`)**: `PR #121` → `31c438b` (`Spec 026`, `QG7 PASS`) + `Spec 027` (`43` BE `QA_LIVE` + `3` AI `QA_LIVE` + `QA-016` Load + `QA-018` WCAG 2.1 AA + `QA-019` Clean-Room)
> - **Quy tắc Phân tách Trạng thái (`AGENTS.md Rule 8`)**: `Agent Autonomous Browser QA ≠ Team QA / Human UAT`; `Local OIDC / Mailpit PASS ≠ Cloud OAuth / Production SMTP PASS`.

---

## Bảng Tổng hợp 35 Phạm vi Chức năng (`F01` → `F35`)

| ID | Tên chức năng | Vai trò | Trạng thái trên `origin/develop` | Bằng chứng `QG7` & `Agent Autonomous Browser QA` | Trạng thái Bàn giao Team QA | Ghi chú / Ranh giới Còn lại |
|---|---|---|---|---|---|---|
| **F01** | Đăng ký / Đăng nhập Email-Mật khẩu, Mã SV & Khoa, Duyệt GV | GV, SV, Admin | **`MERGED` (`ee30250` — `PR #116` `Spec 021`)** | `QG7` `V11` E2E + Chrome Smoke `4/4 PASS` | **`READY FOR TEAM QA NOW` (Wave 3A)** | Cloud OAuth theo dõi riêng ở `F27`. |
| **F02** | JWT, RBAC, Cách ly Chủ sở hữu & Cổng `/admin/login` | Admin, GV, SV | **`MERGED` (`ee30250` — `PR #116` `Spec 021`)** | `QG7` `RUN-06` + `UI-ADM-01` + `403 LECTURER_NOT_VERIFIED` `PASS` | **`READY FOR TEAM QA NOW` (Wave 3A)** | Đã đóng `RUN-06` & `UI-ADM-01`. |
| **F03** | Admin Quản lý Tài khoản, Duyệt GV, Khóa/Mở & KPI Tức thời | Admin | **`MERGED` (`ee30250` `PR #116` & `PR #120` `Spec 025`)** | `QG7` `Spec 021` + `QG3/QG7` `Spec 025` (`FE-A03` KPI `0ms`) `PASS` | **`READY FOR TEAM QA NOW` (Wave 3A/4B)** | — |
| **F04** | Hồ sơ Cá nhân & Ngôn ngữ Tài khoản | Admin, GV, SV | **`MERGED` (`33d9aea`, `31c438b` `Spec 026`)** | `QG7` `Spec 026` (`FE-A01` + `1024px` layout `PASS`) | **`READY FOR TEAM QA NOW` (Wave 5A)** | Đã đóng `FE-A01`. |
| **F05** | Quản lý Khóa học, Mã Môn Bắt buộc & Lưu trữ/Khôi phục | GV, Admin | **`MERGED` (`cddc7f3` — `PR #117` `Spec 022`)** | `QG7` `V12` E2E + Chrome Smoke `5/5 PASS` | **`READY FOR TEAM QA NOW` (Wave 3B)** | Khóa lịch sử `course_code = NULL` bảo toàn 100%. |
| **F06** | Ghi danh Mã mời / My Courses & Chặn Khóa Đã Lưu trữ | GV, SV | **`MERGED` (`fa78101`, `cddc7f3` `Spec 022`)** | `QG7` `Spec 019` & `Spec 022` `PASS` | **`READY FOR TEAM QA NOW` (Wave 3B)** | — |
| **F07** | Quản lý Tài liệu: Danh sách, Xóa & Tải lên lại `FAILED` | GV | **`MERGED` (`cddc7f3` — `PR #117` `Spec 022`)** | `QG7` `Spec 022` Chrome Smoke `5/5 PASS` | **`READY FOR TEAM QA NOW` (Wave 3B)** | — |
| **F08** | Tải PDF/DOCX (`<= 50 MB`), Magic Bytes & Lập chỉ mục | GV | **`MERGED` (`fa78101`, nâng cấp `cddc7f3`)** | **`QG7 BROWSER PASS` (`fa78101`, `72bee84`, `cddc7f3`)** | **`READY FOR TEAM QA NOW` (Wave 1 + 3B)** | Đã đóng dứt điểm `UI-MAT-01` ở `cddc7f3`. |
| **F09** | RAG, Embedding Isolation (`V10`) & `DEC-01` | GV, AI nội bộ | **`MERGED` (`72bee84` — `PR #115` `Spec 020`)** | **`QG7 PASS` + `Spec 027` `test_live_flow1.py` `PASS`** | **`READY FOR TEAM QA NOW` (Wave 2 + 5B)** | Đã đóng live Gemini `QA-005` / `Flow 1`. |
| **F10** | AI Studio Wizard (`07.5–07.7`) | GV | **`MERGED` (`72bee84`, `31c438b` `Spec 026`)** | **`QG7 BROWSER PASS` (`72bee84` & `31c438b` `UI-CR-01`)** | **`READY FOR TEAM QA NOW` (Wave 2 + 5A)** | Đã đóng `UI-CR-01`. |
| **F11** | AI Sinh `Branching Study` Bám Nguồn + `V10` Replay | GV | **`MERGED` (`72bee84` — `PR #115` `Spec 020`)** | **`QG7 BROWSER PASS` + `Spec 027` `test_live_flow2.py` (`F-QG2-09`) `PASS`** | **`READY FOR TEAM QA NOW` (Wave 2 + 5B)** | Đã đóng `F-QG2-09` (`EBA-46`). |
| **F12** | AI Sinh `Review Study` Bám Nguồn (`#1`) | GV | **`MERGED` (`72bee84` — `PR #115` `Spec 020`)** | **`QG7 BROWSER PASS` (Live Gemini 3.5 Flash)** | **`READY FOR TEAM QA NOW` (Wave 2)** | Cloud OpenAI `BLOCKED` chờ `OPENAI_API_KEY`. |
| **F13** | Tạo Case Thủ công & Trình Biên tập Cây `03.4` (`isPivotal`, `maxAttempts`, `dueAt`) | GV | **`MERGED` (`2fb25c1`, `ebf98d7` & `PR #120`)** | `QG7` `Spec 023` & `Spec 024` + `QG3/QG7` `Spec 025` `PASS` | **`READY FOR TEAM QA NOW` (Wave 3C/4B)** | — |
| **F14** | Duyệt 4 Bước, Lùi `REVIEWED → DRAFT` & Xuất bản (`INV-01`) | GV, SV | **`MERGED` (`2fb25c1` — `PR #118` `Spec 023`)** | `QG7` `Spec 023` Chrome Smoke `4/4 PASS` (`0` lộ nháp) | **`READY FOR TEAM QA NOW` (Wave 3C)** | — |
| **F15** | `Branching Experience` (Xác nhận Phương án, 2 Cột, Trần Retry) | SV | **`MERGED` (`ebf98d7` — `PR #119` `Spec 024`)** | `QG7` `Spec 024` Chrome Smoke `4/4 PASS` | **`READY FOR TEAM QA NOW` (Wave 4A)** | Đã đóng `UI-DC-01`. |
| **F16** | `Journey Review` (`05.4`) & Lập luận Hồi cố Nút `is_pivotal` | SV | **`MERGED` (`ebf98d7` — `PR #119` `Spec 024`)** | `QG7` `Spec 024` Chrome Smoke `4/4 PASS` | **`READY FOR TEAM QA NOW` (Wave 4A)** | — |
| **F17** | `Reflection` (`05.8`) & Lịch sử Lượt làm (`05.9` Tên GV + Nhận xét) | SV | **`MERGED` (`ebf98d7` — `PR #119` `Spec 024`)** | `QG7` `Spec 024` Chrome Smoke `4/4 PASS` | **`READY FOR TEAM QA NOW` (Wave 4A)** | — |
| **F18** | `Review Study`: Nộp Phân tích, Trần Phiên bản & Hạn Nộp | SV, GV | **`MERGED` (`2fb25c1`, `ebf98d7` & `PR #120`)** | `QG7` `Spec 023, 024` + `QG3/QG7` `Spec 025` `PASS` | **`READY FOR TEAM QA NOW` (Wave 4B)** | — |
| **F19** | `AI Challenge Support` 2 Chế độ (Tối đa 2 vòng, Zero Grading) | SV | **`MERGED` (`72bee84`, nâng cấp `ebf98d7`)** | **`QG7 PASS` (`72bee84` & `ebf98d7` `AI-A05`)** | **`READY FOR TEAM QA NOW` (Wave 2 + 4A)** | — |
| **F20** | Giảng viên Chấm Nhận xét, Lọc Case & SV Đọc Nhận xét | GV, SV | **`MERGED` (`ebf98d7` — `PR #119` `Spec 024`)** | `QG7` `Spec 024` Chrome Smoke `4/4 PASS` | **`READY FOR TEAM QA NOW` (Wave 4A)** | — |
| **F21** | Bàn học Sinh viên (`07.2`), Lượt dở, Direct-Link & `F5` | SV | **`MERGED` (`fa78101`, `ebf98d7`, `31c438b`)** | **`QG7 BROWSER PASS` (`31c438b` đóng `UI-SD-01/02`)** | **`READY FOR TEAM QA NOW` (Wave 1 + 4A + 5A)** | Đã đóng `UI-SD-01` & `UI-SD-02`. |
| **F22** | Dashboard Giảng viên & Thống kê Luồng học | GV | `MERGED` (`d03e369`) | Đã kiểm chứng hiển thị; hậu kiểm tổng thể ở `Spec 027` | **`READY FOR TEAM QA NOW`** | — |
| **F23** | Rubric Nghiên cứu & Xuất CSV Ẩn danh | Admin, GV | `MERGED` (`33d9aea`) | Bảo toàn đóng góp `#89`; hậu kiểm CSV ở `Spec 027` | **`READY FOR TEAM QA NOW`** | — |
| **F24** | Admin Dashboard (`10.2`) — Dải KPI Thật | Admin | **`MERGED` (`fa78101`, mở rộng `PR #120`)** | `QG7` `fa78101` + `QG3/QG7` `Spec 025` `PASS` | **`READY FOR TEAM QA NOW` (Wave 1 + 4B)** | — |
| **F25** | Admin Logs (`10.5`) — Tìm kiếm Song ngữ `VI/EN` & Sự kiện `V11/V12` | Admin | **`MERGED` (`fa78101`, `ee30250`, `cddc7f3`)** | **`QG7 BROWSER PASS` (`0` rò rỉ raw enum)** | **`READY FOR TEAM QA NOW` (Wave 1 + 3B)** | — |
| **F26** | Admin Settings (`10.6`) — Giới hạn Tải Tệp `50 MB` | Admin | **`MERGED` (`fa78101`, `72bee84`)** | **`QG7 BROWSER PASS`** | **`READY FOR TEAM QA NOW` (Wave 1)** | — |
| **F27** | Google/Microsoft OAuth (`#4, #5`) & Xác minh Duyệt GV (`A1`) | GV, SV, Admin | **`MERGED` (`ee30250` — `PR #116` `Spec 021`)** | **`QG7 BROWSER PASS` (Duyệt GV & Local OIDC + `A4`)** | **`READY FOR TEAM QA NOW` (Wave 3A)** | Cloud OAuth `BLOCKED` chờ Client ID/Secret thật. |
| **F28** | Quên/Đặt lại Mật khẩu Email (`#6`) & `Remember Me` (`#7`) | GV, SV | **`MERGED` (`ee30250` — `PR #116` `Spec 021`)** | **`QG7 BROWSER + MAILPIT PASS`** | **`READY FOR TEAM QA NOW` (Wave 3A)** | Production SMTP `BLOCKED` chờ cấu hình Pilot. |
| **F29** | Mã Môn Bắt buộc, Khôi phục Khóa học & Tải lại `FAILED` | GV, Admin | **`MERGED` (`cddc7f3` — `PR #117` `Spec 022`)** | **`QG7 BROWSER PASS` (`5/5`)** | **`READY FOR TEAM QA NOW` (Wave 3B)** | — |
| **F30** | `Case Versioning` Bất biến (`#10` — `v1, v2...`) | GV, SV | **`MERGED` (`2fb25c1` — `PR #118` `Spec 023`)** | **`QG7 BROWSER PASS` (`4/4`, `0` deadlock)** | **`READY FOR TEAM QA NOW` (Wave 3C)** | — |
| **F31** | Hạn nộp, Chính sách Quá hạn & Nhắc hạn `24H/2H` (`#9`) | GV, SV, Admin | **`MERGED` (`f63b87e` — `PR #120` `Spec 025`)** | **`QG7 BROWSER/MAILPIT PASS`** (`0` gửi trùng) | **`READY FOR TEAM QA NOW` (Wave 4B)** | — |
| **F32** | Song ngữ `VI/EN`, Typography, Responsive `390px` & WCAG `2.1 AA` | Toàn hệ thống | **`MERGED` (`31c438b` — `PR #121` `Spec 026`) + `Spec 027` `WCAG 2.1 AA`** | `2,329/2,329 APPROVED` (`0` errors, `0` warnings) + `390–1920px` `VI/EN` + `QA-018` `PASS` | **`READY FOR TEAM QA NOW` (Wave 5A + 5B)** | Đã hoàn tất trọn vẹn `35/35` phạm vi. |
| **F33** | Xác nhận Phương án, Pivotal, Trần Retry & AI Feedback (`#8`) | GV, SV | **`MERGED` (`ebf98d7` — `PR #119` `Spec 024`)** | **`QG7 BROWSER + LIVE GEMINI PASS` (`Zero Grading`)** | **`READY FOR TEAM QA NOW` (Wave 4A)** | — |
| **F34** | Biểu đồ Hoạt động Admin `7/30 Ngày` Thật (`#3`) | Admin | **`MERGED` (`f63b87e` — `PR #120` `Spec 025`)** | **`QG7 BROWSER PASS`** (3 chuỗi màu `R01 §2`) | **`READY FOR TEAM QA NOW` (Wave 4B)** | Đóng AC cuối của `EBA-95`. |
| **F35** | RAG Source Inspector `02.7` Đọc Chunks Thật (`#2`) | GV | **`MERGED` (`72bee84` — `PR #115` `Spec 020`)** | **`QG7 BROWSER PASS` (`72bee84`)** | **`READY FOR TEAM QA NOW` (Wave 2)** | — |
