# Phase 0 Research & Technical Decisions: RCV-04 (`specs/017-review-study-challenge`)

**Baseline**: `origin/develop` `04292b4faa6ca7e518fd9c3cdc519b95ad17cdcc`
**Date**: `2026-12-02`

## 1. Lecturer Manual `REVIEW_STUDY` Authoring & Lifecycle (`D-07 → A`)

- **Decision**: Thêm `POST /api/v1/cases` (`CreateCaseDto` với `learningMode: "REVIEW_STUDY"`, `courseId`, `title`, tùy chọn `description`, `contextText`, `problemText`) trên `CaseController`/`CaseService`, mở rộng `PUT /api/v1/cases/:id` qua `UpdateCaseDto` để lưu `contextText`/`problemText`, mở khóa thẻ lựa chọn **C — Tạo thủ công từ đầu** (`g3.studio.modeManual`) trên `AiStudioPage` (`07.6`, giữ thẻ **B — AI Review Study** `disabled`), và gỡ `readOnly` trên hai ô `context` / `problem` tại `CaseReviewPage` (`03.5`).
- **Rationale**:
  - Đáp ứng trực tiếp quyết định PO `D-07 → A`: giảng viên tự tạo và xuất bản `REVIEW_STUDY` trên giao diện thật mà không cần SQL seed hay fixture, đồng thời không vi phạm ràng buộc `DEC-01 → A` của `POST /api/v1/cases/generate` và không yêu cầu migration SQL mới (`cases.learning_mode`, `cases.context_text`, `cases.problem_text` đã có từ `V2__new_flow_schema.sql:21–25`).
  - `backend/src/main.ts` bật `ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true })`; do đó `UpdateCaseDto` bắt buộc khai báo tường minh cả `contextText?`/`problemText?` lẫn mảng `nodes?` legacy của `BRANCHING_STUDY` để bảo toàn 100% tương thích ngược với các test hiện hữu.
  - Bảng `audit_events` (`V7__audit_events_and_settings.sql:9–13`) khóa cứng `CHECK (event_type IN (..., 'CASE_GENERATED', 'CASE_GENERATION_FAILED', 'CASE_STATUS_CHANGED', ...))`. Vì `0` SQL migrations được phép và `CASE_GENERATED` chỉ dành cho AI generation, `createCase` ghi structured `Logger.log` tại tầng ứng dụng còn `CASE_STATUS_CHANGED` được ghi tự động qua `updateCaseStatus` ở mọi bước `DRAFT → REVIEWED → APPROVED → PUBLISHED`.
  - Đồng thời sửa lỗi hiển thị raw key `caseReview.review.answerAnalysis` tại `CaseReviewPage.tsx:727` bằng cách chuyển sang bộ 3 khóa `APPROVED` `g3.editor.submitAnalysis`, `g3.editor.submitSolution`, `g3.editor.submitReasoning` (khớp hoàn toàn `D4-13 → A`).
- **Alternatives Considered**:
  - *Mở luôn AI-generated `REVIEW_STUDY`*: Bị loại trong MVP theo quyết định PO `D-07 → A` (chuyển sang Post-MVP để bảo đảm tiến độ trước code freeze `04/12/2026`; ghi rõ scope deviation, không đánh dấu `PASS` cho AC chưa làm).
  - *Cho phép `POST /api/v1/cases` tạo cả `BRANCHING_STUDY` thủ công*: Bị loại vì API tạo mới từng `case_nodes` chưa thuộc MVP (PO `2026-11-19`), sẽ tạo ra case phân nhánh rỗng không thể xuất bản.

## 2. Concurrency Lock Ordering cho `ReviewStudy D5 → A`

- **Decision**: Cả `ReviewStudyService.submit` và `CaseService.updateCaseStatus` (`PUBLISHED → DRAFT`) đều mở DB client transaction (`BEGIN`) và khóa hàng cha trước tiên bằng `SELECT ... FROM cases WHERE id = $1 FOR UPDATE`. Trong `CaseService.updateCaseStatus`, khi `currentStatus === 'PUBLISHED' && newStatus === 'DRAFT'` và `learning_mode === 'REVIEW_STUDY'`, truy vấn `SELECT COUNT(*)::int AS count FROM review_study_submissions WHERE case_id = $1`; nếu `count > 0` thì `ROLLBACK` và ném `ConflictException` (`409`).
- **Rationale**:
  - Sao chép chính xác mẫu thiết kế đã được chứng minh an toàn trên `BranchingAttemptService.startAttempt` + `CaseService.updateCaseStatus` (`PR #109`/`attempt-publish-lock.integration.e2e-spec.ts`).
  - Vì cả hai giao dịch đều khóa cùng hàng `cases(id)` theo cùng một thứ tự trước khi đọc/ghi `review_study_submissions`, PostgreSQL tuần tự hóa tuyệt đối hai thao tác mà không thể deadlock: hoặc `submit` commit trước khiến `revert` thấy `count >= 1` và nhận `409 Conflict`, hoặc `revert` commit trước khiến `submit` thấy `status = 'DRAFT'` và ném `404 NotFoundException("Case not found")` (bảo toàn 100% hợp đồng `404` hiện hữu của `ReviewStudyService.submit` cho case chưa `PUBLISHED`).
- **Alternatives Considered**:
  - *Kiểm tra `COUNT(*)` ngoài khóa `FOR UPDATE`*: Bị loại vì hở cửa sổ TOCTOU dưới tải đồng thời, có thể tạo bài nộp trên case vừa bị đưa về `DRAFT` (vi phạm `INV-01`).

## 3. Student `REVIEW_STUDY` Closure & Dynamic Shell Navigation (`FE-018` / `FE-020` / `OPD-005`)

- **Decision**:
  1. Trên `ReviewStudyPage.tsx` (`06.2`), ánh xạ động `submission.submissionStatus` sang union `SubmissionStatus = "submitted" | "reviewed" | "reflected"` đã có sẵn trong `SubmissionBadge.tsx` kèm các khóa L10N `APPROVED` (`g5.feedback.submittedBadge` / `g5.reviewStudy.submittedBadge`, `g5.feedback.reviewedBadge`, `g5.feedback.reflectedBadge`), và bổ sung nút điều hướng `g4.queue.actions.viewFeedback` tại `ActionBar` dẫn tới `PATHS.STUDENT.REVIEW_FEEDBACK` (`/student/cases/:caseId/review-study/:submissionId/feedback`).
  2. Mở rộng nhẹ `ShellTitleContext.tsx` với `ShellNavContext` (`{ reviewSubmissionId?: string | null; attemptId?: string | null; challengeLearningMode?: "BRANCHING_STUDY" | "REVIEW_STUDY" | null }`) và hook `useShellNavContext(...)`, truyền xuống `resolveShellNav(role, location, navContext)` trong `AppShell.tsx` / `shellRoutes.ts` (với tham số thứ 3 tùy chọn mặc định `{}` để toàn bộ unit test cũ của `shellRoutes.spec.ts` giữ nguyên 100% tương thích).
- **Rationale**:
  - Trên URL `/student/cases/:caseId/review-study` (`06.1`/`06.2`) không có `:submissionId` trong path params, và trên URL `/student/cases/:caseId/challenge/:sessionId` không có `:attemptId`, `:submissionId` hay `learningMode` trong path params. Truyền `ShellNavContext` từ trang đang mount cho phép sidebar mở khóa ngay mục `"Phản hồi"` khi `submission` tồn tại trên `06.2` và chọn đúng menu `Review Study` hay `Branching Study` trên trang chuyên biệt Challenge Support.
- **Alternatives Considered**:
  - *Đổi cấu trúc URL hoặc nhét query string bắt buộc*: Bị loại vì phá vỡ bảng định tuyến chuẩn trong `PATHS` và Figma route register.

## 4. P0 `BaseLLMProvider` Fix, XOR Dual-Mode Contract & Dedicated Challenge Page (`OPD-005 → A`)

- **Decision**:
  1. Tại `ai-service/app/challenge_support/assistant/service.py`, thay thế lời gọi lỗi `await provider.generate(messages=..., temperature=0.7, max_tokens=300)` bằng `await provider.generate_text(prompt=user_message, system_prompt=_SYSTEM_PROMPT, temperature=0.7, max_tokens=300)` đúng chữ ký trừu tượng `BaseLLMProvider.generate_text` (`app/providers/base.py:17`). Toàn bộ unit test trong `test_service.py` dùng `create_autospec(BaseLLMProvider, instance=True)`.
  2. Áp dụng ràng buộc **XOR** `reasoningId` / `reviewSubmissionId` tại cả NestJS `CreateSessionDto`, `ChallengeSupportService`, FastAPI `ChallengeRequest` (`@model_validator(mode="after")`), và giữ nguyên `chk_challenge_one_target` ở PostgreSQL.
  3. Mở rộng phản hồi `ChallengeSession` của Gateway theo hướng **chỉ bổ sung trường (additive-only)** (`caseId`, `learningMode`, `attemptId`, `contextSummary`) để mọi test cũ kiểm tra `id`, `reasoningId`, `reviewSubmissionId`, `currentRound`, `isCompleted`, `messages` tiếp tục xanh, đồng thời cung cấp đủ dữ liệu cho `ChallengeSupportPage` (`/student/cases/:caseId/challenge/:sessionId`) vận hành trọn vẹn Vòng 1 → Gửi phản hồi → Vòng 2 hoàn tất hoặc Bỏ qua (`completeSession`).
  4. Trên `BranchingReviewPage` (`05.4`) và `ReviewStudyPage` (`06.2`), nút mở phản biện gọi `challengeSupportService.createOrGetSession(...)` rồi điều hướng sang `/student/cases/:caseId/challenge/:sessionId`; giữ component `ChallengeDialog` không được gọi từ luồng sản phẩm (`05.5`/`05.6` ở trạng thái `HOLD`).
- **Rationale**:
  - Xử lý dứt điểm lỗi crash runtime `AttributeError` khi chạy với `GeminiProvider`/`OpenAIProvider` thật, bảo toàn `PR #76` tests, và tuân thủ chặt chẽ `OPD-005 → A`.
  - Guard từ chối là lỗi terminal. Gateway chỉ retry transient, tối đa ba lần generate_text trên một câu hỏi.

## 5. Course-Scoped Context Isolation, Untrusted Boundaries & Zero-Grading Guard (`FND §6.1`)

- **Decision**:
  1. Gateway lấy `cases.course_id` trực tiếp từ PostgreSQL (sau khi đã xác minh quyền sở hữu `STUDENT` và `cases.status === 'PUBLISHED'`) và truyền `course_id` sang `POST /internal/v1/challenge-support/generate`.
  2. Trong `ai-service` (đúng ranh giới kiến trúc `FND §3`), khi có course_id do Gateway xác lập:
     - Truy vấn nhanh xem khóa học `req.course_id` có ít nhất 1 dòng `document_chunks` không rỗng thuộc `teaching_materials` có `processing_status = 'COMPLETED'` hay không.
     - **Khi khóa học không có tài liệu sẵn sàng** (ví dụ case `REVIEW_STUDY` soạn thủ công chưa tải tài liệu) **hoặc không có chunk đạt ngưỡng `rag_min_similarity`**: đặt `retrieved_context = ""` và sinh câu hỏi phản biện dựa trên `case_context` đã xuất bản (không ném `422`, không gọi embedding thừa khi `0` tài liệu).
     - **Khi khóa học có tài liệu sẵn sàng**: gọi `VectorRetriever.retrieve(query=..., course_id=req.course_id, top_k=3)` — lọc cứng `WHERE course_id = $2` và `tm.processing_status = 'COMPLETED'` (tuyệt đối không truy xuất chéo khóa học, không gọi external search/web grounding).
     - **Khi DB / embedding / LLM provider ném ngoại lệ hạ tầng**: không nuốt lỗi — ném `ChallengeInfrastructureError` để `router.py` trả `503 Service Unavailable` đã khử thông tin nhạy cảm (`Gateway` trả `502 AI_SERVICE_UNAVAILABLE`, `0` ghi DB).
  3. Mở rộng khử thẻ biên (`sanitize_untrusted_tag`) cho mọi khối `<sources>`, `<case_context>`, `<student_submission>`, `<previous_exchange>` kèm cảnh báo `UNTRUSTED DATA` trong `_SYSTEM_PROMPT`.
  4. Bổ sung bộ kiểm tra hậu nghiệm `contains_prohibited_grading(text)` chặn các mẫu chấm điểm/phán xét tường minh (như `\b\d+\s*/\s*(10|100)\b`, `score\s*:`, `grade\s*:`, `điểm\s*:`, `pass/fail`, `đạt/không đạt`); nếu phát hiện vi phạm thì gọi lại `generate_text` tối đa **1 lần** kèm nhắc nhở nghiêm ngặt, nếu vẫn vi phạm thì fail-closed `503` thay vì trả phán xét chấm điểm cho sinh viên.
- **Rationale**:
  - Đáp ứng đồng thời Yêu cầu bắt buộc #5 & #6 của PO và `FND §3, §6.1` mà vẫn giữ các unit test thuần túy không truyền `course_id` chạy độc lập không cần kết nối DB.

## 6. L10N Reuse (`L10N-B` Default) & Member Attribution Preservation

- **Decision**:
  - **L10N**: Chọn **`L10N-B` (`0` khóa mới)** làm phương án chuẩn vì toàn bộ chuỗi giao diện cần thiết đều đã tồn tại và đạt trạng thái `APPROVED` trong bộ `2047` khóa trên `develop` (`g3.studio.modeManual`, `caseReview.review.*`, `g3.editor.submitAnalysis/Solution/Reasoning`, `g4.queue.actions.viewFeedback`, `g5.feedback.{submittedBadge,reviewedBadge,reflectedBadge,backToWork}`, `g5.review.{challengeNote,openChallenge}`, `g5.challenge.*`). Nhờ đó `node scripts/l10n-approval-check.mjs --release` đạt `exit 0` ngay lập tức mà không chạm `vi.json`/`en.json`/`shared-copy-review.md`.
  - **Attribution**: Sửa phẫu thuật (surgical extension) trực tiếp trên các file đã merge của thành viên thay vì viết đè toàn bộ; ghi chép rạch ròi sự khác biệt giữa **Jira Assignee** (`BE-027`/`QA-015`: Nguyễn Đức Anh; `BE-025`/`FE-021`: Baohy; `FE-018`: Hướng Nguyễn) và **Git Author** thực tế trên lịch sử commit (`PR #76` `02dc913` `HoangNam2464`, `origin/feature/challenge-support-backend` `c1e64d3` `Nguyen Duc Anh`, `dd0a932` `huongnguyen1804`, `fd958df`/`65f199f` `HoangNam2464`). Chỉ gắn trailer `Co-authored-by` khi thực sự cherry-pick/port trực tiếp hunk code từ commit của thành viên đó.

### Sai lệch runtime tại G6

Gateway baseline đã có tối đa ba request. Retry FastAPI bổ sung có thể vượt AC EBA-74. Giữ một tầng retry với một generate_text mỗi request nội bộ. Timeout Challenge cấu hình và có test. Gemini generate_text nhận kwargs nhưng baseline bỏ qua chúng. Test lời gọi abstraction và deadline, không xem temperature/max_tokens là ràng buộc runtime đã chứng minh. Hậu kiểm dùng cấu trúc và mẫu rõ ràng. QA-015 đánh giá zero-grading và Socratic theo ngữ nghĩa. Chỉ fallback Challenge khi DB xác nhận không có nguồn sẵn sàng. DEC-01 case generation vẫn bắt buộc nguồn.

### 06.3 direct-link và Design System extension

Baseline E3 trả DTO với caseId/studentId từ dữ liệu lưu trữ sau kiểm tra owner và JOIN case PUBLISHED. E4/E5 dùng submissionId và kiểm tra cùng quan hệ. URL 06.3 có thêm caseId nên cần kiểm tra cặp ID ở ReviewFeedbackPage trước khi kết hợp dữ liệu. E3/E4/E5 giữ contract. PO duyệt giới hạn hai file cho guard/test và ba mở rộng UI bằng Design System hiện có ngày 02/12/2026. Figma sync thuộc RCV-05.
