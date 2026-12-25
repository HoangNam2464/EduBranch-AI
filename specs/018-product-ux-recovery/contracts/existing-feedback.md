# 04.2b — Hợp đồng hiện hành cho trang Lecturer

**[DỮ-KIỆN]** `/lecturer/feedback/:submissionId` đã có trong `PATHS.LECTURER.FEEDBACK_DETAIL` và route hiện hành. Trang baseline báo unavailable. `/lecturer/feedback` và `/lecturer/cases/:caseId/feedback` đọc queue thật và có inspector. G0 ngày 04/12/2026 phê duyệt khôi phục 04.2b. Quy ước route canonical trong PO scope §B vẫn mở.

## API hiện có

| Bước | API/nguồn | Dữ liệu và quyền |
| --- | --- | --- |
| 1 | E3 `GET /api/v1/review-study/submissions/:submissionId`, dùng `reviewStudyService.getSubmissionById` | Bài theo ID cho Student chủ bài hoặc Lecturer chủ khóa. Trang Lecturer vẫn qua route role guard. 400 UUID sai, 403 trái quyền, 404 thiếu bài, giữ trạng thái phiên đăng nhập hiện hữu. `caseId` được lấy từ bài trả về. |
| 2 | E7 `GET /api/v1/lecturer-feedback/submissions?caseId=...`, dùng `lecturerFeedbackService.getQueueSubmissions` | Chỉ Lecturer chủ case/học phần. Chọn chính xác `targetType: REVIEW_STUDY`, `targetId`, `caseId` và `studentId` khớp E3. Đọc tên SV, course, thời điểm, trạng thái, nhận xét hiện có, phản tư. Không ứng xử khác nhau làm lộ bài ngoài quyền. |
| 3 | `GET /api/v1/cases/:id`, dùng `caseService.getCaseById` | Chủ khóa đọc case hiện có. Mapper chuyển `context_text`/`problem_text` thành `contextText`/`problemText`. Đối chiếu ID, mode, học phần trước khi hiển thị bối cảnh. |
| 4 | E6 `POST /api/v1/lecturer-feedback`, dùng composer và `lecturerFeedbackService.submitFeedback` | Chủ khóa gửi một nhận xét định tính. Với 04.2b dùng `reviewSubmissionId` duy nhất, `feedbackText` trim và giới hạn hiện hữu 10–3000. Hợp đồng chỉ cho 1 lần gửi, duplicate 409. Đọc lại E7 case-scoped khi thành công hoặc bị conflict, hiện trạng thái thật. |

[DỮ-KIỆN] Kiểm tra runtime local trên đúng SHA `ef5ca793…`, Lecturer owner đăng nhập 200, E3/E7/Case Detail đều 200, E7 có đúng item, field phản tư và nhận xét đã gửi, Case Detail có fields ngữ cảnh. Probe chỉ đọc sau đăng nhập, kết quả đã lược dữ liệu cá nhân trong `rcv05-evidence/2026-12-04-g0/g2-04-2b-contract-probe.json`. Lượt kiểm này xác nhận đủ field cho phương án, chưa nghiệm thu trang 04.2b hoặc matrix ownership. [Phê duyệt spec 002 và giới hạn 3000](../../002-feedback-stats-api/record.md) · [Contract E3/E6/E7](../../002-feedback-stats-api/contracts/api.md) · [Case mapper](../../../frontend/src/services/mappers/case.ts)

## Hành vi đề xuất

- [ĐỀ-XUẤT] Bắt đầu bằng E3 sau khi kiểm tra route role. Kiểm binding khi render và khi request trả về. Nếu ID khác URL hoặc phiên đổi, bỏ kết quả và dữ liệu hiển thị cũ. Gọi E7 và Case Detail theo đúng giá trị E3. Không dùng state queue để bỏ qua kiểm quyền khi vào từ link trực tiếp.
- [ĐỀ-XUẤT] Loading độc lập từng view, render nội dung sau khi đã bind nguồn theo đúng item. Missing/forbidden/bad ID không có nội dung hoặc composer. Lỗi mạng cho thử lại. Phân tích và phản tư optional có empty state rõ. Khi trang chưa bind đầy đủ thì khóa gửi. Hủy điều hướng không gửi request ghi.
- [ĐỀ-XUẤT] Gắn E6 với bài, người dùng và màn hình tại thời điểm gửi. Nếu chuyển bài, không áp phản hồi cũ lên bài mới. Nếu E6 thành công rồi reload lỗi, ghi nhận đã gửi theo response E6, khóa gửi lại và cho tải lại chi tiết. Nếu E6 lỗi tạm, giữ bản nhập trong bộ nhớ của đúng ý định gửi, không giữ qua đổi principal/bài. Nếu E6 409, đọc lại, hiện nhận xét đã lưu khi có và không tiếp tục ghi.
- [ĐỀ-XUẤT] Đi từ queue hiện có đến detail hiện có và giữ query/filter được kiểm tra, không đẩy text nhạy cảm vào URL. Giữ queue Branching inspector. Direct-link Lecturer hiện hữu không thay đổi đối tượng dữ liệu, hành vi Student hay canonical route.

## Ranh giới đã xác nhận sau G3

| Nguồn | Ranh giới |
| --- | --- |
| Figma `517:6602`, P3 và spec 002 FR-05/FR-20 | Frame gốc minh họa lưu nháp, bài trước/sau và bộ đếm 2.000. PO đã duyệt biến thể theo hợp đồng hiện hành, một lần gửi, 10–3.000 ký tự và giữ bộ lọc khi về queue. Lưu nháp và điều hướng bài trước/sau ngoài biến thể. |
| Frame `517:6602`, spec 017 bảo mật ngữ cảnh và OPD-010 | Phê duyệt G1–G6 đặt quyền Lecturer đọc transcript ngoài RCV-05 và giữ nguyên API/quyền đọc. OPD-010 vẫn mở đối với gợi ý nhận xét bằng AI. |
| PO scope §B Lecturer Feedback Routes | Giữ các tuyến hiện có hoặc chọn route canonical khác là quyết định PO có thể xử lý độc lập. Gói này phục hồi điểm vào 04.2b đã có theo G0 và giữ các điểm vào còn lại. |

