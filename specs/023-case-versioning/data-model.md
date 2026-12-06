# Phase 1 Data Model (`V13`) & API Contracts: `SLICE-05 / Spec 023` (`Case Versioning`)

**Date**: `2026-12-06` | **Migration**: `backend/migrations/V13__case_versioning_lineage.sql` | **Spec**: [spec.md](spec.md)

---

## 1. Migration `V13` DDL (`ADR-003 §2.6`)

```sql
-- V13: Case Versioning Lineage Metadata (Spec 023 — preserves strict 4-state lifecycle)

ALTER TABLE cases
    ADD COLUMN IF NOT EXISTS case_group_id UUID,
    ADD COLUMN IF NOT EXISTS parent_case_id UUID REFERENCES cases(id) ON DELETE SET NULL;

UPDATE cases
   SET case_group_id = id
 WHERE case_group_id IS NULL;

ALTER TABLE cases
    ALTER COLUMN case_group_id SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_cases_group_version
    ON cases (case_group_id, version);

CREATE INDEX IF NOT EXISTS idx_cases_course_group_status
    ON cases (course_id, case_group_id, status, version DESC);
```

- **Bất biến vòng đời (`FND §4`, `OPT-D D3`)**: Giữ nguyên tuyệt đối `CHECK (status IN ('DRAFT', 'REVIEWED', 'APPROVED', 'PUBLISHED'))` — không thêm trạng thái thứ 5.

---

## 2. REST API Contracts (`D1–D4`, `C6`)

1. **`POST /api/v1/cases/:id/versions`** (`@Roles('LECTURER')`, chủ sở hữu khóa học):
   - Nhân bản nguyên tử Case `:id` sang dòng `cases` mới có cùng `case_group_id`, `parent_case_id = :id`, `version = MAX(version) + 1`, `status = 'DRAFT'`.
   - Nếu `BRANCHING_STUDY`: nhân bản toàn bộ `case_nodes` và `case_options` với UUID mới, ánh xạ chính xác `root_node_id` và `next_node_id` trong phạm vi phiên bản mới (cây DAG hợp lệ `100%`).
   - Trả `409 Conflict` nếu trong cùng `case_group_id` đang tồn tại một phiên bản chưa `PUBLISHED` (tránh phân nhánh phiên bản chồng chéo).
2. **`GET /api/v1/cases/:id/versions`** (`@Roles('LECTURER', 'ADMIN')`):
   - Trả danh sách lịch sử các phiên bản thuộc `case_group_id` sắp theo `version DESC` kèm số lượng lượt làm / bài nộp trên từng phiên bản.
3. **Phân luồng Sinh viên & Quy tắc `C6`**:
   - `GET /api/v1/courses/:courseId/cases` cho `STUDENT`: mỗi `case_group_id` trả về đúng **1** phiên bản `PUBLISHED` — ưu tiên phiên bản sinh viên đã có `branching_attempts` / `review_study_submissions`, nếu chưa có thì trả phiên bản `PUBLISHED` có `version` cao nhất.
   - `POST /api/v1/cases/:caseId/review-study/submit`: kiểm tra trên toàn `case_group_id`; nếu sinh viên đã nộp ở bất kỳ phiên bản nào cùng `case_group_id` thì trả `409 Conflict` (`ALREADY_SUBMITTED_IN_CASE_GROUP`).
