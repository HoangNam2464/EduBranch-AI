# Phase 1 Data Model (`V13`) & API Contracts: `SLICE-06 / Spec 024` (`Pedagogical Flows & AI Qualitative Feedback Assist`)

**Date**: `2026-12-06` | **Migration**: `backend/migrations/V13__pivotal_nodes_and_attempt_limits.sql` | **Spec**: [spec.md](spec.md)

---

## 1. Migration `V13` DDL

```sql
-- V13: Pivotal Decision Nodes & Configurable Retry Ceiling (Spec 024)

ALTER TABLE case_nodes
    ADD COLUMN IF NOT EXISTS is_pivotal BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE cases
    ADD COLUMN IF NOT EXISTS max_attempts INTEGER NULL
        CHECK (max_attempts IS NULL OR max_attempts >= 1);
```

---

## 2. Public & Internal API Contracts (`C1–C5, C8, E2, BE-A09, UI-DC-01`)

1. **`POST /api/v1/lecturer-feedback/suggest`** (`@Roles('LECTURER')`, chủ sở hữu khóa học; Gateway timeout `30s`, Frontend `40s`) → gọi nội bộ **`POST /internal/v1/feedback-assist/suggest`** (`ai-service`, timeout `22s`):
   - Đầu vào: `branchingAttemptId` hoặc `reviewSubmissionId` (cùng hướng dẫn tùy chọn của Giảng viên).
   - Rào chắn bắt buộc (`Zero AI Grading`, `FND §6.1`): Bọc bài làm của sinh viên trong thẻ không tin cậy `<student_work>...</student_work>`, từ chối bằng Pydantic v2 nếu nháp sinh ra chứa điểm số (`8/10`, `85%`, `Đạt/Trượt`, `A/B/C/D/F`), và **không ghi vào `lecturer_feedback`** (chỉ trả `{ suggestedText }` để Giảng viên xem, chỉnh sửa rồi tự bấm gửi).
2. **`GET /api/v1/branching-attempts/:id` & `GET /api/v1/cases/:caseId/attempts`** (`C5` / `BE-A02`):
   - Bổ sung `lecturerFeedback: { id, feedbackText, lecturerName, updatedAt } | null` cho các lượt đã hoàn thành, và `isPivotal: boolean` trên từng nút hành trình.
3. **`PUT /api/v1/reasoning/:id` & `PUT /api/v1/branching-attempts/:id/reasoning` & `POST /api/v1/branching-attempts/:id/reflection`** (`C3`, `D6`, `BE-A09`):
   - Lập luận hợp lệ khi `reasoningText.trim().length >= 1` (`D6`).
   - Từ chối cập nhật `reasoning` với `409 Conflict` khi `reflection_status = 'SUBMITTED'` (`BE-A09`).
   - `submitReflection` trả `400 Bad Request` (`PIVOTAL_REASONING_REQUIRED`) nếu còn nút `is_pivotal = TRUE` trên đường đã đi chưa có lập luận khác rỗng.
4. **`POST /api/v1/cases/:caseId/attempts`** (`C4`):
   - Nếu `cases.max_attempts IS NOT NULL` và số lượt đã tạo của sinh viên `>= max_attempts`, trả `409 Conflict` (`MAX_ATTEMPTS_REACHED`); giữ nguyên toàn bộ lượt cũ.
5. **`GET /api/v1/cases/:id` & `GET /api/v1/review-study/submissions/:id/feedback`** (`UI-DC-01` & `06.3`):
   - Trả kèm `courseName`, `courseCode` trên Case `PUBLISHED` (triệt tiêu request phụ `403` của direct-link) và `lecturerName` trên phản hồi `Review Study`.
