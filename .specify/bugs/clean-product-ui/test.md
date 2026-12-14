# Bug Test: Phản hồi và bố cục trên Docker chính

- **Ngày**: 2026-12-12
- **Bản cuối**: `/assets/index-BXAdBbJI.js`
- **Kết quả**: Reproduced before and verified after locally.

| Kiểm tra | Kết quả |
| --- | --- |
| Lỗi sinh Case | Live Gemini 429 ban đầu cho Gateway 502. Phát lại 502 trong Chrome trên bundle sau sửa xác nhận thông báo chung đúng và không tạo thêm case. |
| Tệp hỗn hợp | Tải một DOCX học thuật bổ sung và một TXT. DOCX 201 và COMPLETED. TXT bị chặn. Footer hiện Đóng và danh sách học liệu giữ đúng ba tệp. |
| Bố cục | Chrome DevTools MCP kiểm tra Học liệu và Review Study ở 375, 390, 1440 px. Không tràn ngang. Reviewer xác nhận thao tác và lớp focus được giữ. |
| Auth | Đo tương phản bằng Chrome và chạy Impeccable Pro. Tiếp tục dùng font được PO duyệt. |
| HTML cache | Kiểm tra route sâu, ETag và bundle mới. Cache HTML yêu cầu xác thực lại. |
| Regression | Bộ Frontend chạy nối tiếp 466/466 trước chỉnh bố cục cuối. Bộ nhắm mục tiêu sau chỉnh cuối 30/30. Build Docker thành công. |

Log và ảnh chụp nằm trong thư mục `D:/CAPSTONE_2026/EduBranch-AI-evidence/real-world-product-2026-12-12/evidence/`. Không có kết luận về chất lượng sinh Case khi Gemini đang trả 429.

## Kiểm tra tiếp ngày 12/12/2026

Bằng chứng tiếp nối trong cùng thư mục evidence gồm geo.json, admin-final.json, inspect5.json, ai-unit3.log, ci-test-final.log, suggest-final.json. Các cổng QG2, QG3 và QG4 vẫn mở. Xem QA-PROGRESS.md để biết các giới hạn kiểm tra thực tế.
