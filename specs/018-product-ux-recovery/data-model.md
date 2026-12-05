# Data Model: dữ liệu sử dụng trong RCV-05

**[DỮ-KIỆN]** Các bản ghi dưới đây đã tồn tại. Bảng này mô tả nguồn dữ liệu và quy tắc đọc của các màn được đề xuất. RCV-05 dùng dữ liệu hiện hữu, không có schema/DTO/migration mới. [Spec 002](../002-feedback-stats-api/contracts/api.md) · [Spec 015](../015-enrollment-access-qa/spec.md) · [Spec 016](../016-explicit-terminal-consistency/spec.md) · [Spec 017](../017-review-study-challenge/spec.md)

| Đối tượng | Quan hệ, dữ liệu dùng ở FE | Bất biến |
| --- | --- | --- |
| Course và Case | Học phần có Lecturer sở hữu. Case thuộc học phần, có ID, tiêu đề, học phần, mode, status, bối cảnh/vấn đề với Review Study. | Hợp đồng role/owner. PUBLISHED direct-link theo spec 015. Tạo Manual Review Study và các bước lifecycle theo spec 017. DEC-01 cho sinh AI. |
| Branching Attempt | Attempt thuộc case và Student. Mỗi lượt có ID, thứ tự, thời điểm, tiến độ, kết quả từ terminal, số bước, phản tư nếu có. | Dữ liệu theo đúng attempt. Retry tạo lượt mới, lượt cũ còn nguyên. Trong EXPERIENCE chưa reveal hệ quả. |
| Review Study Submission | Bài có ID, case, Student, thời điểm, phân tích tùy chọn, phương án, lập luận, trạng thái, phản tư nếu có. | Một bài/case/Student, `SUBMITTED → REVIEWED → REFLECTED`. E3 cho chủ bài hoặc Lecturer chủ khóa. Khóa sở hữu phía gateway. |
| Lecturer Feedback | Nhận xét định tính thuộc một đối tượng duy nhất. E7 đưa nhận xét hiện có, timestamp, trạng thái và dữ liệu đọc được cho owner. E6 dùng `reviewSubmissionId` cho 04.2b. | Tối đa một nhận xét mỗi target. Đối tượng không hợp lệ hoặc trái quyền không ghi. E6 trim và 10–3000 theo FR-05 được PO duyệt, conflict 409. |
| Challenge Session và lượt đối thoại | UI dùng session hiện có và đối chiếu session/case/target. Hiển thị transcript được phép và trạng thái thật theo mode. | Session bound đúng target, tối đa 2 vòng, skip giữ quy tắc, không chấm điểm. Không cấp dữ liệu transcript mới cho Lecturer 04.2b. |
| Learning Statistics | Màn Lecturer dùng E8, response theo case, hiển thị các nhóm Student làm một lượt hoặc làm lại và dữ liệu outcome/decision hiện hành. | Read-only, chỉ chủ khóa, không suy ra dữ liệu danh tính từ thống kê. |
| Điều hướng và locale | Sidebar sử dụng state phiên hiện hành. Queue giữ bộ lọc hợp lệ để quay lại. Locale VI mặc định, EN theo lựa chọn. | Ngữ cảnh màn không cấp quyền. Không ghi payload bài nộp vào URL/history. Chọn gốc dữ liệu mới khi role/bài đổi. Không tự dịch nội dung do người dùng tạo. |

