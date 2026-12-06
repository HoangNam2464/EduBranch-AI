---
description: Rules for the Course domain in EduBranch-AI.
trigger: model_decision
---

# Feature Rules: Course & Lecturer Context

## Scope
Backend Gateway (NestJS `backend/`) — `course/` and `admin/` modules.
Frontend — `pages/courses/CoursesPage.tsx` (Lecturer), `pages/admin/AdminCoursesPage.tsx` (Admin `10.5`), `pages/courses/StudentCoursesPage.tsx` & `pages/student/StudentDeskPage.tsx` (Student).

## Included
- Lecturer creates and updates courses with mandatory non-empty trimmed `courseCode` (`1..32` chars; `OPT-D B1`, Spec 022), while historical rows with `course_code IS NULL` remain readable and display without fabricated codes
- Lecturer soft-archives and restores their own courses (`PATCH /courses/:courseId/archive` sets `is_active = false`, `PATCH /courses/:courseId/restore` sets `is_active = true`; `OPD-014` extended by `OPT-D B2, B6`, Spec 022)
- Admin soft-archives and restores any course (`PATCH /admin/courses/:courseId/archive` & `PATCH /admin/courses/:courseId/restore`), recording `COURSE_ARCHIVED` / `COURSE_RESTORED` in `audit_events` (`OPT-D B5, B6`, Spec 022, migration `V12`)
- Course owns: name, description, course code, invite code (`invite_code`, `invite_code_active`), `lecturerId`
- Student enrollment by invite code (`course_enrollments(course_id, student_id)`, `UNIQUE(course_id, student_id)` — V5 migration, OPD-001 → A, BE-029)
- Course is the grouping context for teaching materials and cases
- Lecturer can only access and mutate their own courses (ownership enforcement)

## Excluded
- Course marketplace or discovery — out of scope
- Hard deletion of courses — soft-archive & restore only (`OPD-014` + `OPT-D B5, B6`; no `DELETE /courses/:courseId`)
- Multi-instructor ownership — single lecturer per course in MVP

## Service Owner
Backend Gateway (NestJS `backend/`)

## Constraints
- Always filter by `lecturer_id = currentUser.id` in SQL when listing/modifying lecturer courses (`GET /courses` lists active courses by default and supports `?includeArchived=true` for Lecturer Course Management `02.1`)
- Mandatory `courseCode` (`1..32` chars after `trim()`) on `POST /courses` and `PUT /courses/:courseId`; never auto-generate fake course codes for legacy `course_code IS NULL` records (`OPT-D B1`)
- Archived courses (`is_active = false`) reject course metadata edits (`PUT /courses/:courseId` → `HTTP 409 COURSE_ARCHIVED_READ_ONLY`), invite-code rotation/enrollment (`HTTP 409`), new material uploads (`HTTP 409`), and case generation (`HTTP 409`) until restored
- `courseId` is a required foreign key for both `TeachingMaterial` and `Case`

## Testing Expectations
- Lecturer can only see and archive/restore their own courses; another lecturer or student receives `403`
- Creating or editing a course without `courseCode` returns `400`, while legacy `course_code IS NULL` rows read cleanly across Lecturer, Student, and Admin views
- Admin archive/restore updates `courses.is_active` and writes `COURSE_ARCHIVED` / `COURSE_RESTORED` to `audit_events`
