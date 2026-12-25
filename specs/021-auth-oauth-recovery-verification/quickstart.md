# Quickstart & Browser First Acceptance Guide: `SLICE-03 / Spec 021`

1. **Automated `QG1`**:
   - Backend: `npm run lint && npm run build && npm test -- --runInBand && npm run test:e2e -- --runInBand` (PG16 `V1..V11` + Mailpit).
   - Frontend & L10N: `npm run lint && npm test && npm run build && node ../scripts/l10n-approval-check.mjs --strict`.
2. **Real-Browser `QG3` (`390px` Auth + `1024/1280/1440/1920px` App · `VI` & `EN`)**:
   - Đăng ký Giảng viên mới có chọn Khoa (ở cả `VI` & `EN`) → vào màn `/lecturer/pending-verification` → thử mở `/lecturer/courses` bị chặn → đăng nhập Admin mở `10.3` bấm **Xác minh giảng viên** → tải lại bên Giảng viên xác nhận vào `/lecturer/dashboard` (`E1`).
   - Đăng ký Sinh viên mới nhập Mã SV → kiểm tra `/student/profile` lưu bền vững sau `F5` & re-login.
   - Bấm `Remember Me` tắt (`sessionStorage`, `8h`) vs bật (`localStorage`, `30d`), bấm Đăng xuất xác nhận JWT cũ trả `401`; bấm Đăng xuất từ `/admin/*` và mở `/admin/logs` khi chưa đăng nhập đều về `/admin/login` (`RUN-06`, `UI-ADM-01`).
   - Nhập email ở `/forgot-password` → lấy link thật từ Mailpit (`http://127.0.0.1:8025`) → đặt mật khẩu mới ở `/reset-password` → đăng nhập thành công bằng mật khẩu mới.
   - Kiểm tra Google & Microsoft OAuth (luồng chọn vai trò mới & kịch bản trùng email `A4` bắt buộc xác minh mật khẩu hoặc link email; nếu thiếu live Client ID thì ghi nhận trung thực trạng thái `BLOCKED ON LIVE OAUTH CREDENTIALS` cho phần redirect đám mây và kiểm chứng đầy đủ luồng callback/link trên trình duyệt).
