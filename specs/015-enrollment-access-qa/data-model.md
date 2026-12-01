# Data Model: RCV-03

[DỮ-KIỆN; DATA-MODEL, V5 enrollment migration, d0ab9ff] Schema không đổi.

| Entity | Quan hệ/fields | Quy tắc |
|---|---|---|
| CourseEnrollment | course_id FK, student_id FK; UNIQUE(course_id,student_id) | Student course-detail/list dựa enrollment; không implicit join qua published case |
| Course | id, lecturer_id, metadata | Student projection không lecturer_id/invite_code/invite_code_active; giữ shape hiện hành |
| Case | course_id, status | direct PUBLISHED link200 theo OPD-001→A; DRAFT403; course list khác direct case |
| User | id, role, status, profile | chỉ fixture target cho QA mutations; restore role/status/name sau test; product policy không đổi |
| Run fixture manifest (test artifact) | runId, explicit test target, exact IDs, original state | không bảng mới; không credentials; cleanup chỉ IDs tạo bởi run |

[ĐỀ-XUẤT] Không DDL/state transition nghiệp vụ mới. Runner kết quả gồm expected/actual status, assertion details, elapsed, sanitized evidence, totals+exit; thiếu DB/API là failure/BLOCKED, không pass. Evidence gốc giữ nguyên ngày29/11, recovery subdirectory riêng.
