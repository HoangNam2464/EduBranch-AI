# Quickstart & Browser First Acceptance Guide: `SLICE-05 / Spec 023`

1. **Automated `QG1`**: Backend `lint/build/unit/test:e2e` (`V1..V12`), Frontend `lint/test/build`, `node scripts/l10n-approval-check.mjs --strict`.
2. **Real-Browser `QG3` (`1024/1280/1440/1920px` · `VI` & `EN`)**:
   - Sinh viên A bắt đầu làm bài trên `v1` (`PUBLISHED`); Giảng viên mở `03.4–03.7`, bấm *"Tạo phiên bản mới (`v2`)"*, kiểm tra nút lùi `REVIEWED → DRAFT` (`FE-A04`), sửa nội dung và xuất bản `v2`.
   - Kiểm tra Sinh viên A vẫn tiếp tục/xem lại nguyên vẹn trên `v1` (và bị chặn `409` nếu nộp bài `Review Study` lần 2 trên `v2` theo `C6`); Sinh viên B mới vào lớp thấy và làm `v2`; Giảng viên chuyển đổi xem lịch sử `v1`/`v2` bền vững sau `F5`.
