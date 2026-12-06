# Phase 1 Data Model: Migration `V9__legacy_cleanup_and_constraints.sql` (Spec 019)

**Date**: `2026-12-06` | **Authoritative Migration Path**: `backend/migrations/V9__legacy_cleanup_and_constraints.sql`

---

## 1. Bất biến & Quy tắc Thực thi Migration (`03-engineering §3` & `OPT-D T6`)

1. **Không chỉnh sửa hồi tố `V1`–`V8`**: Mọi tệp SQL đã áp dụng giữ nguyên từng byte để bảo toàn SHA-256 checksum trong `schema_migrations`.
2. **Giao dịch nguyên tử (Transactional DDL)**: Không sử dụng `CREATE INDEX CONCURRENTLY` hoặc `VACUUM`; toàn bộ `V9` chạy bên trong giao dịch của `MigrationRunner` dưới khóa tư vấn PostgreSQL `(0x45445542, 0x52414e43)`.
3. **Kiểm chứng dữ liệu trước khi xóa (Fail-Closed Pre-Check)**: Trước khi xóa bất kỳ bảng di sản nào hoặc thêm chỉ mục duy nhất, khối `DO $$ ... $$` truy vấn kiểm tra dữ liệu thực tế và dừng ngay bằng `RAISE EXCEPTION` nếu phát hiện dữ liệu khác không hoặc bản ghi trùng lặp.

---

## 2. Các Thực thể Chịu Tác động tại `V9`

### 2.1. Gỡ bỏ 4 Bảng Di sản Khung sườn V1 (Thuật ngữ Cấm `FND §1.2`)

Thứ tự kiểm tra `COUNT(*) = 0` và gỡ bỏ theo chiều ngược của khóa ngoại:

| Thứ tự xóa | Tên bảng di sản (`V1`) | Khóa ngoại phụ thuộc | Hành động tại `V9` |
|---|---|---|---|
| 1 | `debate_messages` | `session_id -> debate_sessions(id)` | Nếu tồn tại & `COUNT(*) > 0` → `RAISE EXCEPTION`; ngược lại `DROP TABLE debate_messages`. |
| 2 | `debate_sessions` | `argument_id -> student_arguments(id)` | Nếu tồn tại & `COUNT(*) > 0` → `RAISE EXCEPTION`; ngược lại `DROP TABLE debate_sessions`. |
| 3 | `student_arguments` | `session_id -> simulation_sessions(id)` | Nếu tồn tại & `COUNT(*) > 0` → `RAISE EXCEPTION`; ngược lại `DROP TABLE student_arguments`. |
| 4 | `simulation_sessions` | `student_id -> users(id)`, `case_id -> cases(id)` | Nếu tồn tại & `COUNT(*) > 0` → `RAISE EXCEPTION`; ngược lại `DROP TABLE simulation_sessions`. |

### 2.2. Nâng cấp Ràng buộc Duy nhất Vật lý trên `lecturer_feedback`

Bảng `lecturer_feedback` (tạo tại `V2`) giữ nguyên toàn bộ các cột hiện có:
- `id UUID PRIMARY KEY`
- `lecturer_id UUID NOT NULL REFERENCES users(id)`
- `branching_attempt_id UUID REFERENCES branching_attempts(id)` (nullable)
- `review_submission_id UUID REFERENCES review_study_submissions(id)` (nullable)
- `feedback_text TEXT NOT NULL`
- `created_at TIMESTAMPTZ NOT NULL`, `updated_at TIMESTAMPTZ NOT NULL`
- `CONSTRAINT chk_feedback_one_target` (`branching_attempt_id` XOR `review_submission_id`)

**Thay đổi chỉ mục tại `V9`**:
1. Kiểm tra không tồn tại `branching_attempt_id` nào có `COUNT(*) > 1` và không tồn tại `review_submission_id` nào có `COUNT(*) > 1` (nếu có → `RAISE EXCEPTION` kèm danh sách ID trùng).
2. `DROP INDEX IF EXISTS idx_feedback_attempt_id;`
3. `DROP INDEX IF EXISTS idx_feedback_submission_id;`
4. Tạo 2 chỉ mục duy nhất từng phần:
   - `CREATE UNIQUE INDEX uq_feedback_branching_attempt ON lecturer_feedback(branching_attempt_id) WHERE branching_attempt_id IS NOT NULL;`
   - `CREATE UNIQUE INDEX uq_feedback_review_submission ON lecturer_feedback(review_submission_id) WHERE review_submission_id IS NOT NULL;`

### 2.3. Loại bỏ Thư mục Bản sao Lỗi thời & Đồng bộ Tài liệu

- Xóa hoàn toàn thư mục không được thực thi `infrastructure/postgres/migrations/` (`V1..V4` dính BOM).
- Cập nhật `docs/database/DATA-MODEL.md` §3.7 & §4 ghi nhận `V6`–`V9`, 2 ràng buộc duy nhất `uq_feedback_*` và việc đã gỡ bỏ hoàn toàn 4 bảng di sản V1.
