# Feature Specification: Luồng Sư phạm `Branching Study` (`C1–C5`), AI Gợi ý Nháp Nhận xét Định tính (`#8` `C8` Zero-Grading) & Hoàn thiện Trải nghiệm Phản hồi (SLICE-06 / Spec 024)

**Feature Branch**: `feature/pedagogical-flows-ai-feedback`

**Created**: `2026-12-06`

**Status**: `G0–G6 Completed (Analyze PASS)` — Awaiting Product Owner `G7` Implementation Authorization

**Input**: User description: "BLOCK 04 / SLICE-06 / Spec 024 thuộc Phương án D — Full Product Completion: AI gợi ý nháp nhận xét định tính cho Giảng viên (#8, C8 / OPD-010, Zero AI Grading — Giảng viên sửa, xác nhận và gửi); Sinh viên xem nhận xét Branching Study trong Journey Review và mở lại từ Lịch sử / Phản tư (C5 / BE-A02) cũng như từ cả trang tổng hợp và từng Case (E2); chọn phương án rồi bấm xác nhận trước khi chuyển bước (C1 / PSD-08) trên bố cục 2 cột desktop / 1 cột màn nhỏ (C2 / PSD-07); điểm quyết định then chốt bắt buộc lập luận khác rỗng sau trim trong Journey Review (C3 / D6); Giảng viên cấu hình trần số lần làm lại max_attempts bảo toàn lịch sử đã làm (C4); trả kèm lecturerName ở 06.3 & courseName cho direct-link PUBLISHED (UI-DC-01); khóa sửa reasoning sau khi nộp reflection (BE-A09); và sửa khôi phục focus bàn phím sau lỗi mạng trên 04.2b (R05-FA-M01)."

## Clarifications

### Session 2026-12-06 (Confirmed by Product Owner in Option D & Batch Clarify — `0` Open Clarifications Remain)

- **Q**: Điều kiện hợp lệ của lập luận bắt buộc tại điểm quyết định then chốt (`is_pivotal = true`, `C3`) là gì? → **A**: Chỉ yêu cầu chuỗi lập luận **khác rỗng sau khi `trim()`** (tuân thủ quyết định `D6` không tự áp đặt ngưỡng độ dài ký tự tùy ý như `>= 10` ký tự); Sinh viên bắt buộc lưu đầy đủ lập luận ở mọi nút `is_pivotal = true` trên hành trình đã đi trước khi nộp bài phản tư tổng kết. `[PO-ĐÃ-XÁC-NHẬN: OPT-D C3, D6, Batch Clarify 2026-12-06]`
- **Q**: Khi Giảng viên giảm `max_attempts` xuống thấp hơn số lượt một sinh viên đã thực hiện trước đó (`C4`), hệ thống xử lý thế nào? → **A**: **Chỉ chặn việc bắt đầu lượt làm mới (`Retry`)** (`409 MAX_ATTEMPTS_REACHED`); toàn bộ các lượt làm lịch sử (đang dở hoặc đã hoàn thành) của sinh viên được **bảo toàn nguyên vẹn 100%**. `[PO-ĐÃ-XÁC-NHẬN: OPT-D C4, Batch Clarify 2026-12-06]`
- **Q**: Ranh giới sư phạm của chức năng AI gợi ý nhận xét cho Giảng viên (`#8`, `C8`)? → **A**: AI chỉ sinh **bản nháp nhận xét chuyên môn định tính** đổ vào ô soạn thảo trên màn `04.2` / `04.2b`, **tuyệt đối không chấm điểm số, phần trăm hay xếp loại đạt/trượt (`Zero AI Grading`)**, và **không tự ghi vào bảng `lecturer_feedback`** cho đến khi Giảng viên xem xét, chỉnh sửa và bấm gửi xác nhận. `[PO-ĐÃ-XÁC-NHẬN: OPT-D C8, FND §6.1]`

---

## Requirements & Measurable Outcomes

### Functional Requirements

- **FR-001 (`AI Qualitative Feedback Suggest` — `#8`, `C8`, `ADR-003 §2.3`)**: Cung cấp `POST /internal/v1/feedback-assist/suggest` (chỉ gọi nội bộ từ `POST /api/v1/lecturer-feedback/suggest` với `@Roles('LECTURER')` + kiểm tra chủ sở hữu khóa học; thang timeout `FE 40s > BE 30s > AI 22s`), bọc dữ liệu bài làm sinh viên trong thẻ không tin cậy, áp dụng bộ kiểm tra Pydantic v2 từ chối mọi con số điểm/xếp loại, trả về văn bản nháp để Giảng viên chỉnh sửa rồi tự bấm gửi qua `POST /api/v1/lecturer-feedback`.
- **FR-002 (`Student Branching Feedback & Navigation` — `C5` / `BE-A02`, `E2`, `06.3`, `UI-DC-01`)**:
  - `GET /api/v1/branching-attempts/:id` và `GET /api/v1/cases/:caseId/attempts` (khi `is_completed = TRUE`) PHẢI nối bảng `lecturer_feedback` + `users` trả kèm `{ id, feedbackText, lecturerName, createdAt }`, hiển thị trên `BranchingReviewPage` (`05.4`), `ReflectionPage` (`05.8`) và `StudentAttemptsHistoryPage` (`05.9–05.10`).
  - `GET /api/v1/review-study/submissions/:submissionId/feedback` PHẢI trả kèm `lecturerName` cho màn `06.3`.
  - `GET /api/v1/cases/:id` (cho Case `PUBLISHED`) PHẢI trả kèm `courseName` & `courseCode` để `useStudentCase` không gọi thừa `GET /courses/:courseId` khi học qua direct-link chưa ghi danh (`UI-DC-01`).
  - Hỗ trợ điều hướng nhận xét từ cả danh sách tổng hợp và từng Case (`E2`).
- **FR-003 (`Confirm-Before-Advance & 2-Column Layout` — `C1`, `C2`, `FND §6.2`)**: Trên `BranchingCasePlayerPage` (`05.2`), Sinh viên bấm chọn một phương án (trạng thái `selected`) rồi bấm nút **"Xác nhận phương án & Xem diễn biến tiếp theo"** mới ghi nhận bước đi (vẫn tuyệt đối không lộ `consequence` hay ô lập luận giữa chừng); bố cục hiển thị **2 cột trên màn desktop (`>= 1024px`)** và **1 cột trên màn nhỏ (`< 1024px`)**.
- **FR-004 (`Pivotal Nodes & Retry Cap` — `C3`, `C4`, Migration `V13`)**:
  - Migration `V13` bổ sung `is_pivotal BOOLEAN NOT NULL DEFAULT FALSE` trên `case_nodes` và `max_attempts INTEGER NULL CHECK (max_attempts IS NULL OR max_attempts >= 1)` trên `cases` (mặc định `NULL` = không giới hạn).
  - Giảng viên bật/tắt cờ *Điểm quyết định then chốt* trên từng nút và đặt `max_attempts` trên trình biên tập `03.4–03.5`.
  - Trong `Journey Review` (`05.4`), lập luận chỉ cần khác rỗng sau `trim()` (`C3` + `D6`), và `submitReflection` yêu cầu mọi bước đi qua nút `is_pivotal = TRUE` đã có `TRIM(reasoning_text) <> ''` (`400 PIVOTAL_REASONING_REQUIRED`).
  - `startAttempt` kiểm tra nếu `max_attempts IS NOT NULL` và số lượt đã tạo `>= max_attempts` thì chặn tạo lượt mới với `409 MAX_ATTEMPTS_REACHED` (giữ nguyên toàn bộ lượt cũ).
- **FR-005 (`Reasoning Immutability After Reflection & Focus Fix` — `BE-A09`, `R05-FA-M01`, `AI-A05`)**:
  - `PUT /api/v1/reasoning/:id` và `PUT /api/v1/branching-attempts/:id/reasoning` PHẢI từ chối `409 Conflict` khi `branching_attempts.reflection_status = 'SUBMITTED'`.
  - Khôi phục chính xác focus bàn phím về nút/ô nhập trên `StudentSubmissionFeedbackPage.tsx` (`04.2b`) sau khi xử lý lỗi mạng (`R05-FA-M01`).
  - Làm giàu ngữ cảnh câu hỏi phản biện trong khung Controlled Zero-Grading Renderer (`AI-A05`).

### Success Criteria (`SC-001`..`SC-005`)
- `100%` nháp nhận xét AI sinh trên `04.2b` không chứa điểm số/xếp loại và chỉ lưu vào DB sau khi Giảng viên bấm gửi; Sinh viên đọc được đầy đủ nhận xét trên cả `Branching Study` (`05.4`, `05.8`, `05.9`) lẫn `Review Study` (`06.3` có `lecturerName`); `C1–C4`, `BE-A09`, `R05-FA-M01` và `UI-DC-01` đều đạt `BROWSER LIVE PASS` trên Chrome thật (`VI/EN`, `1024/1280/1440/1920px`).
