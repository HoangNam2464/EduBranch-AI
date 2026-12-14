# Contributing to EduBranch-AI

## 🚀 Quick Start: Cài đặt Môi trường Phát triển (Dành cho thành viên)

### 1. Kích hoạt Git Hooks bảo vệ mã nguồn (Bắt buộc chạy 1 lần)
Để tự động ngăn chặn commit file nhạy cảm (`.env`), kiểm tra đúng chuẩn commit message và chặn đặt sai tên nhánh:
- **Trên Windows (PowerShell)**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\setup-git.ps1
  ```
- **Trên macOS / Linux / Git Bash**:
  ```bash
  chmod +x scripts/setup-git.sh
  ./scripts/setup-git.sh
  ```
*(Lệnh trên sẽ thiết lập `git config core.hooksPath .githooks`, kích hoạt `pre-commit`, `commit-msg` và `pre-push` hooks).*

### 2. Chạy và kiểm tra

Cấu hình môi trường theo [README](README.md) trước khi chạy Docker Compose. Dùng dữ liệu riêng cho kiểm thử. Không commit khóa, tệp môi trường hoặc dữ liệu người dùng.

## Gửi thay đổi

Tạo nhánh từ `develop`. Kiểm tra phần bị ảnh hưởng theo [hướng dẫn kiểm thử và phát hành](docs/workflows/FEATURE-DELIVERY-WORKFLOW.md). Với thay đổi API hoặc dữ liệu, cập nhật hợp đồng hoặc tài liệu migration tương ứng.

Mở PR vào `develop` và ghi rõ kết quả kiểm tra, phần chưa xác minh và rủi ro còn lại. Chỉ merge khi CI đạt và có phê duyệt hợp lệ của Code Owner. [Phát hành Production](deploy/README.md) cần phê duyệt riêng.
