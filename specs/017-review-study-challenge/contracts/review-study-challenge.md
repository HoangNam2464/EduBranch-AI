# Phase 1 API & Internal Service Contracts: RCV-04 (`specs/017-review-study-challenge`)

> **Architecture Boundary (`FND §3`, `AGENTS.md` Rule 7)**: Frontend chỉ giao tiếp với Backend Gateway (`/api/v1/*`). Endpoint `/internal/v1/challenge-support/generate` chỉ dành riêng cho Backend Gateway gọi qua header `X-Internal-API-Key`, tuyệt đối không phơi bày ra trình duyệt.

---

## 1. Lecturer `REVIEW_STUDY` Authoring & Lifecycle Endpoints (`backend/`)

### 1.1. `POST /api/v1/cases` — Tạo bản nháp `REVIEW_STUDY` thủ công (`D-07 → A`)
- **Auth / RBAC**: JWT Bearer + `@Roles("LECTURER")`.
- **Request Body (`CreateCaseDto`)**:
  ```json
  {
    "courseId": "uuid-v4",
    "learningMode": "REVIEW_STUDY",
    "title": "Phân tích khủng hoảng thanh khoản chuỗi bán lẻ X",
    "description": "Tình huống tự luận tuần 6 (tùy chọn, <= 5000 ký tự)",
    "contextText": "Bối cảnh & số liệu ban đầu (tùy chọn khi khởi tạo nháp, <= 20000 ký tự)",
    "problemText": "Câu hỏi phân tích (tùy chọn khi khởi tạo nháp, <= 20000 ký tự)"
  }
  ```
- **Validation Rules**:
  - `courseId`: UUID hợp lệ.
  - `learningMode`: bắt buộc bằng `"REVIEW_STUDY"` trong MVP (`@Equals("REVIEW_STUDY")` → `"BRANCHING_STUDY"` hoặc giá trị khác trả `400`).
  - `title`: chuỗi sau trim dài `1..500` ký tự.
  - `description?`: chuỗi `<= 5000` ký tự; `contextText?`, `problemText?`: chuỗi `<= 20000` ký tự; mọi trường không khai báo bị từ chối `400` (`forbidNonWhitelisted: true`).
- **Response `201 Created`**: `{ "status": "SUCCESS", "data": CaseDetailRow }` (`status: "DRAFT"`, `learning_mode: "REVIEW_STUDY"`, `root_node_id: null`, `nodes: []`, `all_options: []`).
- **Error Matrix**:
  - `400 Bad Request`: DTO sai kiểu/độ dài, `learningMode !== "REVIEW_STUDY"`, hoặc có field lạ.
  - `401 Unauthorized`: thiếu hoặc sai JWT.
  - `403 Forbidden`: vai trò `STUDENT` hoặc `ADMIN`.
  - `404 Not Found`: khóa học không tồn tại hoặc thuộc giảng viên khác.
  - `409 Conflict`: khóa học đã bị lưu trữ (`courses.is_active = false`).

### 1.2. `PUT /api/v1/cases/:id` — Cập nhật nội dung case (`UpdateCaseDto`)
- **Auth / RBAC**: JWT Bearer + `@Roles("LECTURER")` (chủ sở hữu khóa học).
- **Request Body (`UpdateCaseDto`)**:
  ```json
  {
    "title": "Tiêu đề cập nhật (1..500 ký tự sau trim)",
    "description": "Mô tả ngắn (<= 5000 ký tự)",
    "contextText": "Bối cảnh & bảng số liệu đầy đủ (<= 20000 ký tự, chỉ REVIEW_STUDY)",
    "problemText": "Vấn đề cần sinh viên đề xuất phương án (<= 20000 ký tự, chỉ REVIEW_STUDY)",
    "nodes": []
  }
  ```
- JSON minh họa liệt kê field hai mode. Payload Review Study bỏ nodes. Payload Branching bỏ contextText/problemText.
- **Rules & Error Matrix**:
  - `200 OK`: trả `{ "status": "SUCCESS", "data": CaseDetailRow }`.
  - 400 Bad Request: giới hạn title/description/contextText/problemText áp dụng cho Review Study. Từ chối nodes trên Review Study và field Review Study trên Branching. Giữ body legacy của Branching, gồm optional/null đã hỗ trợ. Xác minh trạng thái Review Study dưới row lock khi ghi.
  - `403 Forbidden`: không phải chủ khóa học, hoặc case đang ở trạng thái `APPROVED` / `PUBLISHED`.
  - `404 Not Found`: `:id` không tồn tại.
  - `409 Conflict`: khóa học đã bị lưu trữ (`courses.is_active = false`).

### 1.3. `PATCH /api/v1/cases/:id/status` — Chuyển trạng thái & Khóa `ReviewStudy D5 → A`
- **Request Body (`UpdateCaseStatusDto`)**: `{ "status": "DRAFT" | "REVIEWED" | "APPROVED" | "PUBLISHED" }`.
- **Rules bổ sung trong `RCV-04`** (dưới khóa `SELECT ... FROM cases WHERE id = $1 FOR UPDATE`):
  1. Nếu chuyển trạng thái Review Study sang REVIEWED, APPROVED hoặc PUBLISHED: bắt buộc cả `context_text` và `problem_text` sau trim khác rỗng, nếu thiếu trả **`400 Bad Request`**.
  2. Nếu `currentStatus === "PUBLISHED" && newStatus === "DRAFT"` và `learning_mode === "REVIEW_STUDY"`: truy vấn `SELECT COUNT(*)::int AS count FROM review_study_submissions WHERE case_id = $1`; nếu `count > 0`, trả **`409 Conflict`** (`"A published case that students have submitted cannot return to DRAFT"`).

---

## 2. Student `REVIEW_STUDY` Submission Concurrency Contract (`backend/`)

### 2.1. `POST /api/v1/cases/:caseId/review-study/submit` (`D4-13 → A` & `ReviewStudy D5 → A`)
- **Auth / RBAC**: JWT Bearer + `@Roles("STUDENT")`.
- **Request Body (`SubmitReviewStudyDto` — giữ nguyên hợp đồng đã duyệt)**:
  - `studentAnalysis?`: chuỗi tùy chọn `<= 3000` ký tự (`D4-13 → A`; rỗng/khoảng trắng lưu `NULL`).
  - `proposedSolution`: chuỗi bắt buộc `10..3000` ký tự sau trim.
  - `reasoningText`: chuỗi bắt buộc `10..3000` ký tự sau trim.
- **Transactional Lock Rule (`ReviewStudy D5 → A`)**:
  - Mở transaction `BEGIN`, khóa `SELECT id, status, learning_mode FROM cases WHERE id = $1 FOR UPDATE`.
  - Nếu không có dòng hoặc `status !== "PUBLISHED"` → `ROLLBACK` + **`404 Not Found`** (`"Case not found"`).
  - Nếu `learning_mode !== "REVIEW_STUDY"` → `ROLLBACK` + **`400 Bad Request`**.
  - Thực hiện `INSERT INTO review_study_submissions ... RETURNING *` rồi `COMMIT` (`23505` → `ROLLBACK` + **`409 Conflict`**).

---

## 3. Dual-Mode AI Challenge Support Contracts (`backend/` & `ai-service/`)

### 3.1. `POST /api/v1/challenge-support/sessions` — Tạo hoặc lấy phiên phản biện (XOR)
- **Auth / RBAC**: JWT Bearer + `@Roles("STUDENT")`.
- **Request Body (`CreateSessionDto`)**:
  ```json
  {
    "reviewSubmissionId": "00000000-0000-4000-8000-000000000001",
    "caseId": "00000000-0000-4000-8000-000000000002"
  }
  ```
- Với Branching, gửi reasoningId thay reviewSubmissionId. Omit target thứ hai. caseId là assertion tùy chọn, không dùng làm nguồn để tra quyền.
- **Validation & Security Order**:
  1. **XOR Validation (`400`)**: bắt buộc truyền **đúng một** trong hai trường `reasoningId` hoặc `reviewSubmissionId` (truyền `0` hoặc cả `2` đều bị từ chối `400 Bad Request`). Các trường có mặt phải là UUID hợp lệ.
  2. **Target Lookup (`404`)**: tìm dòng `student_reasoning` (kèm `branching_attempts`, `cases`, `case_nodes`, `case_options`) hoặc dòng `review_study_submissions` (kèm `cases`). Không tồn tại → `404 Not Found`.
  3. **Ownership First (`403`)**: `student_id !== currentUser.id` → `403 Forbidden` (kiểm tra trước `case_status` và `caseId` để không rò rỉ thông tin tồn tại/trạng thái của người dùng khác).
  4. **Case & Mode Consistency (`400`)**: nếu client truyền `caseId` mà `caseId !== target.case_id` → `400 Bad Request`; nếu dùng `reasoningId` nhưng `cases.learning_mode !== "BRANCHING_STUDY"` hoặc dùng `reviewSubmissionId` nhưng `cases.learning_mode !== "REVIEW_STUDY"` → `400 Bad Request`.
  5. **Publication Gate `INV-01` (`403`)**: `cases.status !== "PUBLISHED"` → `403 Forbidden`.
  6. **Non-Empty Reasoning (`400`)**: văn bản lập luận rỗng/khoảng trắng → `400 Bad Request`.
  7. **Idempotent Return (`200`)**: nếu phiên đã tồn tại cho `reasoning_id` hoặc `review_submission_id` trả phiên hiện hữu không gọi AI. Request đồng thời có thể đã gọi AI trước khi UNIQUE từ chối insert. Sau rollback chỉ trả winner đúng target/owner và transcript nhất quán.
  8. **AI Call Before DB Write (`502` on failure)**: gọi `POST /internal/v1/challenge-support/generate` (`round_number = 1`, kèm `course_id = cases.course_id`); nếu lỗi thì trả `502 Bad Gateway` (`code: "AI_SERVICE_UNAVAILABLE"`), `0` dòng DB được tạo.
- **Response `200 OK` (`ChallengeSession` — additive-compatible)**:
  ```json
  {
    "status": "SUCCESS",
    "data": {
      "id": "session-uuid",
      "reasoningId": null,
      "reviewSubmissionId": "submission-uuid",
      "caseId": "case-uuid",
      "learningMode": "REVIEW_STUDY",
      "attemptId": null,
      "currentRound": 1,
      "isCompleted": false,
      "createdAt": "2026-12-02T08:00:00.000Z",
      "updatedAt": "2026-12-02T08:00:00.000Z",
      "contextSummary": {
        "promptText": "Vấn đề cần phân tích của case...",
        "decisionOrSolutionText": "Phương án giải pháp sinh viên đề xuất...",
        "reasoningText": "Lập luận căn cứ của sinh viên...",
        "analysisText": "Phân tích tình huống (hoặc null)"
      },
      "messages": [
        {
          "id": "msg-1",
          "sessionId": "session-uuid",
          "roundNumber": 1,
          "role": "CHALLENGE_SUPPORT",
          "content": "Câu hỏi phản biện vòng 1?",
          "createdAt": "2026-12-02T08:00:00.000Z"
        }
      ]
    }
  }
  ```
  *(Với `BRANCHING_STUDY`: `reasoningId` khác `null`, `attemptId` chứa UUID lượt làm, `contextSummary.promptText = node.situation`, `contextSummary.decisionOrSolutionText = option.option_text`, `contextSummary.reasoningText = reasoning.reasoning_text`, `analysisText = null`.)*

### 3.2. `POST /api/v1/challenge-support/sessions/:id/replies` — Gửi phản hồi Vòng 1 & Nhận câu hỏi Vòng 2
- **Request Body (`SendReplyDto`)**: `{ "reply": "1..1000 ký tự sau trim" }`.
- **Rules**: hỗ trợ cả phiên `BRANCHING_STUDY` và `REVIEW_STUDY` qua `LEFT JOIN`; kiểm tra `404` → ownership `403` → `PUBLISHED` `403` → `is_completed || current_round >= 2` trả **`409 Conflict` (`code: "MAX_ROUNDS_REACHED"`)** → gọi AI Vòng 2 trước khi mở transaction → cập nhật nguyên tử `WHERE id = $1 AND current_round = 1 AND is_completed = FALSE` (`0` dòng cập nhật → `ROLLBACK` + `409 MAX_ROUNDS_REACHED`).

### 3.3. `GET /api/v1/challenge-support/sessions/:id` & `POST /api/v1/challenge-support/sessions/:id/complete`
- Hỗ trợ cả hai loại phiên (`LEFT JOIN student_reasoning ... LEFT JOIN review_study_submissions ...`), kiểm tra `404` → ownership `403` → `PUBLISHED` `403`, trả cùng cấu trúc `ChallengeSession` giàu ngữ cảnh ở mục `3.1`.

### 3.4. Internal `POST /internal/v1/challenge-support/generate` (`ai-service/`)

Hai POST public tạo câu hỏi ở §3.1 và §3.2 nhận header tùy chọn `X-Challenge-Locale: vi|en`. Header thiếu, trùng hoặc ngoài hai giá trị được xử lý như thiếu. Gateway lấy locale hồ sơ từ owner đã xác thực. Không thay request body hay response public.

- **Auth**: Header `X-Internal-API-Key` (`401`/`403` nếu thiếu/sai).
- **Request Schema (`ChallengeRequest`)**:
  ```json
  {
    "session_id": "uuid",
    "reasoning_id": null,
    "review_submission_id": "uuid",
    "course_id": "uuid-optional",
    "student_reasoning": "Lập luận và giải pháp đã lưu",
    "case_context": "Bối cảnh tình huống / vấn đề của case",
    "round_number": 1,
    "retrieved_context": "",
    "previous_exchange": [],
    "ui_locale": "en",
    "profile_locale": "vi"
  }
  ```
- **Validation & Execution Contract**:
  - `@model_validator`: bắt buộc `(reasoning_id is None) != (review_submission_id is None)` → vi phạm trả `422 Unprocessable Entity`.
  - `round_number`: `1` hoặc `2` (`ge=1, le=2`; ngoài khoảng trả `422`).
  - Gateway sản phẩm luôn truyền course_id từ case đã xác minh. Request có course_id và retrieved_context không rỗng trả 422. Schema optional course_id cho fixtures legacy, không chạy truy xuất đa khóa học. Scoped retrieval dùng COMPLETED chunks. Chỉ dùng case context/reasoning khi DB xác nhận không có chunk hợp lệ. DB/embedding/retrieval failure trả 503.
  - Mọi khối `<sources>`, `<case_context>`, `<student_submission>`, `<previous_exchange>`, `<current_turn>` đều khử thẻ biên giả mạo trước khi đưa vào `provider.generate_text(...)`. Vòng 2 dùng riêng `<current_turn>` cho reply mới. Bài nộp và câu hỏi trước chỉ cung cấp ngữ cảnh.
  - `ui_locale` và `profile_locale` là hint tùy chọn, nhận `vi` hoặc `en` khi có giá trị. FastAPI trả 422 khi giá trị gửi nội bộ nằm ngoài enum. Ưu tiên ngôn ngữ rõ của lượt hiện tại, UI locale, profile locale, ngữ cảnh phiên, rồi VI.
  - JSON Structured Intent nội bộ từ cùng một lần generation bắt buộc có `intent` thuộc danh mục đóng, `focus`, `reference: null`, `context`, `evidence_access` và `language`. `context` mô tả đoạn gắn với focus của lượt hiện tại và nhận một trong `provided_evidence`, `planned_evidence`, `predicted_evidence`, `predicted_result`, `unavailable_evidence`, `source_mentioned`, `assumption`, `constraint`, `proposed_action`, `other`. `language` phân loại toàn bộ lượt hiện tại thành `VI`, `EN` hoặc `AMBIGUOUS`. Thiếu trường, trường dư, key trùng hoặc giá trị sai bị từ chối.
  - **[PO-ĐÃ-XÁC-NHẬN 03/12/2026, Gemini Structured JSON]** Lời gọi `generate_text` của Challenge bật `application/json` khi provider là Gemini. Adapter chuyển nguyên văn các text parts theo thứ tự và từ chối response thiếu text hoặc có part kiểu khác. Parser của Challenge kiểm đúng sáu trường và giữ strict validation, kể cả key trùng, JSON sai và focus ngoài danh mục. Adapter gửi một lần generation cho mỗi request nội bộ. Các chức năng AI khác tiếp tục dùng tùy chọn hiện hữu.
  - `focus` chọn một ID nguyên dương trong danh sách ứng dụng cấp cho lượt hiện tại. Khi chỉ có một lựa chọn, prompt chỉ định ID đó. Vòng 2 chỉ cấp thêm `"previous"` cho lượt xác nhận ngắn thuộc danh mục tiếp nối hoặc lượt có hình thức một tên riêng độc lập. Nhánh tên riêng yêu cầu `language: "AMBIGUOUS"`. Cả hai nhánh yêu cầu `context: "other"` và `evidence_access: "unknown"`. Lượt chỉ có số và lượt xác nhận được ứng dụng nhận diện trực tiếp tiếp tục dùng focus cố định. Số liệu giữ attribution. ID `0`, ID ngoài danh sách, `"previous"` không được cấp hoặc không tương thích và reference khác null đều dẫn đến policy rejection.
  - `evidence_access` mô tả khả năng có thêm bằng chứng **cho focus được chọn** qua `unknown`, `available`, `unavailable`, `prohibited` hoặc `limited`. Báo cáo nguồn khác đã thu thập hoặc đang khả dụng thuộc `provided_evidence` khi người học dựa vào nguồn đó. Kế hoạch hoặc dự đoán có hướng hỏi riêng và không xác lập khả năng truy cập. Một giới hạn về thời gian, nguồn lực hoặc quyền truy cập chỉ hướng câu hỏi về mức độ chắc chắn, giả định hoặc tác động nếu giới hạn đó liên quan đến bằng chứng của focus. Nếu người học đã dẫn bằng chứng, câu hỏi đánh giá bằng chứng hiện có dù việc thu thập thêm bị giới hạn. Nếu focus là hành động mới, câu hỏi giữ hành động và vị trí của focus. Renderer dùng câu hỏi trước để tiếp nối giới hạn khi focus quy chiếu lượt trước. Với focus hiện tại, provider chỉ lấy giới hạn cũ khi reply cho biết giới hạn đó còn áp dụng cho focus đã chọn.
  - **[PO-ĐÃ-XÁC-NHẬN 03/12/2026, M03]** Với `planned_evidence` và `evidence_access` báo hạn chế, metadata hiện hành thiếu căn cứ cho renderer xác định lệnh cấm hoặc giới hạn áp dụng cho nguồn nào. Câu hỏi giữ kế hoạch và vị trí focus, dùng điều kiện về khả năng tiếp cận để hỏi tác động hoặc giả định. Câu hỏi tránh khẳng định kế hoạch bị cấm và tránh yêu cầu sử dụng nguồn có thể bị hạn chế. Các focus nêu rõ ràng buộc hoặc bằng chứng không khả dụng vẫn có hướng phản biện riêng.
  - Renderer dùng trạng thái ngữ nghĩa để chọn hướng phản biện và vị trí focus để quy chiếu khi lượt có nhiều ý. Mẫu câu, nhãn, ordinal và đơn vị thuộc danh mục ứng dụng. Số liệu đã xác thực lấy từ đúng lượt người học và có attribution. Lượt chỉ có số sử dụng chuỗi locale fallback. Các trường Structured Intent chỉ nằm trong JSON từ provider.
  - Hậu kiểm chỉ chấp nhận một câu hỏi. Từ chối output thiếu dấu hỏi, preamble, đáp án, grading, xếp hạng, đúng/sai/đậu/rớt. Không tự thêm dấu hỏi. Guard trả 503 với CHALLENGE_OUTPUT_REJECTED để Gateway dừng retry. Retry transient tối đa hai lần và tối đa ba lần generate_text tổng cộng. Public giữ 502 AI_SERVICE_UNAVAILABLE.
- **Response `200 OK` (`ChallengeResponse`)**:
  ```json
  {
    "counter_question": "Nếu dòng tiền hoạt động giảm thêm 15% trong quý tới, phương án tái cơ cấu nợ của bạn sẽ ưu tiên khoản mục nào trước?",
    "round_number": 1,
    "is_final_round": false
  }
  ```

### 3.5. Tương thích, quyền và thử lại

- Branching reasoning đã lưu được hỗ trợ kể cả bản ghi khác rỗng dưới 10 ký tự. Review Study giữ giới hạn từng field của SubmitReviewStudyDto. Reply trim tại service, từ chối whitespace-only và giữ raw max 1000 của DTO.
- XOR kiểm thử 0, 2 mục tiêu, UUID sai và null explicit. FE dùng union hai shape loại trừ và wrapper string cũ. Gateway xác minh quan hệ student/case/course/node/option/attempt. FE đối chiếu session.caseId với route trước khi hiện transcript hoặc thao tác.
- AI chạy ngoài transaction ghi. Re-check ownership/mode/publication trước persistence. Round hoặc final flag sai từ AI trả 502 và không ghi. Reply conditional update và hai messages trong cùng transaction. Complete idempotent, không thêm message, trả snapshot nhất quán. Reply thua complete hoặc request khác trả 409 và FE tải lại state.
- **06.3 direct link (R04-ALLOWLIST).** Case URL phải truy cập được theo INV-01. E3 GET /api/v1/review-study/submissions/:submissionId sử dụng FK s.case_id, trả id/caseId/studentId từ bản ghi đã kiểm tra STUDENT owner và PUBLISHED. E4 reflection và E5 feedback nhận submissionId và kiểm tra owner cùng publication của case thực. Hai endpoint giữ nguyên contract. E5 khi chờ trả feedback null. E4 trước feedback hoặc sau phản tư trả 409.
- ReviewFeedbackPage ràng buộc kết quả E3 với caseId, submissionId trong URL và người dùng hiện tại trước E5, trước hiển thị case/bài nộp/reflection và trước thao tác E4. Nếu nhánh fallback E2 được dùng, vẫn xác minh case và owner từ response thật. ID bắt buộc thiếu hoặc sai phải từ chối. Dùng state từ chối đã có. Chặn stale ready state và bỏ response của route cũ khi caseId, submissionId hoặc user đổi.
- Exact owner/case/PUBLISHED cho phép đúng nội dung. Owner đúng nhưng sai case bị chặn ở 06.3. Wrong owner hoặc unpublished bị chặn ở Backend, UI giữ trạng thái từ chối. Các ca từ chối không được gọi E5/E4 từ trang, không mount form, không lộ nội dung cũ hoặc sai case. E3/E4/E5 không nhận caseId của URL trình duyệt. Không đổi route/DTO Backend để sửa lỗi ghép ID ở UI.
