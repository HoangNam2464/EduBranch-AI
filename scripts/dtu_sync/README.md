# Đồng bộ thí điểm DTU

Công cụ vận hành riêng, không tự chạy khi deploy. Cần Python 3.10+, asyncpg 0.29 trở lên và PostgreSQL đã áp dụng V29. Đặt DTU_SYNC_DSN bằng kho bí mật. Không lưu DSN, danh sách người thật hay mật khẩu trong Git. Chỉ nhập từ danh sách nhà trường hoặc nhóm được phép sử dụng sau khi đối chiếu chủ hộp thư. Kiểm tra cú pháp email không xác minh quyền sở hữu.

## Dữ liệu

subjects.csv ghi 25 cặp mã và tên theo Phòng Đào tạo. Có 26 liên kết thí điểm, gồm FIN 301 dùng chung cho quản trị và tài chính. Các khoa và ngành dùng khóa nội bộ. Nguồn công khai xác nhận mã và tên môn, không xác nhận phân công giảng viên. Giảng viên cần đúng department cho môn đã gắn khoa. Môn chưa gắn khoa vẫn theo quyền hiện hữu. legacy.json chứa SHA-256 của từng tên trong 30 mã đang bật ở lần kiểm kê ngày 17/12/2026. Với ảnh chụp đó, công cụ tắt 28 mã ngoài danh mục thí điểm gồm 15 QA, 10 demo và 3 mã chưa xác minh. Nó chuẩn hóa 2 tên và bổ sung 23 mã. Nếu tên hoặc mã đang bật khác danh sách đã kiểm tra, công cụ dừng. Không đổi tên lớp cũ, di chuyển bài giảng, sửa lịch sử hoặc vô hiệu tài khoản cũ.

Dùng CSV UTF-8 theo roster.example.csv, mỗi người một dòng. Giữ số 0 đầu mã sinh viên. Dùng LECTURER với department theo hồ sơ và student_code trống. Dùng STUDENT với student_code và department trống. Mỗi nhóm subject, section, semester, academic_year có một giảng viên và 20 sinh viên. Dùng mã lớp thực, học kỳ 1–3 và năm bắt đầu theo hồ sơ vì ràng buộc V20. Không suy ra lớp từ danh sách thi. Không dùng địa chỉ từ scripts/two_year_demo.

## Chạy

Mặc định mọi ghi dữ liệu đều hoàn tác. Thêm --apply vào đúng lệnh sau khi kiểm tra bản xem trước. Thực hiện trong thời gian bảo trì vì có khóa bảng. Sao lưu, thử khôi phục và tuân thủ quy trình Production trong deploy/README.md trước khi ghi thật.

1. python scripts/dtu_sync/sync.py --catalog-only để xử lý riêng danh mục.
2. python scripts/dtu_sync/sync.py --roster PATH --accounts-only để đối chiếu tài khoản và bổ sung người còn thiếu. Lệnh không gửi thư. Tài khoản mới không có mật khẩu. Cần kiểm tra đăng nhập qua hộp thư hoặc luồng đặt lại mật khẩu. Admin xác minh giảng viên theo quy trình hiện có.
3. python scripts/dtu_sync/sync.py --roster PATH để đồng bộ danh mục và ghi danh sau xác minh. Không dùng khóa học đã có cùng mã và lớp nếu chưa xác định đúng ID. Chạy lại giữ nguyên ID. Không tự gỡ người hoặc lớp khi danh sách đổi. Đối chiếu lại danh sách trước khi thay đổi phân công.
4. Trên PostgreSQL cách ly đặt DTU_SYNC_TEST_DSN rồi chạy python scripts/dtu_sync/check_sync.py. Kiểm tra dùng bảng tạm với danh tính thử. Không gọi AI hoặc gửi thư.
