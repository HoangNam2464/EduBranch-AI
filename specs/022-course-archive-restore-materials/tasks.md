# Tasks & Reviewer Checklist: `SLICE-04 / Spec 022`

> **Prerequisites**: `G0–G6` completed (`Analyze PASS`). **Requires explicit `G7 Authorization` before executing product code.**

## Part A — Reviewer Requirements Checklist (`checklists/course-materials.md` equivalent — all `[ ]` reviewer-owned)

- [x] CHK001 — `FR-001` đã đảm bảo bắt buộc `courseCode` khi tạo mới và lưu sửa nhưng tuyệt đối không sinh mã giả cho khóa học cũ `course_code IS NULL` chưa?
- [x] CHK002 — `FR-002` và `FR-003` đã bao phủ đầy đủ quyền lưu trữ & khôi phục cho cả Giảng viên sở hữu (`02.1`) và Quản trị viên (`10.5`) kèm chặn `409` khi sửa khóa đã lưu trữ chưa?
- [x] CHK003 — `FR-004` đã quy định rõ nhãn *"Tải lên lại"* (`"Re-upload"`) cho tài liệu `FAILED` và khắc phục triệt để thông báo phụ `UI-MAT-01` khi HTTP `400` chưa?
- [x] CHK004 — Mọi tệp trong `T001`–`T008` có khớp 1-1 với allowlist của `plan.md` chưa?

---

## Part B — Dependency-Ordered Tasks (`T001`–`T008`)

- [x] T001 Enforce mandatory trimmed `courseCode` in `backend/src/modules/course/dto/{create-course.dto.ts, update-course.dto.ts}` (+ `course.dto.spec.ts`, aligning existing test payloads in `auth-matrix.spec.ts`, `security-regression.spec.ts`, `material-storage-security.spec.ts` & `auth-oauth-recovery.integration.e2e-spec.ts`) while preserving nullable `course_code` reads on legacy rows, and sync `.agents/rules/feature-course.md`
- [x] T002 Implement `restoreCourse` and `409` archived-course update lock in `backend/src/modules/course/{course.controller.ts, course.controller.spec.ts, course.service.ts, course.service.spec.ts}` (`PATCH /api/v1/courses/:courseId/restore`)
- [x] T003 [P] Add `backend/migrations/V12__course_audit_event_types.sql` (+ `docs/database/DATA-MODEL.md`, `audit.types.ts`, `admin-format.ts`) and implement Admin course `archive` and `restore` endpoints with `audit_events` logging in `backend/src/modules/admin/{admin.controller.ts, admin.service.ts, admin.service.spec.ts}`
- [x] T004 [P] Add `restoreCourse` / `updateCourse` and Admin `archiveCourse` / `restoreCourse` methods in `frontend/src/services/{courseService.ts, courseService.spec.ts, adminService.ts, adminService.spec.ts}` (+ `adminLogLabels.ts`)
- [x] T005 Update `frontend/src/pages/courses/CoursesPage.tsx` (+ `CoursesPage.spec.ts`, `02.1–02.3`) and `frontend/src/pages/admin/AdminCoursesPage.tsx` (`10.5`) with mandatory `courseCode` create/edit validation and confirmation dialogs for both **Archive** and **Restore**
- [x] T006 Update `frontend/src/pages/materials/MaterialsPage.tsx` (`02.4–02.5b`) with **"Tải lên lại"** / **"Re-upload"** replacement flow for `FAILED` materials (`B3`), fix `UI-MAT-01` HTTP `400` modal secondary hint, and register `VI/EN` copy (`PROPOSED` in `docs/l10n/shared-copy-review.md`)
- [x] T007 Extend `backend/test/migration.integration.e2e-spec.ts` (`V12`) and add PG16 HTTP integration tests for `B1`, `B5`, `B6` & `audit_events` in `backend/test/course-enrollment-access-http.integration.e2e-spec.ts`
- [x] T008 Run Backend `lint`/`build`/`unit`/`test:e2e`, Frontend `lint`/`test`/`build`, `l10n-approval-check.mjs --strict`, rebuild Docker, and hand off to `spec-independent-reviewer` (`QG2`) & Chrome `browser` QA (`QG3` verifying `UI-MAT-01` closure)
