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

Các tài khoản @example.test không có mật khẩu hay liên kết OAuth.
Hội thoại, phản hồi và nhật ký đều mô phỏng. Không trộn vào lịch sử vận hành
hoặc dùng để kết luận chất lượng AI. Học liệu ở trạng thái PENDING cho đến khi
được lập chỉ mục bằng pipeline của ứng dụng. Không gọi mô hình khi tạo dữ liệu.
