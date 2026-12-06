# ADR-003: Kiến trúc Mở rộng cho Hoàn thiện Sản phẩm Toàn diện (Phương án D)

> - **Document Class**: `[LIVING ARCHITECTURE / OPS SPEC]`
> - **Status**: **`[APPROVED — Toàn bộ Mục 2.1–2.6 đã được PO phê duyệt tường minh ngày 2026-12-06: Mục 2.1, 2.2 & AI Review Study (2.3) cho Spec 020; phần AI Feedback Assist (2.3) và toàn bộ Mục 2.4–2.6 cho Spec 021–025 theo chỉ thị CONTINUOUS EXECUTION & DOCUMENTATION FREEZE §3]`** *(Tuân thủ `FEATURE-DELIVERY-WORKFLOW.md §4 Plan`)*
> - **Date**: `2026-12-06`
> - **Supersedes / Extends**: Bổ sung cho [ADR-001](ADR-001-TECHNOLOGY-STACK.md) và [SERVICE-BOUNDARIES.md](SERVICE-BOUNDARIES.md) nhằm đáp ứng 10 chức năng và định hướng kỹ thuật `T1–T10` của Phương án D.

---

## 1. Bối cảnh (Context)

Ngày `06/12/2026`, Product Owner phê duyệt **Phương án D — Full Product Completion** trên baseline `33d9aea5bc5af51b060f31c9c699a462c0d67670`. Trong khi nền tảng 3 tầng cốt lõi (`React 19 SPA` + `NestJS 10 Gateway` + `FastAPI AI Service` + `PostgreSQL 16/pgvector` + `MinIO` + `Redis 7`) được giữ nguyên theo `ADR-001`, một số nghiệp vụ mới trong Phương án D đòi hỏi chuẩn hóa thư viện và ranh giới kiến trúc rõ ràng trước khi triển khai các gói `SLICE-02`..`07`:
1. Chống tạo trùng Case bền vững trong PostgreSQL (`T1`) và đồng bộ bậc thang timeout (`T4`).
2. Chia đoạn văn bản theo đơn vị token có overlap (`T2`) và đảm bảo tính tương thích không gian vector khi dùng OpenAI làm dự phòng cho Gemini (`T3`, `T10`).
3. Bổ sung 2 năng lực AI nội bộ mới: AI tự động sinh `REVIEW_STUDY` (`#1`, `C7`, `T5`) và AI gợi ý nháp nhận xét định tính cho giảng viên (`#8`, `C8`).
4. Xác thực Google Login (`#4`), Microsoft Login (`#5`) kèm xác minh sở hữu khi trùng email (`A4`), gửi email khôi phục mật khẩu (`#6`, `A6`) và nhắc hạn nộp bài trong ứng dụng + qua email (`#9`, `E5`).
5. Cơ chế phiên bản hóa tình huống (`Case Versioning` — `#10`, `D1–D4`) bảo toàn tuyệt đối dữ liệu học tập lịch sử.

---

## 2. Các Quyết định Kiến trúc Theo Từng Gói (Approved for `Spec 020` vs Proposed for `Spec 021–025`)

### 2.1. Khử trùng Sinh Case Bền vững trong PostgreSQL (`T1`) & Bậc thang Timeout (`T4`) — `[APPROVED FOR SPEC 020 PLAN — 2026-12-06]`
- **Phân loại**: `[B. Project-Owner Decision: T1, T4]` · **`[APPROVED FOR SPEC 020 PLAN — 2026-12-06]`**
- **Thiết kế đã duyệt cho `SLICE-02 / Spec 020` (Migration `V10`)**:
  - Tạo bảng `case_generation_requests` tại PostgreSQL (`id UUID PK`, `idempotency_key VARCHAR(128) NOT NULL`, `lecturer_id UUID NOT NULL`, `course_id UUID NOT NULL`, `learning_mode VARCHAR(50) NOT NULL`, `request_fingerprint VARCHAR(64) NOT NULL`, `status VARCHAR(30) CHECK (status IN ('IN_PROGRESS','COMPLETED','FAILED'))`, `case_id UUID REFERENCES cases(id) ON DELETE SET NULL`, `error_code VARCHAR(64)`, `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`, `expires_at TIMESTAMPTZ`, `UNIQUE (lecturer_id, idempotency_key)`).
  - Backend Gateway kiểm tra và khóa giao dịch bản ghi theo `(lecturer_id, idempotency_key)` trước khi gọi `AiClientService`: nếu `COMPLETED` và còn hạn (cùng `request_fingerprint`) → trả ngay `case_id` đã lưu (không `INSERT` bản nháp thứ hai); nếu khác tham số trên cùng khóa → trả `409 Conflict`; nếu `IN_PROGRESS` (chưa quá hạn stale) → trả `409 Conflict` rõ ràng; nếu `FAILED` hoặc hết hạn → cho phép thử lại an toàn.
  - **Đồng bộ bậc thang Timeout mục tiêu ban đầu (`T4`)** *(sẽ được đo kiểm lại bằng thời gian thực thi thật bao gồm retry trong `Spec 020`)*:
    - Sinh Case (`POST /cases/generate`): **`Frontend 90s` > `Backend Gateway 65s` > `FastAPI tổng ngân sách sinh Case ≤ 45s`** (tách rõ timeout mỗi lần thử LLM và trần tổng thời gian xử lý để không bao giờ vượt `45s` ở tầng AI).
    - Nạp tài liệu (`POST /courses/:courseId/materials`): `Frontend 75s` > `Backend Gateway 60s` > `FastAPI Ingestion 50s`.
    - Phản biện AI (`Challenge Support`) & AI Gợi ý Nháp Nhận xét Định tính (`Feedback Assist`, `Spec 024`): **`Frontend 40s` > `Backend Gateway 30s` > `FastAPI LLM call 22s`**.

### 2.2. Chuẩn hóa Token Chunking (`T2`) & Cô lập Không gian Vector Đa Provider (`T3`, `T10`) — `[APPROVED FOR SPEC 020 PLAN — 2026-12-06]`
- **Phân loại**: `[B. Project-Owner Decision: T2, T3, T10]` · `[E. Approved Dependency for Spec 020: tiktoken]` · **`[APPROVED FOR SPEC 020 PLAN — 2026-12-06]`**
- **Thiết kế đã duyệt cho `SLICE-02 / Spec 020` (Migration `V10`)**:
  - **Token Chunking phù hợp với model (`T2`)**: Mục tiêu chia đoạn mặc định **`RAG_CHUNK_SIZE=600` tokens** và **`RAG_CHUNK_OVERLAP=100` tokens** thống nhất trên toàn bộ `config.py`, `docker-compose.yml` và `.env.example`, lưu thêm cột `token_count INTEGER` trong `document_chunks`. Sử dụng bộ đếm token phù hợp với từng họ model (bộ mã hóa `tiktoken` `cl100k_base` chính xác cho họ OpenAI và bộ ước lượng/đếm token chuẩn hóa tương thích SentencePiece/Gemini offline không gây độ trễ mạng cho mỗi đoạn nhỏ).
  - **Tương thích Embedding `768d` & Dự phòng OpenAI có kiểm soát (`T3`)**:
    - Sửa `OpenAIProvider` truyền tường minh `dimensions=768` cho `text-embedding-3-small` và ánh xạ `json_mode=True` → `response_format={"type": "json_object"}` (loại bỏ `json_mode` khỏi `**kwargs` trước khi gọi SDK).
    - **Cấm tuyệt đối trộn không gian vector khác nhau**: Thêm cột `embedding_model VARCHAR(100) NOT NULL DEFAULT 'gemini-embedding-001'` vào `document_chunks`. Mọi truy vấn cosine trong `VectorRetriever` bắt buộc lọc `WHERE dc.embedding_model = $active_embedding_model`. Khi Gemini LLM gặp sự cố tạm thời nhưng kho tài liệu đã nhúng bằng `gemini-embedding-001`, hệ thống có thể chuyển riêng tầng sinh văn bản sang OpenAI (`gpt-4o-mini`) trên đúng các đoạn trích đã truy xuất hợp lệ mà không trộn vector hai model; nếu đổi `EMBEDDING_PROVIDER=openai`, tài liệu phải được index theo `text-embedding-3-small` (`768d`) riêng biệt.
  - **Chọn model theo nghiệp vụ & tách `task_type` (`T10`, `AI-A06`)**: Tách biến cấu hình model theo tác vụ (`AI_CASE_GEN_MODEL`, `AI_CHALLENGE_MODEL`) mặc định ghim `gemini-3.5-flash` (dự phòng `gpt-4o-mini`), đồng thời tách chính xác `task_type="retrieval_document"` khi index tài liệu và `task_type="retrieval_query"` khi nhúng câu truy vấn ở Gemini.

### 2.3. Mở rộng Ranh giới Nội bộ FastAPI AI Service (`#1` AI Review Study & `#8` AI Gợi ý Nhận xét) — `[APPROVED — PO 2026-12-06]`
- **Phân loại**: `[B. Project-Owner Decision: C7, C8, T5]` · `[D. Architectural Boundary Extension]`
- **Phần ĐÃ PHÊ DUYỆT cho `SLICE-02 / Spec 020` (`[APPROVED FOR SPEC 020 PLAN — 2026-12-06]`)**:
  - Giữ nguyên nguyên tắc cô lập `Frontend → Backend Gateway (/api/v1/*) → Internal FastAPI (/internal/v1/*)`.
  - **AI sinh `REVIEW_STUDY` (`#1`, `C7`, `T5`)**: Mở rộng `POST /internal/v1/generation/generate-case` nhận `learning_mode = "REVIEW_STUDY"` (song song giữ nguyên luồng tạo thủ công `POST /api/v1/cases`), bắt buộc kiểm chứng nguồn tài liệu `COMPLETED` có chunks hợp lệ (`T5` / `DEC-01 → A`), bọc `<sources>...</sources>`, xuất cấu trúc Pydantic v2 nghiêm ngặt `{ title, description, context_text, problem_text, source_chunks }` (tình huống mở học thuật, không sinh sẵn lời giải của sinh viên, không chấm điểm), và lưu ở trạng thái `DRAFT` tại Gateway (kèm khử trùng qua `case_generation_requests`).
- **Phần ĐÃ PHÊ DUYỆT cho `SLICE-06 / Spec 024` (`[APPROVED FOR SPEC 024 G7 — PO 2026-12-06]` · Migration `V14`)**:
  - **AI gợi ý nhận xét cho giảng viên (`SLICE-06` — `#8`, `C8`)**: Thêm `POST /internal/v1/feedback-assist/suggest` (timeout LLM `22s`, model `AI_FEEDBACK_SUGGEST_MODEL` qua `providers/factory.py`), chỉ gọi từ Gateway `POST /api/v1/lecturer-feedback/suggest` (timeout `30s`, Frontend `40s`, `@Roles("LECTURER")` + kiểm tra sở hữu khóa học).
    - **Rào chắn Sư phạm (`Zero AI Grading`, `FND §6.1`)**: Bọc bài làm của sinh viên trong thẻ dữ liệu không tin cậy `<student_work>...</student_work>`; schema đầu ra Pydantic v2 và bộ lọc hậu kiểm từ chối mọi con số điểm (`8/10`, `8.5 điểm`, `85%`), xếp loại (`Đạt`, `Trượt`, `Không đạt`, `Giỏi`, `Khá`, `Trung bình`, `Yếu`, `Kém`, `Pass`, `Fail`, `Grade A–F`) hoặc phán xét đúng/sai tuyệt đối. API chỉ trả về `{ suggestedText }` để đổ vào ô soạn thảo trên giao diện; **tuyệt đối không tự ghi vào bảng `lecturer_feedback`** cho đến khi Giảng viên xem xét, chỉnh sửa và bấm gửi xác nhận.
  - **Mở rộng Lược đồ Sư phạm `V14` (`C3`, `C4`, `D6`)**: Bổ sung `case_nodes.is_pivotal BOOLEAN NOT NULL DEFAULT FALSE` (bắt buộc lập luận khác rỗng sau `trim()` trước khi nộp phản tư) và `cases.max_attempts INTEGER NULL CHECK (max_attempts IS NULL OR max_attempts >= 1)` (giới hạn tạo lượt làm mới `409 MAX_ATTEMPTS_REACHED`, bảo toàn `100%` lượt làm lịch sử).

### 2.4. Dịch vụ Gửi Email Giao dịch & Bộ Lập lịch Nhắc hạn (`#6, #9` — `A4, A6, E5`) — `[APPROVED FOR SPEC 021 & SPEC 025 G7 — PO 2026-12-06]`
- **Phân loại**: `[B. Project-Owner Decision: A4, A6, E5]` · `[E. Approved Dependency for Spec 021/025: nodemailer + Mailpit]` · **`[APPROVED — PO 2026-12-06]`**
- **Thiết kế đã duyệt (`SLICE-03 / Spec 021` & `SLICE-07 / Spec 025`)**:
  - **Thư viện gửi thư**: Sử dụng `nodemailer` gọn nhẹ trong module dùng chung `backend/src/common/mail/` (kết nối SMTP chuẩn cấu hình qua `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`). Không cài đặt framework queue nặng.
  - **Môi trường phát triển & kiểm thử tự động**: Bổ sung dịch vụ nhẹ `axllent/mailpit` vào cấu hình dev/test Compose để bắt toàn bộ email khôi phục mật khẩu, xác minh liên kết tài khoản trùng email và nhắc hạn phục vụ kiểm thử E2E mà không phát tán thư ra ngoài.
  - **Lập lịch nhắc hạn (`SLICE-07` / `Spec 025` · Migration `V15`)**: Bổ sung `cases.due_at TIMESTAMPTZ NULL`, `cases.late_policy VARCHAR(32) NOT NULL DEFAULT 'ALLOW_LATE_WITH_TAG'` (`ALLOW_LATE_WITH_TAG` gắn `is_late = TRUE` vs `CLOSE_AFTER_DEADLINE` chặn `403 DEADLINE_CLOSED`), cùng bảng `notifications` và `notification_deliveries` (`UNIQUE (case_id, user_id, reminder_window, channel)` cho hai mốc `'24H'` và `'2H'` trên hai kênh `'IN_APP'` và `'EMAIL'`). Sử dụng vòng quét định kỳ nhẹ (`setInterval(...).unref()` cấu hình qua `NOTIFICATION_REMINDER_INTERVAL_MS`, quản lý theo vòng đời `OnModuleInit`/`OnModuleDestroy` của NestJS, tắt chạy nền tự động khi `NODE_ENV === 'test'`) kết hợp khóa tư vấn phiên `pg_try_advisory_lock(2026025001)` để đảm bảo mỗi mốc nhắc hạn chỉ phát đúng 1 thông báo In-App và 1 Email cho mỗi sinh viên ghi danh chưa hoàn thành tình huống.

### 2.5. Xác thực Google / Microsoft OAuth 2.0 & Liên kết Tài khoản An toàn (`#4, #5` — `A1–A4`) — `[APPROVED FOR SPEC 021 G7 — PO 2026-12-06]`
- **Phân loại**: `[B. Project-Owner Decision: A1–A4]` · `[E. Approved Dependency for Spec 021: google-auth-library / jose]` · **`[APPROVED — PO 2026-12-06]`**
- **Thiết kế đã duyệt (`SLICE-03 / Spec 021` · Migration `V11`)**:
  - Backend Gateway xác thực trực tiếp Authorization Code / OIDC ID Token với Google (`google-auth-library`) và Microsoft Entra ID (`jose` / OIDC JWKS chuẩn, chấp nhận cả tài khoản cá nhân lẫn tổ chức `common` tenant theo `A3`), sau đó cấp JWT nội bộ của EduBranch-AI.
  - **Chống chiếm đoạt tài khoản trùng email (`A4`)**: Nếu email từ Google/Microsoft trùng với một tài khoản đã tồn tại trong bảng `users` mà chưa từng liên kết provider đó, Gateway **tuyệt đối không tự động đăng nhập/gộp ngay**, mà trả trạng thái `LINK_VERIFICATION_REQUIRED` yêu cầu người dùng xác minh quyền sở hữu (nhập mật khẩu hiện tại của tài khoản đó hoặc xác nhận qua liên kết gửi tới chính hộp thư đó) trước khi ghi dòng liên kết vào `user_oauth_accounts`.

### 2.6. Mô hình Dòng Phiên bản Bất biến cho `Case Versioning` (`#10` — `D1–D4`) — `[APPROVED FOR SPEC 023 G7 — PO 2026-12-06]`
- **Phân loại**: `[B. Project-Owner Decision: D1–D4]` · `[D. Architectural Decision — APPROVED FOR SPEC 023 G7 — PO 2026-12-06]`
- **Thiết kế đã duyệt (`SLICE-05 / Spec 023` · Migration `V13`)**:
  - Mỗi phiên bản tình huống là một bản ghi độc lập trong bảng `cases` liên kết qua `case_group_id UUID NOT NULL` (khởi tạo bằng chính `id` của phiên bản `v1`), `parent_case_id UUID REFERENCES cases(id)` và `UNIQUE (case_group_id, version)`, **giữ nguyên tuyệt đối quy trình duyệt 4 trạng thái (`DRAFT → REVIEWED → APPROVED → PUBLISHED`) mà không sinh thêm trạng thái thứ 5 trên cột `status`** (sử dụng trường quan hệ dòng phiên bản để phân biệt bản `PUBLISHED` mới nhất cho sinh viên mới và bản `PUBLISHED` cũ cho sinh viên đã tham gia).
  - Khi một Case `PUBLISHED` đã phát sinh lượt học (`branching_attempts` hoặc `review_study_submissions`), mọi yêu cầu chỉnh sửa sẽ nhân bản toàn bộ cây `case_nodes`/`case_options` (hoặc `context_text`/`problem_text`) sang một dòng `cases` mới (`version = prev + 1`, `status = 'DRAFT'`). Ràng buộc `C6` áp dụng **1 bài nộp `Review Study` / sinh viên / tình huống gốc (`case_group_id`)** — việc xuất bản phiên bản mới không tự động mở thêm lượt nộp mới. Nhờ đó, toàn bộ khóa ngoại từ bài làm, lập luận, phiên phản biện AI, nhận xét giảng viên và thống kê của sinh viên cũ vẫn trỏ nguyên vẹn vào `case_id` của phiên bản cũ mà không cần di chuyển hay sửa đổi dữ liệu lịch sử.

---

## 3. Tác động & Quy tắc Cập nhật Tài liệu Quy chuẩn
- Bản dự thảo ADR-003 này được trình PO xem xét tại cổng Plan; **không ảnh hưởng đến phạm vi `SLICE-01` (`Spec 019`)** vì `SLICE-01` hoàn toàn không cài thêm thư viện runtime mới (chỉ dùng PostgreSQL, NestJS và GitHub Actions sẵn có).
- Khi từng phần của `ADR-003` được PO thông qua ở cổng Plan của `SLICE-02`..`07`, các tệp quy chuẩn tương ứng (`00-project-foundation.md`, `feature-case-review.md`, `feature-lecturer-feedback.md`, `feature-notification.md`, `DATA-MODEL.md`) sẽ được cập nhật đồng bộ trong chính gói được ủy quyền đó.
