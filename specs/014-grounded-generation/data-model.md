# Data Model & Persistence Invariants: RCV-01 (`014-grounded-generation`)

`[DỮ-KIỆN]` Nguồn: `docs/database/DATA-MODEL.md`, backend migrations `V1–V8` trên `origin/develop` `6b007685`. **Không thêm bảng, cột hay migration SQL mới.**

## 1. Các thực thể và bất biến dữ liệu liên quan

| Thực thể (`PostgreSQL 16 + pgvector`) | Trường & Quan hệ sử dụng | Bất biến trong RCV-01 (`DEC-01 → A` + `Terminal A`) |
|---|---|---|
| `users` | `id`, `role`, `is_active` | Chỉ `role = 'LECTURER'` tồn tại trong DB mới được gọi `generateCase` (`403` nếu không thỏa). |
| `courses` | `id`, `lecturer_id`, `is_active` | Khóa học phải thuộc `lecturer_id` (`404` nếu không tồn tại hoặc của giảng viên khác) và `is_active = TRUE` (`409` nếu đã lưu trữ trước hoặc trong khi chờ AI qua khóa `SELECT ... FOR SHARE`). |
| `teaching_materials` | `id`, `course_id`, `processing_status`, `chunk_count` | Mọi `materialId` trong danh sách (sau loại trùng) phải thuộc `course_id` (`400` nếu thiếu/khác khóa), có `processing_status = 'COMPLETED'` (`409` nếu `PENDING`/`PROCESSING`/`FAILED`), và `chunk_count > 0` (`422` nếu `<= 0`). |
| `document_chunks` | `id`, `course_id`, `material_id`, `chunk_index`, `chunk_text`, `page_number`, `embedding vector(768)` | Phải có `>= 1` dòng thực tế ứng với từng `materialId` có `btrim(chunk_text) <> ''` (`422` tại BE nếu `0` dòng). Khi truy xuất ở AI Service, câu lệnh SQL lọc đồng thời `course_id = $2`, `material_id = ANY($3::uuid[])`, và `EXISTS (SELECT 1 FROM teaching_materials tm WHERE tm.id = document_chunks.material_id AND tm.course_id = $2 AND tm.processing_status = 'COMPLETED')`. |
| `cases` | `id`, `course_id`, `created_by`, `title`, `description`, `status`, `learning_mode`, `root_node_id` | Chỉ chèn sau khi cả `findGeneratedTreeViolation(aiResponse)` (Terminal A) **và** `Array.isArray(aiResponse.source_chunks) && aiResponse.source_chunks.length > 0` đều đạt; luôn khởi tạo `status = 'DRAFT'`, `learning_mode = 'BRANCHING_STUDY'`. |
| `case_nodes` & `case_options` | `case_id`, `situation`, `is_terminal`, `node_index`; `node_id`, `option_text`, `consequence`, `next_node_id` | Chèn toàn bộ `case_nodes` trước `case_options` rồi cập nhật `cases.root_node_id` trong cùng một transaction `BEGIN ... COMMIT`. Terminal node có `is_terminal = TRUE` và `0` options; mọi option của decision node có `next_node_id` non-null thuộc cùng `case_id`. Bất kỳ lỗi nào thực thi `ROLLBACK` (`0` dòng mồ côi). |

## 2. Provenance (`source_chunks`) & Giới hạn Schema hiện hành

- **Dữ liệu trả về từ AI Service**: `CaseGenerationResponse.source_chunks` chứa danh sách UUID (`list[str]`) của các dòng `document_chunks` thực tế được đưa vào `<sources>...</sources>`.
- **Kiểm tra tại Backend Gateway**: `CaseService.generateCase` bắt buộc xác minh `source_chunks` là mảng không rỗng trước khi `INSERT INTO cases` (nếu rỗng trả `502 BadGatewayException`), đồng thời ghi `sourceChunksCount: aiResponse.source_chunks.length` và `materialsCount` vào sự kiện audit `CASE_GENERATED`.
- **Giới hạn không mở rộng schema (`Out of Scope`)**: Bảng `cases` (`V1–V8`) hiện chưa có cột lưu danh sách `source_chunk_ids` bền vững và API `GET /materials/:id/chunks` (`BE-PROP-1`) vẫn là đề xuất mở ở `RCV-05`; RCV-01 tuyệt đối không tự thêm migration `V9` hoặc bịa dữ liệu trích dẫn trên `CaseReviewPage` (`SourcesCard` giữ nguyên trạng thái `"—"` trung thực theo `Rule F2`).
