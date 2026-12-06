# Implementation Plan: Mã Môn học Bắt buộc, Lưu trữ & Khôi phục Khóa học & Tải Lên lại Tài liệu (`SLICE-04 / Spec 022`)

**Branch**: `feature/course-archive-restore-materials` | **Date**: `2026-12-06` | **Spec**: [spec.md](spec.md)

## Summary

Hoàn thiện trọn vẹn quản trị vòng đời khóa học và tài liệu giảng dạy của `BLOCK 03` (`OPT-D B1, B2, B3, B5, B6` và đóng finding giao diện `UI-MAT-01`) không cần thêm thư viện ngoài, kèm Migration nhẹ `V12__course_audit_event_types.sql` mở rộng `audit_events_event_type_check` cho `COURSE_ARCHIVED` và `COURSE_RESTORED` (`Contract §1.3`).

## Constitution Check

- **Ranh giới dịch vụ (`FND §3`)**: `PASS` (`backend/src/modules/{course,admin}` & `frontend/src/pages/{courses,materials,admin}`).
- **Quyết định mở (`AGENTS Rules 5–6`)**: `PASS` (`B1` dữ liệu cũ và `B2, B3, B5, B6` đã chốt `100%`).
- **Đồng bộ quy chuẩn**: Cập nhật `.agents/rules/feature-course.md` phản ánh quyết định mới `OPT-D B5, B6` (hỗ trợ khôi phục khóa học đã lưu trữ, mở rộng `OPD-014`).

## Source Code File Allowlist (`G7` Approved + Pre-Flight Test/Audit Sync)

```text
.agents/rules/feature-course.md                                          [MODIFY — sync OPT-D B1, B5, B6]
docs/database/DATA-MODEL.md                                              [MODIFY — sync V12 audit_events event types]
backend/migrations/V12__course_audit_event_types.sql                     [NEW — widen audit_events_event_type_check for COURSE_ARCHIVED/RESTORED]
backend/src/common/audit/audit.types.ts                                  [MODIFY — COURSE_ARCHIVED & COURSE_RESTORED]
backend/src/modules/admin/admin-format.ts                                [MODIFY — VI/EN log search labels for course archive/restore]
backend/src/modules/course/dto/create-course.dto.ts                      [MODIFY — mandatory trimmed courseCode]
backend/src/modules/course/dto/update-course.dto.ts                      [MODIFY — mandatory trimmed courseCode on edit]
backend/src/modules/course/dto/course.dto.spec.ts                        [NEW — DTO validation unit tests]
backend/src/modules/course/course.controller.ts                          [MODIFY — PATCH :courseId/restore]
backend/src/modules/course/course.controller.spec.ts                     [MODIFY — align courseCode & restore controller unit test]
backend/src/modules/course/course.service.ts                             [MODIFY — restoreCourse + 409 guard on archived updateCourse]
backend/src/modules/course/course.service.spec.ts                        [MODIFY — restore, 409 archived edit, legacy null code tests]
backend/src/modules/admin/admin.controller.ts                            [MODIFY — PATCH courses/:id/archive & restore]
backend/src/modules/admin/admin.service.ts                               [MODIFY — archiveCourse & restoreCourse with audit_events]
backend/src/modules/admin/admin.service.spec.ts                          [MODIFY]
backend/test/auth-matrix.spec.ts                                         [MODIFY — align POST /courses payload with courseCode]
backend/test/security-regression.spec.ts                                 [MODIFY — align PUT /courses/:id payloads with courseCode]
backend/test/material-storage-security.spec.ts                           [MODIFY — align QA_LIVE POST /courses payload with courseCode]
backend/test/auth-oauth-recovery.integration.e2e-spec.ts                 [MODIFY — align POST /courses payload with courseCode]
backend/test/migration.integration.e2e-spec.ts                           [MODIFY — V12 verification]
backend/test/course-enrollment-access-http.integration.e2e-spec.ts       [MODIFY — PG16 HTTP E2E for B1, B5, B6 & audit_events]
frontend/src/services/courseService.ts                                   [MODIFY — editCourse & restoreCourse]
frontend/src/services/courseService.spec.ts                              [MODIFY]
frontend/src/services/adminService.ts                                    [MODIFY — archiveCourse & restoreCourse + log event group]
frontend/src/services/adminService.spec.ts                               [MODIFY]
frontend/src/pages/admin/adminLogLabels.ts                               [MODIFY — COURSE_ARCHIVED & COURSE_RESTORED labels]
frontend/src/pages/courses/CoursesPage.tsx                               [MODIFY — B1 mandatory courseCode create/edit + B2/B6 archive/restore dialogs]
frontend/src/pages/courses/CoursesPage.spec.ts                           [MODIFY — mandatory courseCode validation & restore tests]
frontend/src/pages/materials/MaterialsPage.tsx                           [MODIFY — B3 Re-upload FAILED replacement + fix UI-MAT-01 400 hint]
frontend/src/pages/admin/AdminCoursesPage.tsx                            [MODIFY — B5/B6 Admin archive & restore confirmation dialogs]
frontend/src/locales/vi.json                                             [MODIFY]
frontend/src/locales/en.json                                             [MODIFY]
docs/l10n/shared-copy-review.md                                          [MODIFY — PROPOSED keys]
```
