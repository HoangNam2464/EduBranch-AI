# Dữ liệu học tập mô phỏng 15/12/2024 – 14/12/2026

Dùng Python 3.12, font Arial hoặc DejaVu Sans, Docker local có hai image
`pgvector/pgvector:pg16` và `cgr.dev/chainguard/minio:latest`.
Container local `edubranch_postgres` cần ở V17. Chạy từ gốc dự án trong virtualenv.

```sh
python -m pip install -r scripts/two_year_demo/requirements.txt
python scripts/two_year_demo/create_local.py
```

Mỗi lần chạy tạo hai container và volume mới, chỉ mở cổng trên loopback.
Chương trình sao chép schema và bảng phiên bản migration, sau đó tạo dữ liệu
trong database riêng `edubranch_demo_2y` và bucket `edubranch-demo-2y`.
Tên container được in khi khởi tạo. Dùng `docker stop` và `docker start` với
hai tên đó để tạm dừng hoặc dùng lại mà không tạo thêm dữ liệu.

Đối chiếu bằng `docker exec -i <postgres-container> psql -U demo -d edubranch_demo_2y`
và các truy vấn trong `verify.sql`. Kết quả mong đợi là không có dòng lỗi.
Mỗi PDF và DOCX được đọc lại, kiểm tra nội dung và so sánh byte sau upload.

Bản chạy create_local.py không cấp mật khẩu hoặc liên kết OAuth.
Hội thoại, phản hồi và nhật ký đều mô phỏng. Không trộn vào lịch sử vận hành
hoặc dùng để kết luận chất lượng AI. Học liệu ở trạng thái PENDING cho đến khi
được lập chỉ mục bằng pipeline của ứng dụng. Không gọi mô hình khi tạo dữ liệu.

## Chuẩn bị tài khoản và gói nhập

Chạy `python scripts/two_year_demo/prepare.py` trên Windows với các thư viện
trong requirements.txt. Mỗi lần chạy tạo gói mới trong `~/.edubranch/demo-*`.
Mỗi tài khoản có mật khẩu riêng. File `accounts.dpapi` chỉ mở được bằng tài khoản
Windows đã tạo gói trên máy này. Xem từng tài khoản trong hộp thoại bằng lệnh
`./scripts/two_year_demo/account.ps1 -Directory <thư-mục-gói> -Account student01`
hoặc thay bằng lecturer01. Không đưa gói, file mật khẩu hoặc ảnh chụp vào Git.
Tên đăng nhập là email đầy đủ, từ student01@example.test đến student50@example.test
và lecturer01@example.test đến lecturer05@example.test. Hộp thư này không nhận email.

Gói nhập bỏ audit_events, đánh dấu tên khóa học [Mô phỏng] và không mở mã mời.
Năm giảng viên đã xác minh có quyền giảng viên thực tế. Tài khoản, thống kê
và bài học mẫu sẽ xuất hiện cùng dữ liệu đang vận hành nếu nhập chung database.

Đối chiếu SHA-256 của courses.zip với giá trị đã duyệt độc lập. Chỉ chuyển
courses.zip và hai file load_bundle.py, verify.sql tới môi trường đích được phép.
Trong môi trường AI Service đã cấu hình PostgreSQL và MinIO, dùng
`PYTHONPATH=/app python load_bundle.py courses.zip <sha256>` để kiểm tra rồi
rollback, không ghi object. Chỉ thêm `--apply` sau khi có backup đã kiểm tra và
phê duyệt nhập. Công cụ chỉ thêm dữ liệu mới và từ chối xung đột. Nếu việc
ghi object gián đoạn, PostgreSQL rollback nhưng các tệp đã tải có thể còn lại.
Dùng lại đúng gói để đối chiếu byte trước khi tiếp tục. Không xóa dữ liệu
hoặc tự động khôi phục toàn bộ database đang có người dùng.
