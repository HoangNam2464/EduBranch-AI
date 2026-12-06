# Phase 1 Data Model & Migration V10: Đoạn trích Nguồn RAG (`02.7`), Khử trùng Sinh Case & Siêu dữ liệu Vector (SLICE-02 / Spec 020)

**Date**: `2026-12-06` | **Migration File**: `backend/migrations/V10__generation_idempotency_and_chunk_meta.sql`

> **Quy tắc bất biến (`03-engineering-and-task-standards.md §3`)**: Tuyệt đối không chỉnh sửa các tệp `V1..V9` đã tạo trước đó. Mọi thay đổi lược đồ CSDL của `BLOCK 02 / Spec 020` được gói gọn trong duy nhất tệp tuần tự `V10__generation_idempotency_and_chunk_meta.sql` chạy tự động qua `MigrationRunner` có khóa `pg_advisory_lock`.

---

## 1. Bảng Mới: `case_generation_requests` (`T1` / `DEC-02`, `ADR-003 §2.1`)

Lưu vết bền vững và điều phối chống tạo trùng cho mọi yêu cầu gọi `POST /api/v1/cases/generate` (cả `BRANCHING_STUDY` lẫn `REVIEW_STUDY`).

| Cột | Kiểu dữ liệu | Ràng buộc | Ý nghĩa nghiệp vụ |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Định danh bản ghi yêu cầu sinh tình huống. |
| `lecturer_id` | `UUID` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` | Giảng viên thực hiện yêu cầu (cô lập phạm vi khóa idempotency theo từng giảng viên). |
| `course_id` | `UUID` | `NOT NULL REFERENCES courses(id) ON DELETE CASCADE` | Khóa học đích của tình huống được sinh. |
| `idempotency_key` | `VARCHAR(128)` | `NOT NULL` | Khóa chống trùng do client gửi lên (hoặc Gateway sinh nếu vắng mặt). |
| `learning_mode` | `VARCHAR(50)` | `NOT NULL CHECK (learning_mode IN ('BRANCHING_STUDY', 'REVIEW_STUDY'))` | Chế độ học của tình huống yêu cầu sinh. |
| `request_fingerprint` | `VARCHAR(64)` | `NOT NULL` | Mã băm `SHA-256` của bộ tham số chuẩn hóa (`courseId`, `learningMode`, `sorted(materialIds)`, `topicHint`, `numNodes`). |
| `status` | `VARCHAR(30)` | `NOT NULL CHECK (status IN ('IN_PROGRESS', 'COMPLETED', 'FAILED'))` | Trạng thái vòng đời của yêu cầu sinh tình huống. |
| `case_id` | `UUID` | `NULL REFERENCES cases(id) ON DELETE SET NULL` | Tham chiếu tới bản nháp `DRAFT` đã tạo thành công (khi `status = 'COMPLETED'`). |
| `error_code` | `VARCHAR(64)` | `NULL` | Mã lỗi kỹ thuật/nghiệp vụ ngắn gọn nếu `status = 'FAILED'`. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Thời điểm tiếp nhận yêu cầu lần đầu. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Thời điểm cập nhật trạng thái gần nhất (dùng phát hiện tiến trình `IN_PROGRESS` mồ côi vượt ngưỡng `90s`). |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT (NOW() + INTERVAL '24 hours')` | Thời điểm hết hạn hiệu lực khử trùng (mặc định `24 giờ`). |

- **Ràng buộc duy nhất & Chỉ mục**:
  - `CONSTRAINT uq_case_gen_req_lecturer_key UNIQUE (lecturer_id, idempotency_key)`
  - `CREATE INDEX idx_case_gen_req_expires_at ON case_generation_requests (expires_at);`
  - `CREATE INDEX idx_case_gen_req_case_id ON case_generation_requests (case_id) WHERE case_id IS NOT NULL;`

---

## 2. Mở rộng Bảng Hiện có: `document_chunks` (`T2`, `T3`, `ADR-003 §2.2`)

Bổ sung siêu dữ liệu đếm token và định danh mô hình nhúng vector để phục vụ màn `02.7` và cô lập toán học không gian vector giữa Gemini và OpenAI:

| Cột bổ sung | Kiểu dữ liệu | Ràng buộc & Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|
| `token_count` | `INTEGER` | `NULL CHECK (token_count IS NULL OR token_count >= 0)` | Số lượng token thực tế của `chunk_text` (cho phép `NULL` hoặc ước lượng tự động cho các bản ghi lịch sử trước `V10`; luôn khác `NULL` với mọi đoạn trích nạp mới từ `V10`). |
| `embedding_model` | `VARCHAR(100)` | `NOT NULL DEFAULT 'gemini-embedding-001'` | Tên mô hình sinh vector `768` chiều của dòng đó (các đoạn trích lịch sử trước `V10` đều được tạo bởi `gemini-embedding-001` nên giá trị mặc định phản ánh chính xác 100% thực tế). |

- **Chỉ mục mới phục vụ lọc truy xuất RAG theo khóa học + mô hình**:
  - `CREATE INDEX IF NOT EXISTS idx_document_chunks_course_model ON document_chunks (course_id, embedding_model);`
- **Cập nhật ước lượng `token_count` an toàn cho dữ liệu sẵn có trước `V10`**:
  - Trong `V10`, các dòng cũ đang có `token_count IS NULL` được điền giá trị ước lượng không âm `GREATEST(1, CEIL(CHAR_LENGTH(chunk_text) / 4.0)::INTEGER)` để màn `02.7` hiển thị đồng nhất ngay cả với tài liệu đã tải lên trước `Spec 020` mà không làm thay đổi nội dung hay vector đã lưu.

---

## 3. DDL Chuẩn Của `V10__generation_idempotency_and_chunk_meta.sql`

```sql
-- V10: Persistent Case Generation Idempotency & Document Chunk Token/Model Metadata (Spec 020)

CREATE TABLE IF NOT EXISTS case_generation_requests (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lecturer_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id           UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    idempotency_key     VARCHAR(128) NOT NULL,
    learning_mode       VARCHAR(50) NOT NULL
                        CHECK (learning_mode IN ('BRANCHING_STUDY', 'REVIEW_STUDY')),
    request_fingerprint VARCHAR(64) NOT NULL,
    status              VARCHAR(30) NOT NULL
                        CHECK (status IN ('IN_PROGRESS', 'COMPLETED', 'FAILED')),
    case_id             UUID REFERENCES cases(id) ON DELETE SET NULL,
    error_code          VARCHAR(64),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at          TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
    CONSTRAINT uq_case_gen_req_lecturer_key UNIQUE (lecturer_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_case_gen_req_expires_at
    ON case_generation_requests (expires_at);

CREATE INDEX IF NOT EXISTS idx_case_gen_req_case_id
    ON case_generation_requests (case_id)
    WHERE case_id IS NOT NULL;

ALTER TABLE document_chunks
    ADD COLUMN IF NOT EXISTS token_count INTEGER
        CHECK (token_count IS NULL OR token_count >= 0),
    ADD COLUMN IF NOT EXISTS embedding_model VARCHAR(100) NOT NULL
        DEFAULT 'gemini-embedding-001';

UPDATE document_chunks
   SET token_count = GREATEST(1, CEIL(CHAR_LENGTH(chunk_text) / 4.0)::INTEGER)
 WHERE token_count IS NULL;

CREATE INDEX IF NOT EXISTS idx_document_chunks_course_model
    ON document_chunks (course_id, embedding_model);
```

---

## 4. Tác động Tới Sơ đồ Quan hệ Thực thể (`docs/database/DATA-MODEL.md`)

- Tổng số bảng nghiệp vụ đang hoạt động tăng từ `17` (sau `V9`) lên **`18` bảng nghiệp vụ** (`+1` bảng `case_generation_requests`), cộng `1` bảng `schema_migrations` (`19` bảng vật lý, `0` bảng di sản V1).
- Bảng `cases` giữ nguyên 100% cấu trúc hiện có (`learning_mode = 'REVIEW_STUDY'`, `status = 'DRAFT'`, `context_text`, `problem_text` đã sẵn sàng từ `V1/V2`).
