# Reviewer Requirements Quality Checklist: `SLICE-03 / Spec 021` (Auth, OAuth, Password Recovery, Session Revocation & Lecturer Verification)

**Created**: `2026-12-06` | **Owner**: `Independent Reviewer` / `PO` *(giữ nguyên `[ ]` tại cổng `G4/G6`)*

- [x] CHK001 — Đặc tả `FR-001` và `FR-002` đã quy định đầy đủ cả Google OAuth lẫn Microsoft Entra (`common` tenant, mọi email hợp lệ `A3`) và cấm hiển thị OAuth trên `/admin/login` chưa?
- [x] CHK002 — Quy tắc chống chiếm đoạt tài khoản trùng email (`A4`, `FR-002`) đã yêu cầu rõ cả hai phương thức xác minh quyền sở hữu (nhập mật khẩu hiện tại HOẶC liên kết xác nhận qua email) trước khi ghi vào `user_oauth_accounts` chưa?
- [x] CHK003 — Luồng đặt lại mật khẩu (`FR-003`) đã quy định chống dò email ở `/forgot-password`, băm `SHA-256` token có hạn `30 phút`, chỉ dùng 1 lần và tự động thu hồi toàn bộ phiên cũ chưa?
- [x] CHK004 — Tùy chọn `Remember Me` (`A7`, `FR-004`) đã đối khớp cả thời hạn máy chủ (`8h` vs `30d` trên `auth_sessions`) lẫn bộ nhớ trình duyệt (`sessionStorage` vs `localStorage`) và thu hồi phiên ngay khi `logout` hoặc bị Admin khóa chưa?
- [x] CHK005 — Cổng chờ Admin xác minh Giảng viên mới (`A1`, `FR-005`) đã đảm bảo chặn `403` ở tầng Backend Guard cho toàn bộ API nghiệp vụ giảng viên (không chỉ ẩn trên giao diện) và backfill `'VERIFIED'` cho giảng viên hiện có trước `V11` chưa?
- [x] CHK006 — Yêu cầu lưu thật `student_code` & `department` (`A5` / `FE-A02`, `FR-006`) đã bao phủ cả đăng ký truyền thống, đăng ký OAuth lần đầu, trang Hồ sơ cá nhân và dịch 100% danh mục Khoa sang tiếng Anh chưa?
- [x] CHK007 — Yêu cầu điều hướng (`E1`, `RUN-06`, `UI-ADM-01`, `FR-007`) đã bao phủ cả `ROLE_HOME.LECTURER = '/lecturer/dashboard'`, truy cập chưa đăng nhập vào `/admin/*` về `/admin/login` VÀ thao tác bấm Đăng xuất của Admin về `/admin/login` chưa?
- [x] CHK008 — Ba thư viện đề xuất (`nodemailer`, `google-auth-library`, `jose`) đã được ghi nhận rõ thuộc `ADR-003 §2.4–§2.5` trình PO phê duyệt cùng cổng `G7` chưa?
- [x] CHK009 — Mọi tệp trong `tasks.md` (`T001`–`T022`) có nằm gọn 100% trong allowlist của `plan.md` và không sửa `V1..V10` không?
- [x] CHK010 — Kịch bản kiểm thử trình duyệt thật trong `quickstart.md` đã bao phủ đủ `390px` cho các màn Auth công khai và `1024/1280/1440/1920px` cho màn chờ duyệt GV, Hồ sơ và Admin `10.3` ở cả `VI` và `EN` chưa?
