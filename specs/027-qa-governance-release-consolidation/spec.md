# Feature Specification: Đóng Toàn bộ Bộ Kiểm thử `QA_LIVE` (`43` BE + `3` AI), Đo tải Có AI (`QA-016`), Kiểm toán WCAG 2.1 AA (`QA-018`), Đồng bộ Tài liệu/Jira/Repo & Sẵn sàng Phát hành Bảo vệ (`BLOCK 05–06 / Spec 027`)

**Feature Branch**: `chore/qa-governance-release-consolidation` | **Created**: `2026-12-06` | **Status**: `G0–G6 Completed (Analyze PASS)` — Awaiting PO `G7` Authorization

## Clarifications (`Session 2026-12-06 — 0 Open Clarifications`)
- **Kiểm thử Live Tồn đọng**: Chạy thật và đóng toàn bộ **`5` suites (`43` bài test) Backend `QA_LIVE=1`**, **`3` bài test AI `QA_LIVE=1`** (sửa vector giả lập `[0.05]*768` trong `test_live_flow2.py` — `F-QG2-09`), tích hợp chọn lọc 7 tệp đo tải `QA-016` (`13a99f9` của Nguyễn Đức Anh) kèm chạy đo tải có luồng AI thật, và thực thi kiểm toán trợ năng **WCAG 2.1 AA** toàn diện (`QA-018` / `EBA-83`).
- **Ranh giới `Human UAT` (`QA-017` / `EBA-82`)**: Chuẩn bị đầy đủ môi trường, dữ liệu và biểu mẫu ghi nhận cho **Ngọc Đức** và người dùng thật; **Agent tuyệt đối không tự đánh dấu `Human UAT = Done` khi chưa có biên bản người dùng thật**.
- **Hợp nhất Repo & Quản trị (`Q1–Q4, Q8, Q9, T9`)**: Đồng bộ `105` Jira issues, đóng có ghi chú truy vết `PR #102, #103, #111` (sau khi đã lưu trữ git bundle), hợp nhất về duy nhất 1 thư mục làm việc `D:/CAPSTONE_2026/EduBranch-AI` trên ổ `D:`, diễn tập cài mới từ đầu (*clean-room install*) + sao lưu/khôi phục PostgreSQL (`QA-019`), và chuẩn bị Release PR `develop → main` & bản triển khai Pilot HTTPS cho Mentor trước `15/12/2026`.

## Functional & Operational Requirements (`FR-001`..`FR-006`)
- **FR-001**: Chạy xanh `100%` `5` suites (`43` tests) Backend `QA_LIVE=1` và `3` tests AI `QA_LIVE=1` trên cụm Docker 6 dịch vụ + khóa Gemini thật (sửa `F-QG2-09` trong `ai-service/tests/test_generation/test_live_flow2.py` dùng vector nhúng thật thay vì hằng số `[0.05]*768`).
- **FR-002**: Cherry-pick sạch 7 tệp đo tải `QA-016` từ `13a99f9` (giữ nguyên đồng tác giả Nguyễn Đức Anh) và thực thi kịch bản đo tải kết hợp luồng AI có kiểm soát ngân sách; thực thi kiểm toán WCAG 2.1 AA (`QA-018`).
- **FR-003**: Cập nhật ảnh `minio` trong `docker-compose.yml` sang nguồn công khai ổn định để `clean-room install` trên máy trắng thành công `100%` ngay lệnh đầu tiên, kèm diễn tập `pg_dump` / `pg_restore` bảo toàn dữ liệu & vector HNSW (`QA-019`).
- **FR-004**: Đồng bộ toàn bộ tài liệu sống trong `docs/**` (`DOC-01, 03..06` — sửa `129` liên kết lệch, cập nhật `PROJECT_OVERVIEW.md`, `README.md`, `DATA-MODEL.md`, `SERVICE-BOUNDARIES.md`, `REQUIREMENT-TRACEABILITY.md`, `JIRA-KEY-MAP.md`).
- **FR-005**: Đối soát trọn vẹn `105` Jira issues (`JR-01..07`), đóng có truy vết `PR #102, #103, #111` (chỉ khi PO xác nhận), và hợp nhất về duy nhất `D:/CAPSTONE_2026/EduBranch-AI` (`Q4`).
- **FR-006**: Hỗ trợ PO bật Required Status Checks trên GitHub Ruleset `25134486` (`T9`/`GH-01`), hỗ trợ đợt `Human UAT` (`QA-017`) và mở Release PR `develop → main` (`Q8`).
