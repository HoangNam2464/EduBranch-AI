# Bug Assessment: Phản hồi và bố cục trên Docker chính

- **Slug**: clean-product-ui
- **Ngày tái hiện**: 2026-12-12
- **Kết luận**: Reproduced
- **Bản thử**: worktree `qa/mvp-unified`, base `b6d2ade` có patch bàn phím của đợt trước. Dữ liệu được tạo từ cơ sở dữ liệu mới.

## Phát hiện

- AI Studio nhận Gateway 502 do Gemini 429, sau khi truy xuất nguồn thành công. Giao diện quy kết lỗi cho cây quyết định. Hợp đồng Spec 014 đã chấp thuận 502 cho lỗi nhà cung cấp và yêu cầu phản hồi bản địa hóa.
- Upload hỗn hợp PDF/DOCX hợp lệ và TXT không hợp lệ hoàn tất phần hợp lệ. Footer còn nút Hủy bỏ và nút Tải lên 0 tệp, dễ hiểu là chưa hoàn tất.
- HTML điều hướng SPA thiếu chỉ thị xác thực lại. Phiên Chrome đã mở giữ bundle trước khi frontend build lại trong khi phiên mới tải bundle mới.
- Impeccable và Chrome đo placeholder đăng ký khoảng 3,1:1. Thực hiện thao tác học liệu và xem Review Study ở 390 px làm trang giãn lên 420 và 445 px. Khối Socratic Challenge ép chú giải thành một cột hẹp.

## Bản sửa được kiểm

Giữ hợp đồng API, nhãn đã duyệt, đóng vai trò của tác vụ và các token giao diện. Chỉ sửa cách hiển thị lỗi, nút hồ sơ tải tệp, chỉ thị cache HTML và các lớp bố cục đã tái hiện. Không thay đổi migration hoặc nghiệp vụ.

## Bằng chứng

Xem `D:/CAPSTONE_2026/EduBranch-AI-evidence/real-world-product-2026-12-12/evidence/` và các mục RW-QA trong Bug Register.

## Kiểm tra tiếp ngày 12/12/2026

Qua Chrome DevTools, course workspace và Rubric lần lượt rộng 474 và 402 ở viewport 390. Đăng ký tràn ở 1280. Frame 00.3–00.5 trong Figma có logo riêng và khung 690 × 984. Bốn danh sách Admin gửi yêu cầu theo từng phím. PDF DBS304 lỗi tách từ. Thời gian chờ tại SDK Gemini dài hơn ngân sách tác vụ.
