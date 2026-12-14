# Bug Fix: Phản hồi và bố cục trên Docker chính

- **Assessment**: [assessment.md](assessment.md)
- **Ngày**: 2026-12-12
- **Trạng thái**: Patch local, chờ quy trình tích hợp.

| Đường dẫn | Thay đổi |
| --- | --- |
| `frontend/src/pages/cases/aiStudioValidation.ts` | Dùng thông báo lỗi chung đã duyệt khi HTTP không thể xác định nguyên nhân cụ thể. |
| `frontend/src/pages/cases/AiStudioPage.spec.ts` | Cập nhật kỳ vọng theo mã lỗi, giữ kiểm tra các nhánh cụ thể. |
| `frontend/src/pages/materials/MaterialsPage.tsx` | Nút Đóng khi đã có kết quả tải lên, duy trì phần tử nhận focus và cho nhóm thao tác xuống hàng trên màn nhỏ. |
| `frontend/src/pages/auth/components/AuthLayout.tsx` và `frontend/src/components/ds/SocialSignIn.tsx` | Dùng token chữ phù hợp cho placeholder, phụ đề và nhãn phân cách. Cân dòng phụ đề ở breakpoint hẹp. |
| `frontend/src/pages/review-study/ReviewStudyPage.tsx` | Nhãn tab và khối Socratic Challenge ngắt dòng trên mobile. |
| `frontend/nginx.conf` | `no-cache` cho tài liệu HTML của SPA. |

Patch đang chạy ở Docker local và chờ tích hợp theo quy trình dự án. Xem kết quả tái kiểm trong [test.md](test.md).

## Kiểm tra tiếp ngày 12/12/2026

Cho phép nhóm nút xuống dòng, thu phụ đề trong cột đăng ký và dùng lại logo. Chờ 300 ms trước khi truy vấn quản trị, giữ query khi đổi bộ lọc khóa học. Pin pypdf 7.3.1. Truyền thời gian còn lại cho Gemini REST với một lần gọi cho mỗi lần thử cấp ứng dụng.
