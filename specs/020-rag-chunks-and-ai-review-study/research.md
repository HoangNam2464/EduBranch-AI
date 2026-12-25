# Phase 0 Technical Research: Đoạn trích Nguồn RAG (`02.7`), AI Sinh `Review Study`, Khử trùng Bền vững & Chuẩn hóa Tầng AI/Vector (SLICE-02 / Spec 020)

**Date**: `2026-12-06` | **Spec**: [spec.md](spec.md) | **Approved ADR Scope**: [ADR-003 §2.1, §2.2 & §2.3 (AI Review Study)](../../docs/architecture/ADR-003-FULL-COMPLETION-EXTENSIONS.md)

---

## R1. AI Sinh Tình huống `REVIEW_STUDY` Bám Nguồn Giáo trình (`#1`, `C7`, `T5`, `DEC-01 → A`)

- **Decision**:
  - Mở rộng `POST /api/v1/cases/generate` (DTO `GenerateCaseDto`) nhận thêm `learningMode?: 'BRANCHING_STUDY' | 'REVIEW_STUDY'` (mặc định `'BRANCHING_STUDY'`) và `idempotencyKey?: string`. Khi `learningMode === 'REVIEW_STUDY'`, tham số `numNodes` được bỏ qua.
  - Mở rộng `POST /internal/v1/generation/generate-case` trong `ai-service` với trường `learning_mode: Literal["BRANCHING_STUDY", "REVIEW_STUDY"] = "BRANCHING_STUDY"`.
  - Định nghĩa schema Pydantic v2 nghiêm ngặt `ReviewCaseGenerationOutput`:
    - `title: str` (`min_length=5, max_length=500`)
    - `description: str` (`min_length=20, max_length=2000`)
    - `context_text: str` (`min_length=80`) — bối cảnh tình huống thực tiễn bám sát `<sources>...</sources>`
    - `problem_text: str` (`min_length=40`) — câu hỏi/thách thức phân tích mở yêu cầu sinh viên đề xuất giải pháp và lập luận
    - `source_chunks: list[UUID]` (`min_length=1`) — kiểm tra bắt buộc thuộc tập `retrieved_chunk_ids`
  - **Rào chắn Sư phạm (`Zero AI Grading` & Không giải hộ)**: Validator trên `ReviewCaseGenerationOutput` từ chối đầu ra nếu `context_text` hoặc `problem_text` chứa mục giải hộ mẫu (ví dụ *"Lời giải mẫu:"*, *"Đáp án chuẩn:"*, *"Sample Solution:"*, *"Model Answer:"*) hoặc mẫu chấm điểm số/xếp loại (`\b\d+(\.\d+)?\s*/\s*(10|100)\b`, *"Thang điểm:"*, *"Rubric chấm sinh viên:"*).
  - Tại `CaseService.generateCase`, khi `learningMode === 'REVIEW_STUDY'`, Gateway chèn duy nhất dòng `cases` (`learning_mode = 'REVIEW_STUDY'`, `status = 'DRAFT'`, `title`, `description`, `context_text`, `problem_text`, `root_node_id = NULL`) trong cùng giao dịch hoàn tất bản ghi `case_generation_requests`, không tạo bất kỳ `case_nodes` hay `case_options` nào (`FND §5`).
  - Trên Frontend: `AiStudioPage.tsx` mở khóa `OptionCard B` (`mode === "REVIEW"`), giữ nguyên `OptionCard C` (`mode === "MANUAL"`), truyền `learningMode` và `idempotencyKey` qua `CaseGenerationState` tới `CasesPage.tsx` (`03.2`/`03.3`), sau đó `CasesPage` điều hướng tới `PATHS.LECTURER.CASE_REVIEW` (`/lecturer/cases/:caseId/review`), vốn đã render trình biên tập `03.7` cho `REVIEW_STUDY`!
- **Rationale**: Tái sử dụng trọn vẹn luồng kiểm chứng nguồn `DEC-01 → A` ở Gateway, wizard 3 bước `07.6 → 07.5 → 07.7` và hộp thoại tiến trình `03.2`/`03.3` mà không sinh route thừa hay phá vỡ tương thích ngược của `BRANCHING_STUDY`.
- **Alternatives considered**: Tạo endpoint riêng `POST /api/v1/cases/generate-review` — bị loại vì nhân đôi toàn bộ logic kiểm tra quyền khóa học, kiểm tra tài liệu `COMPLETED`, bảng idempotency `case_generation_requests` và trạng thái router trên `CasesPage`.

---

## R2. API Đọc Đoạn trích `GET /api/v1/materials/:id/chunks` & Màn `02.7` (`#2`, `B4` / `BE-PROP-1`)

- **Decision**:
  - Thêm phương thức `MaterialService.getMaterialChunks(materialId: string, lecturerId: string)` và route `GET /api/v1/materials/:id/chunks` trên `MaterialController` (`@UseGuards(JwtAuthGuard, RolesGuard)`, `@Roles("LECTURER")`, `@Param("id", new ParseUUIDPipe())`).
  - Truy vấn kiểm tra quyền sở hữu chỉ trong 1 câu SQL kết hợp `teaching_materials tm JOIN courses c ON c.id = tm.course_id`:
    - Không có dòng → `404 NotFoundException`.
    - `c.lecturer_id !== lecturerId` → `403 ForbiddenException` (đồng thời `RolesGuard` đã chặn `STUDENT` và `ADMIN` với `403`, thỏa mãn tuyệt đối `B4` / `BE-PROP-1`).
  - Truy vấn danh sách đoạn trích từ `document_chunks` theo `WHERE material_id = $1 ORDER BY chunk_index ASC`, trả về:
    - Siêu dữ liệu tổng hợp: `materialId`, `processingStatus`, `chunkCount` (số đoạn thực tế), `pageCount` (`MAX(page_number)` cho PDF hoặc `null` cho DOCX), `totalTokens` (`COALESCE(SUM(token_count), 0)`), `embeddingModel` (giá trị `embedding_model` của các đoạn trích hoặc `null` khi chưa có đoạn trích).
    - Mảng `chunks`: `[{ id, chunkIndex, pageNumber, tokenCount, embeddingModel, chunkText, createdAt }]`.
  - Trên `RagSourceInspectorPage.tsx` (`02.7`, Figma `483:11148` / `483:15255`):
    - Giữ nguyên bố cục 2 cột đã dựng khớp Figma (`3` thẻ `SummaryCard` ở trên + thẻ `SectionCard` *"Đoạn trích đã lập chỉ mục"* + `OtherMaterials` + cột phải `Thông tin tài liệu` & `Cách AI dùng nguồn`).
    - Cập nhật thẻ KPI *"Số trang"* hiển thị `chunksData.pageCount ?? "—"` (thay vì luôn `"—"`).
    - Thay thế `StateCard` tĩnh *"Chưa có API trả về đoạn trích"* bằng danh sách thẻ đoạn trích thật: hiển thị huy hiệu `#01`, huy hiệu `Trang X` (nếu `pageNumber != null`), số token (`~N tokens`), nội dung `chunkText` rõ ràng, thanh tìm kiếm nhanh trong tài liệu và phân trang phía client (`10` đoạn/trang) để tài liệu dài `100+` đoạn trích vẫn hiển thị tức thời, không giật lag. Khi tài liệu `PENDING`/`PROCESSING`/`FAILED` hoặc `0` đoạn trích, hiển thị `StateCard` đúng theo `doc.processingStatus`.
- **Rationale**: Một tài liệu giáo trình điển hình (`<= 50 MB` văn bản học thuật) có từ `10` đến `300` đoạn trích (`~30 KB – 600 KB` JSON nén gzip), trả về trọn mảng có thứ tự kèm lọc/phân trang tức thời trên `02.7` giúp Giảng viên tìm kiếm từ khóa xuyên suốt toàn bộ tài liệu mà không cần gọi lại mạng ở mỗi ký tự gõ.
- **Alternatives considered**: Chỉ phân trang phía server không trả tổng thể — làm mất khả năng đếm chính xác `pageCount`/`totalTokens` và làm chậm thao tác lọc nhanh nội dung đoạn trích trên màn `02.7`.

---

## R3. Khử trùng Sinh Case Bền vững trong PostgreSQL (`T1` / `DEC-02`, Migration `V10`)

- **Decision**:
  - Tạo bảng `case_generation_requests` trong `backend/migrations/V10__generation_idempotency_and_chunk_meta.sql` với `UNIQUE (lecturer_id, idempotency_key)`.
  - Tính `request_fingerprint` bằng `SHA-256` chuẩn hóa của `{ courseId, learningMode, sortedMaterialIds, trimmedTopicHint, effectiveNumNodes }`.
  - Quy trình nguyên tử tại `CaseService.generateCase`:
    1. Nếu client không gửi `idempotencyKey`, tạo UUID ngẫu nhiên (vẫn ghi vết kiểm toán vào `case_generation_requests`). Khi gọi từ Web UI (`AiStudioPage` → `CasesPage`), Frontend luôn sinh sẵn `idempotencyKey` (`crypto.randomUUID()`) ngay lúc bấm nút ở Bước 3 (`07.7`).
    2. Mở giao dịch ngắn với `INSERT INTO case_generation_requests ... ON CONFLICT (lecturer_id, idempotency_key) DO NOTHING RETURNING *`; nếu xung đột thì `SELECT * FROM case_generation_requests WHERE lecturer_id = $1 AND idempotency_key = $2 FOR UPDATE`:
       - Nếu `expires_at <= NOW()` hoặc `status = 'FAILED'`: cập nhật lại dòng sang `status = 'IN_PROGRESS'`, cập nhật `request_fingerprint`, xóa `error_code`, gia hạn `expires_at = NOW() + INTERVAL '24 hours'` và cho phép thực thi mới.
       - Nếu `request_fingerprint` khác yêu cầu hiện tại: trả ngay `409 ConflictException` (*"Idempotency key already used with different generation parameters"*).
       - Nếu `status = 'COMPLETED'` và `case_id IS NOT NULL`: đọc lại Case từ CSDL và trả về ngay (không gọi `AiClientService`, không `INSERT` bản nháp thứ hai).
       - Nếu `status = 'IN_PROGRESS'` và `updated_at > NOW() - INTERVAL '90 seconds'`: trả `409 ConflictException` (*"Case generation request is already in progress"*). (Nếu tiến trình cũ bị crash treo quá `90s` vượt quá timeout Gateway `65s`, tự động thu hồi cho phép chạy lại để không bị kẹt vĩnh viễn!).
    3. Sau khi `AiClientService.generateCase` thành công, trong cùng một giao dịch PostgreSQL: `INSERT INTO cases` (+ `case_nodes`/`case_options` nếu `BRANCHING_STUDY`) **và** `UPDATE case_generation_requests SET status = 'COMPLETED', case_id = $newCaseId, updated_at = NOW()`. Nếu lỗi bất kỳ bước nào: `UPDATE case_generation_requests SET status = 'FAILED', error_code = $code, updated_at = NOW()`.
  - Gỡ bỏ `IdempotencyManager` lưu trong RAM (`_cache` dict) khỏi `ai-service/app/generation/case_generator.py` để tuân thủ đúng `FND §3` (toàn bộ persistence thuộc về Backend Gateway + PostgreSQL).
- **Rationale**: Đảm bảo tính bền vững 100% qua mọi lần restart của cả `backend` lẫn `ai-service`, chống race condition bằng khóa dòng PostgreSQL mà không giữ giao dịch mở trong suốt `45s` chờ LLM!

---

## R4. Toán học Ngân sách Thời gian Chờ Đầu-Cuối (`T4` / `AI-A02` / `F-RCV01-M1`)

- **Decision**:
  - Thiết lập bậc thang nghiêm ngặt `Frontend > Backend Gateway > FastAPI AI Service`:
    1. **Sinh Case (`POST /cases/generate`)**:
       - Frontend (`caseService.generateCase`): `CASE_GENERATION_TIMEOUT_MS = 90_000` (`90s`, ghi đè mức mặc định `30s` của `apiClient`).
       - Backend Gateway (`AI_SERVICE_TIMEOUT_MS`): mặc định nâng từ `60_000` lên **`65_000` (`65s`)**; khi nhận `AbortError` hoặc HTTP `504` từ `ai-service`, Gateway đánh dấu `case_generation_requests.status = 'FAILED'` và trả HTTP **`504 GatewayTimeoutException`** (khớp chính xác `resolveGenerationErrorKey(504) -> "g3.generation.failedTimeout"` trên màn `03.3`!).
       - FastAPI AI Service (`AI_CASE_GEN_TOTAL_TIMEOUT_SECONDS = 45.0`, `AI_CASE_GEN_ATTEMPT_TIMEOUT_SECONDS = 38.0`, mỗi lượt gọi bị kẹp tại `min(38.0, remaining)` trong ngân sách tổng `45.0s` tính bằng `time.monotonic()` bao trùm cả bước `retrieve_chunks`): cho phép lượt gọi `gemini-3.5-flash` hợp lệ `11s–35s` hoàn tất ngay ở lượt đầu mà không bị cắt sớm ở `22s`, đồng thời trước mỗi lượt retry kiểm tra `remaining >= 4.0s` và trả HTTP `504` trước mốc `45s`.
    2. **Nạp tài liệu (`POST /courses/:courseId/materials`)**:
       - Frontend: `MATERIAL_UPLOAD_TIMEOUT_MS = 75_000` (`75s`, đã có từ `Spec 019 F-07`).
       - Backend Gateway: `AI_INGESTION_TIMEOUT_MS = 60_000` (`60s`).
       - FastAPI AI Service: `AI_INGESTION_INTERNAL_TIMEOUT_SECONDS = 50.0` (`50s` `asyncio.wait_for` bọc toàn bộ pipeline parse + chunk + embed + store để chủ động dọn dẹp trước khi Gateway ngắt ở `60s`).
    3. **Phản biện AI (`Challenge Support`)**:
       - Frontend (`challengeSupportService.ts`): `CHALLENGE_SUPPORT_TIMEOUT_MS = 40_000` (`40s`).
       - Backend Gateway (`AI_CHALLENGE_TIMEOUT_MS`): `30_000` (`30s`).
       - FastAPI AI Service (`AI_CHALLENGE_LLM_TIMEOUT_SECONDS`): `22.0` (`22s`).
- **Rationale**: Giải quyết triệt để nghịch lý cũ (`3 × 45s = 135s` ở AI > `60s` ở BE > `30s` ở FE). Mọi tầng bên trong luôn kết thúc và trả mã lỗi có cấu trúc trước khi tầng bên ngoài hết hạn chờ.

---

## R5. Chia Đoạn Theo Đơn vị Token Phù hợp Model `600 / 100` (`T2` / `DEC-03` / `AI-A03`)

- **Decision**:
  - Thêm `tiktoken>=0.8.0` vào `ai-service/requirements.txt`.
  - Xây dựng bộ đếm token theo ngữ cảnh model (`ai-service/app/ingestion/token_counter.py`):
    - Khi nhà cung cấp nhúng là `openai` (`text-embedding-3-small`): dùng trực tiếp `tiktoken.get_encoding("cl100k_base")` (`len(enc.encode(text))`).
    - Khi nhà cung cấp nhúng là `gemini` (`gemini-embedding-001`): dùng hàm đếm token chuẩn hóa cục bộ cho họ SentencePiece/Gemini (kết hợp tách subword `cl100k_base` với hiệu chỉnh ký tự có dấu Tiếng Việt/CJK bảo thủ để không bao giờ đánh giá thấp số token của văn bản Tiếng Việt học thuật mà vẫn chạy `100%` offline trong `< 1 ms`, không phát sinh hàng trăm lệnh gọi mạng `models.count_tokens` khi băm tệp PDF `50 MB`).
  - Cập nhật `DocumentChunker` dùng `RecursiveCharacterTextSplitter(chunk_size=chunk_size, chunk_overlap=chunk_overlap, length_function=token_counter.count_tokens, separators=["\n\n", "\n", ". ", "; ", ", ", " ", ""])` với mặc định thống nhất **`RAG_CHUNK_SIZE=600`** và **`RAG_CHUNK_OVERLAP=100`** trên `config.py`, `docker-compose.yml` và `.env.example`.
  - Mỗi `TextChunk` mang theo `token_count: int` thực tế được tính bởi `token_counter.count_tokens(chunk_text)` và ghi thẳng vào cột `document_chunks.token_count`.
- **Rationale**: Đáp ứng chính xác yêu cầu của PO (*"mục tiêu 600 token chunking với 100 overlap, sử dụng bộ đếm token phù hợp với model"*), hoàn toàn tất định, nhanh và không phụ thuộc mạng khi băm tài liệu lớn.

---

## R6. Cô lập Không gian Vector `embedding_model`, Dự phòng OpenAI `768d` & Làm sạch `ai-service` (`T3`, `T10`, `AI-A01`, `AI-A06`, `AI-A07`)

- **Decision**:
  1. **`OpenAIProvider` (`ai-service/app/providers/openai_provider.py`)**:
     - Đổi `EMBEDDING_DIMENSION = 768` (thay vì `1536`); truyền `dimensions=768` vào cả `embeddings.create` đơn lẻ lẫn theo lô cho `text-embedding-3-small`.
     - Trong `generate_text`: trích riêng `json_mode = bool(kwargs.pop("json_mode", False))` (cùng các tham số nội bộ như `timeout_seconds = kwargs.pop("timeout_seconds", None)`), nếu `json_mode=True` thì đặt `request_kwargs["response_format"] = {"type": "json_object"}` và truyền `timeout=timeout_seconds` cho client OpenAI.
  2. **Phân tách `retrieval_document` vs `retrieval_query` (`AI-A06`, `T10`)**:
     - Bổ sung phương thức `async def generate_query_embedding(self, text: str) -> EmbeddingResponse` trên `BaseLLMProvider` (mặc định gọi `generate_embedding(text)` cho OpenAI; riêng `GeminiProvider` triển khai `task_type="retrieval_query"` cho `generate_query_embedding` và giữ `task_type="retrieval_document"` cho `generate_embedding` / `generate_embeddings_batch`).
     - Tách cấu hình `ai_case_gen_model` và `ai_challenge_model` trong `Settings` (mặc định `gemini-3.5-flash` khi provider là `gemini`, tự chuyển sang `gpt-4o-mini` khi provider là `openai`), đồng thời tách tùy chọn `embedding_provider` (mặc định theo `llm_provider` hoặc ghim riêng `EMBEDDING_PROVIDER=gemini` để khi fallback tạm sang OpenAI LLM vẫn dùng kho vector Gemini hiện có!).
  3. **Cô lập không gian vector bằng cột `embedding_model` (`ADR-003 §2.2`)**:
     - Migration `V10` thêm `embedding_model VARCHAR(100) NOT NULL DEFAULT 'gemini-embedding-001'` vào `document_chunks` và tạo chỉ mục `idx_document_chunks_course_model ON document_chunks (course_id, embedding_model)`.
     - `VectorStore.store_chunks` lưu rõ `embedding_model` thực tế trả về từ `EmbeddingResponse.model`.
     - `VectorRetriever.retrieve` và `retrieve_for_materials` luôn thêm điều kiện `AND dc.embedding_model = $active_embedding_model`. Nếu tài liệu được chọn có đoạn trích trong DB nhưng `0` đoạn trích khớp `active_embedding_model`, ném lỗi `InsufficientGroundingError` kèm mã nguyên nhân rõ ràng (`EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED`) để không bao giờ tính cosine sai giữa vector Gemini và vector OpenAI.
  4. **Hiệu năng Bất đồng bộ & Hồ kết nối `asyncpg.Pool` (`AI-A06`)**:
     - Tạo module `ai-service/app/core/db.py` quản lý `asyncpg.Pool` khởi tạo/đóng trong `lifespan` của FastAPI (`main.py`), có đăng ký codec `pgvector` trên `init` của mỗi kết nối; cập nhật `IngestionService`, `VectorStore` và `VectorRetriever` mượn kết nối từ pool thay vì mở/đóng `asyncpg.connect()` thô ở mỗi yêu cầu.
     - Trong `IngestionService.process_material`, bọc lời gọi đồng bộ `self._parser.extract_text(...)` và `self._chunker.chunk_pages(...)` bằng `await asyncio.to_thread(...)` để không khóa event loop FastAPI khi giải nén PDF/DOCX lớn.
  5. **Làm sạch Thuật ngữ & Phụ thuộc (`AI-A07`)**:
     - Xóa `DebateAssistantException` khỏi `ai-service/app/core/exceptions.py` (giữ `ChallengeSupportException` chuẩn `FND §1.2`).
     - Xóa thư mục rỗng `ai-service/app/evaluation/`.
     - Gỡ các gói không dùng khỏi `ai-service/requirements.txt`: `langchain`, `langchain-openai`, `langchain-google-genai`, `langchain-community`, `psycopg2-binary`, `python-jose` (giữ `langchain-text-splitters` đang được `chunker.py` sử dụng thực tế và thêm `tiktoken`).
- **Rationale**: Khắc phục trọn gói `AI-A01`, `AI-A03`, `AI-A06`, `AI-A07` trong một chu kỳ kiểm thử đồng bộ duy nhất, không để lại nợ kỹ thuật ở tầng `ai-service`.
