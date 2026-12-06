# Hồ sơ Sẵn sàng `G7` (`G7 Readiness Dossier`) — `BLOCK 05–06 / Spec 027` (`027-qa-governance-release-consolidation`)

- **Trạng thái cổng hiện tại**: `G0–G6 COMPLETED (Analyze PASS)` — **Sẵn sàng nhận quyền `G7` từ Product Owner sau khi `Spec 021–026` tích hợp vào `develop`**.
- **Nhánh triển khai dự kiến**: `chore/qa-governance-release-consolidation` (phân nhánh từ `develop`, đồng bộ toàn bộ lược đồ `V1..V15`).
- **Kế thừa & Đối soát kỹ thuật đã hoàn tất (`2026-12-06`)**:
  1. **MinIO Clean-Room Image (`FR-003`)**: Đã kiểm chứng thực nghiệm trên cả cụm `QG3` lẫn script `start-baseline-fa78101.ps1` rằng `cgr.dev/chainguard/minio:latest` kết hợp `user: "0:0"` tương thích hoàn toàn với Docker volume gốc trên máy mới (`0` lỗi quyền ghi `/data`); đã cập nhật vào `plan.md`.
  2. **Bộ kiểm thử `QA_LIVE=1` (`FR-001`)**: Đã xác định chính xác nguyên nhân gốc `F-QG2-09` trong `ai-service/tests/test_generation/test_live_flow2.py` (dùng vector hằng số `[0.05]*768` thay vì vector nhúng `gemini-embedding-001` thật) và danh sách `5` suites (`43` bài test) Backend `QA_LIVE=1` sẵn sàng thực thi với `GEMINI_API_KEY` thật.
  3. **Đo tải `QA-016` & Kiểm toán `WCAG 2.1 AA` (`FR-002`)**: Đã định vị chính xác commit `13a99f9` của Nguyễn Đức Anh (bảo toàn quyền tác giả khi cherry-pick chọn lọc `7` tệp đo tải) và quy trình kiểm toán trợ năng trực tiếp trên trình duyệt.
  4. **Ranh giới trung thực bắt buộc**:
     - `Human UAT` (`QA-017` / `EBA-82`): Chỉ chuẩn bị môi trường, dữ liệu và biểu mẫu cho **Ngọc Đức** và người dùng thật; tuyệt đối không tự ghi nhận `Agent Autonomous Browser QA` thành `Human UAT`.
     - Các hạng mục thiếu khóa/quyền ngoài phạm vi (`OpenAI sk-...`, `OAuth Cloud Client IDs`, `GitHub Ruleset 25134486` admin toggle, đóng `PR #102, #103, #111`) giữ nguyên trạng thái trung thực cho tới khi PO xác nhận/cung cấp.
  5. **Tuyệt đối chưa chỉnh sửa bất kỳ tệp mã sản phẩm nào thuộc phạm vi `Spec 027` trước khi có lệnh `G7` của PO.**
