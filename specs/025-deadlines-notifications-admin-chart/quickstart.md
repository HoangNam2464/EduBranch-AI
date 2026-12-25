# Quickstart & Browser First Acceptance Guide: `SLICE-07 / Spec 025`

1. **Automated `QG1`**: Backend (`V1..V14` + Mailpit) + Frontend + `l10n --strict`.
2. **Real-Browser `QG3` (`1024/1280/1440/1920px` · `VI` & `EN`)**:
   - Đăng nhập Admin mở `10.2` chuyển đổi biểu đồ `7 ngày` ↔ `30 ngày` xác nhận số liệu thật; mở `10.3` khóa rồi mở khóa 1 tài khoản xác nhận KPI *"Tài khoản bị khóa"* nhảy số tức thời (`R16`).
   - Đăng nhập Giảng viên đặt hạn nộp & chính sách nộp muộn cho 2 Case (`ALLOW_LATE_WITH_TAG` vs `CLOSE_AFTER_DEADLINE`); kiểm tra chuông thông báo In-App trên `HeaderActions` + thư nhắc hạn trong Mailpit (`24h`/`2h` không trùng lặp); kiểm tra Sinh viên nộp sau hạn bị chặn ở `CLOSE_AFTER_DEADLINE` và được gắn nhãn *Trễ hạn* ở `ALLOW_LATE_WITH_TAG`.
