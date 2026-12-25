EDUBRANCH AI – CHẠY LOCAL TRÊN WINDOWS

1. Chuẩn bị
Cài và mở Docker Desktop (Linux containers, Docker Compose 2.24.4 trở lên).
Giải nén, mở PowerShell tại thư mục có file readme.txt. Lần đầu cần Internet.

2. Cấu hình một lần
Chạy lệnh sau để tạo file .env với các khóa riêng trên máy.

powershell -NoProfile -File .\setup-local.ps1

Để dùng AI, mở .env và điền khóa Google Gemini vào dòng GEMINI_API_KEY=
rồi lưu lại. Có thể để trống nếu chỉ thử quản lý tài khoản và lớp học.

3. Khởi chạy
docker compose up -d --build --wait

Lần đầu có thể mất vài phút. Khi lệnh hoàn tất, tạo Admin một lần.

docker compose exec backend node scripts/admin.cjs create

Nhập email, mật khẩu từ 16 ký tự và nhập lại mật khẩu. Khi gõ sẽ không hiện chữ.

4. Sử dụng
Admin mở http://localhost:5173/admin/login và đăng nhập bằng tên admin.
Vào phần quản lý khóa học, mở Danh mục môn học và thêm môn đầu tiên.
Giảng viên và sinh viên đăng ký tại http://localhost:5173
Admin duyệt giảng viên trước khi giảng viên tạo lớp và cấp mã cho sinh viên.

Swagger Backend     http://127.0.0.1:8080/api/v1/docs
Swagger AI nội bộ   http://127.0.0.1:8000/docs
Email thử nghiệm    http://127.0.0.1:8025

5. Dừng và mở lại
Dừng, giữ dữ liệu   docker compose stop
Mở lại              docker compose up -d --wait
