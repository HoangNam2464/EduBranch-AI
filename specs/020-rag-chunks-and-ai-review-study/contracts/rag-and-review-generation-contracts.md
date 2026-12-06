# Phase 1 API, Internal AI & L10N Contracts: `SLICE-02 / Spec 020`

**Date**: `2026-12-06` | **Spec**: [spec.md](../spec.md)

---

## 1. Public REST API Contract — Đọc Đoạn trích Tài liệu (`#2`, `B4` / `BE-PROP-1`)

### `GET /api/v1/materials/:id/chunks`

- **Authentication & RBAC**: `Bearer JWT` + `@Roles('LECTURER')` + kiểm tra chủ sở hữu khóa học (`courses.lecturer_id === currentUser.id`).
- **Path Params**:
  - `id`: `UUID` (bắt buộc qua `ParseUUIDPipe`; trả `400 Bad Request` nếu sai định dạng UUID).
- **Responses**:
  - **`200 OK`**:
    ```json
    {
      "status": "SUCCESS",
      "data": {
        "materialId": "9a7d5d2f-4c91-4d8e-8d14-2b7f5a601111",
        "courseId": "4f3b2190-81c2-42a1-9c0b-771234567890",
        "processingStatus": "COMPLETED",
        "chunkCount": 14,
        "pageCount": 8,
        "totalTokens": 6840,
        "embeddingModel": "gemini-embedding-001",
        "chunks": [
          {
            "id": "e13f88a0-1b2c-4d5e-9f01-112233445566",
            "chunkIndex": 0,
            "pageNumber": 1,
            "tokenCount": 542,
            "embeddingModel": "gemini-embedding-001",
            "chunkText": "Chương 1: Quản trị rủi ro chuỗi cung ứng trong doanh nghiệp sản xuất...",
            "createdAt": "2026-12-06T08:00:00.000Z"
          }
        ]
      }
    }
    ```
    *(Với tài liệu DOCX không có số trang vật lý: `pageCount: null`, `chunks[i].pageNumber: null`. Với tài liệu `PENDING` / `PROCESSING` / `FAILED` chưa có đoạn trích: `chunkCount: 0`, `pageCount: null`, `totalTokens: 0`, `embeddingModel: null`, `chunks: []`.)*
  - **`400 Bad Request`**: `:id` không phải UUID hợp lệ.
  - **`401 Unauthorized`**: Thiếu hoặc hết hạn JWT.
  - **`403 Forbidden`**: Người gọi là `STUDENT`, `ADMIN`, hoặc `LECTURER` không sở hữu khóa học chứa tài liệu đó (`BE-PROP-1`).
  - **`404 Not Found`**: Không tồn tại bản ghi `teaching_materials` với `:id`.

---

## 2. Public REST API Contract — Sinh Tình huống bằng AI (`#1`, `C7`, `T1`, `T4`, `T5`)

### `POST /api/v1/cases/generate`

- **Authentication & RBAC**: `Bearer JWT` + `@Roles('LECTURER')` + sở hữu khóa học `courseId`.
- **Request Body (`GenerateCaseDto` — Tương thích ngược 100%)**:
  ```json
  {
    "courseId": "4f3b2190-81c2-42a1-9c0b-771234567890",
    "learningMode": "REVIEW_STUDY",
    "materialIds": [
      "9a7d5d2f-4c91-4d8e-8d14-2b7f5a601111"
    ],
    "topicHint": "Phân tích xung đột lợi ích giữa tối ưu tồn kho JIT và dự phòng đứt gãy nguồn cung bán dẫn",
    "numNodes": 6,
    "idempotencyKey": "studio-gen-7e8a9b10-2233-4455-8899-aabbccddeeff"
  }
  ```
  - `learningMode` *(optional)*: `'BRANCHING_STUDY' | 'REVIEW_STUDY'` — mặc định `'BRANCHING_STUDY'`.
  - `materialIds` *(required)*: mảng `>= 1` UUID tài liệu thuộc `courseId` ở trạng thái `COMPLETED` và có `chunk_count > 0` (`DEC-01 → A`, `T5`).
  - `topicHint` *(optional)*: chuỗi `<= 500` ký tự.
  - `numNodes` *(optional)*: số nguyên `4..12` (chỉ áp dụng khi `learningMode = 'BRANCHING_STUDY'`; bỏ qua khi `learningMode = 'REVIEW_STUDY'`).
  - `idempotencyKey` *(optional, khuyến nghị gửi qua body hoặc header `Idempotency-Key`, độ dài `8..128` ký tự)*: khóa khử trùng bền vững trong `case_generation_requests`.
- **Responses**:
  - **`201 Created`** *(hoặc `200 OK` / `201 Created` đồng nhất cấu trúc `CaseDetailRow` khi phát lại idempotent từ `case_generation_requests` đã `COMPLETED`)*:
    - Nếu `learningMode = 'REVIEW_STUDY'`: trả về bản ghi `CaseDetailRow` ở `status: "DRAFT"`, `learning_mode: "REVIEW_STUDY"`, `title`, `description`, `context_text`, `problem_text`, `root_node_id: null`, `nodes: []`.
    - Nếu `learningMode = 'BRANCHING_STUDY'`: trả về `CaseDetailRow` ở `status: "DRAFT"` kèm cây `nodes` chuẩn `Terminal A`.
  - **`400 Bad Request`**: Sai định dạng DTO, `materialIds` rỗng hoặc chứa tài liệu không thuộc `courseId`.
  - **`403 Forbidden`**: Không phải Giảng viên sở hữu `courseId`.
  - **`409 Conflict`**:
    1. Tài liệu được chọn chưa `COMPLETED` hoặc `chunk_count = 0`;
    2. `idempotencyKey` đang ở trạng thái `IN_PROGRESS` (chưa quá hạn treo);
    3. `idempotencyKey` đã được dùng với bộ tham số khác (`IDEMPOTENCY_PARAMETER_MISMATCH`).
  - **`422 Unprocessable Entity`**: Truy xuất RAG không tìm thấy đoạn trích đủ ngưỡng tương đồng hoặc tài liệu chưa được lập chỉ mục theo `embedding_model` hiện hành (`INSUFFICIENT_GROUNDING` / `EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED`) hoặc đầu ra LLM không vượt qua kiểm tra cấu trúc sau khi retry.
  - **`502 Bad Gateway` / `503 Service Unavailable`**: Nhà cung cấp LLM lỗi/thiếu khóa cấu hình.
  - **`504 Gateway Timeout`**: Quá thời gian chờ sinh tình huống (`AI > 45s` hoặc `Gateway > 65s`).

---

## 3. Internal FastAPI Contract (`ai-service` — `/internal/v1/*`)

> **Cô lập nghiêm ngặt (`FND §3`)**: Chỉ gọi nội bộ từ `AiClientService` với header `X-Internal-API-Key`; tuyệt đối không mở ra trình duyệt công cộng.

### `POST /internal/v1/generation/generate-case`

- **Request Schema (`GenerateCaseInternalRequest`)**:
  ```json
  {
    "course_id": "4f3b2190-81c2-42a1-9c0b-771234567890",
    "material_ids": ["9a7d5d2f-4c91-4d8e-8d14-2b7f5a601111"],
    "learning_mode": "REVIEW_STUDY",
    "topic": "Phân tích xung đột lợi ích giữa tối ưu tồn kho JIT và dự phòng đứt gãy nguồn cung bán dẫn",
    "num_nodes": 6
  }
  ```
- **Response Schema (`GenerateCaseInternalResponse`)**:
  - Chung cho cả hai chế độ: `learning_mode`, `title`, `description`, `source_chunk_ids`, `provider`, `model`, `elapsed_ms`.
  - Khi `learning_mode == "BRANCHING_STUDY"`: điền `nodes` (cây DAG chuẩn `Terminal A`), `context_text = null`, `problem_text = null`.
  - Khi `learning_mode == "REVIEW_STUDY"`: điền `context_text`, `problem_text` (đã qua kiểm duyệt không chứa lời giải mẫu hay điểm số), `nodes = []`.

---

## 4. Biến Môi trường & Bậc thang Timeout Chuẩn (`T2, T3, T4, T10`)

| Biến môi trường | Dịch vụ | Giá trị Mặc định Mới (`Spec 020`) | Ý nghĩa |
|---|---|---|---|
| `RAG_CHUNK_SIZE` | `ai-service` | `600` (tokens) | Mục tiêu độ dài đoạn trích theo đơn vị token (`T2`). |
| `RAG_CHUNK_OVERLAP` | `ai-service` | `100` (tokens) | Độ gối đầu giữa 2 đoạn trích liền kề theo đơn vị token (`T2`). |
| `EMBEDDING_PROVIDER` | `ai-service` | `""` *(kế thừa `LLM_PROVIDER`, cho phép ghim riêng `gemini` hoặc `openai`)* | Cho phép fallback riêng tầng sinh văn bản sang OpenAI mà vẫn giữ kho vector Gemini hiện có (`T3`). |
| `AI_CASE_GEN_MODEL` | `ai-service` | `gemini-3.5-flash` *(hoặc `gpt-4o-mini` khi provider là `openai`)* | Chọn model chuyên biệt cho sinh Case (`T10`). |
| `AI_CHALLENGE_MODEL` | `ai-service` | `gemini-3.5-flash` *(hoặc `gpt-4o-mini` khi provider là `openai`)* | Chọn model chuyên biệt cho phản biện Socratic (`T10`). |
| `AI_CASE_GEN_TOTAL_TIMEOUT_SECONDS` | `ai-service` | `45.0` | Trần tổng thời gian xử lý sinh tình huống (kể cả truy xuất RAG & retry) ở tầng AI (`T4`). |
| `AI_CASE_GEN_ATTEMPT_TIMEOUT_SECONDS` | `ai-service` | `38.0` | Trần thời gian cho mỗi một lượt gọi LLM sinh tình huống (`38.0s <= remaining_budget`, đủ chứa các lượt gọi `gemini-3.5-flash` `11s–35s` mà vẫn khóa tổng ngân sách `<= 45.0s` — `T4` / `F-QG2-04`). |
| `AI_INGESTION_INTERNAL_TIMEOUT_SECONDS` | `ai-service` | `50.0` | Trần thời gian nội bộ pipeline nạp tài liệu (`< 60s` của Gateway). |
| `AI_CHALLENGE_LLM_TIMEOUT_SECONDS` | `ai-service` | `22.0` | Trần thời gian gọi LLM phản biện Socratic (`< 30s` của Gateway). |
| `AI_SERVICE_TIMEOUT_MS` | `backend` | `65000` (`65s`) | Timeout của `AiClientService.generateCase` (`< 90s` của Frontend). |
| `AI_CHALLENGE_TIMEOUT_MS` | `backend` | `30000` (`30s`) | Timeout của `AiClientService.generateChallenge` (`< 40s` của Frontend). |

---

## 5. Hợp đồng Khóa Đa Ngôn Ngữ (`VI/EN` — `AGENTS.md Rule 12`)

Các khóa mới cho màn `02.7` (danh sách đoạn trích thật, huy hiệu trang/token, tìm kiếm đoạn trích, trạng thái rỗng theo `processingStatus`) và `AiStudioPage` (nếu bổ sung thông báo trùng yêu cầu `409`) được thêm đồng bộ vào `frontend/src/locales/vi.json`, `frontend/src/locales/en.json` và đăng ký với trạng thái **`PROPOSED`** trong `docs/l10n/shared-copy-review.md`:
- Trong `G8 / QG1`: kiểm tra bằng `node scripts/l10n-approval-check.mjs --strict` (`exit 0`).
- Tại `QG4` trước khi gộp PR: trình PO duyệt bảng khóa tiếng Anh mới sang `APPROVED` để chạy `node scripts/l10n-approval-check.mjs --release` (`exit 0`, tuyệt đối không tự đánh dấu `APPROVED` thay PO theo `AGENTS.md Rule 6 & 12`).
