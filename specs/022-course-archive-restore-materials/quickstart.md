# Quickstart & Browser First Acceptance Guide: `SLICE-04 / Spec 022`

1. **Automated `QG1`**: Backend `lint/build/unit/test:e2e`, Frontend `lint/test/build`, `node scripts/l10n-approval-check.mjs --strict`.
2. **Real-Browser `QG3` (`1024/1280/1440/1920px` · `VI` & `EN`)**:
   - Tạo khóa học để trống Mã môn → bị chặn; nhập Mã môn → tạo thành công; mở khóa cũ không có mã → hiển thị bình thường.
   - Giảng viên lưu trữ rồi khôi phục khóa học trên `02.1`; Admin lưu trữ rồi khôi phục khóa học trên `10.5`; reload `F5` xác nhận bền vững.
   - Gửi tệp sai chữ ký trên modal upload → kiểm tra thông báo phụ đúng lỗi tệp (`UI-MAT-01` đóng sạch); bấm *"Tải lên lại"* trên dòng `FAILED` → thay thế thành công.
