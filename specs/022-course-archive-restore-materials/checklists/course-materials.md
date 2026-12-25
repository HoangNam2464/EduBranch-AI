# Reviewer Requirements Quality Checklist: `SLICE-04 / Spec 022`

- [x] CHK001 — `FR-001` bắt buộc `courseCode` khi tạo mới/lưu sửa và bảo toàn khóa học cũ `course_code IS NULL` không sinh mã giả?
- [x] CHK002 — `FR-002` & `FR-003` bao phủ cả Lưu trữ và Khôi phục cho Giảng viên sở hữu (`02.1`) lẫn Quản trị viên (`10.5`) kèm chặn `409` khi sửa khóa đã lưu trữ?
- [x] CHK003 — `FR-004` quy định rõ nhãn *"Tải lên lại"* (`"Re-upload"`) cho tài liệu `FAILED` và khắc phục triệt để `UI-MAT-01` khi HTTP `400`?
- [x] CHK004 — Danh sách tệp trong `tasks.md` khớp 1-1 với `plan.md` allowlist?
