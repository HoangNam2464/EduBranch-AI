> **HISTORICAL CANDIDATE RECORD** — `d0ab9ff`, Nguyen Duc Anh, 2026-11-29. Nội dung gốc mô tả nhánh/thử nghiệm ngày29/11, không phải recovery/develop hiện tại.

# Bug Assessment: Student can access an unenrolled course by ID

- **Slug**: student-course-id-access
- **Created**: 2026-11-29
- **Source**: Pasted QA-021 report and follow-up instruction to fix the failed check
- **Verdict**: valid
- **Severity**: medium

## Report

QA-021 observed that a Student who is not enrolled can call `GET /api/v1/courses/:courseId` with a known course ID and receive HTTP 200 when that course contains a PUBLISHED Case. QA-021 requires access to an unenrolled course by ID to be denied.

## Symptom

The API returns course metadata to a Student without an enrollment. The expected response is HTTP 403 for an existing course that the Student has not joined.

## Reproduction

1. Authenticate as a Student who is not enrolled in the target course.
2. Call `GET /api/v1/courses/<known-course-uuid>`.
3. Before the fix, the demo course containing a PUBLISHED Case returned HTTP 200.

## Suspected Code Paths

- `backend/src/modules/course/course.controller.ts` — authenticated route delegates course detail access to the service.
- `backend/src/modules/course/course.service.ts::getCourseForViewer` — Student SQL allowed either an enrollment or any PUBLISHED Case in the course.
- `backend/src/modules/course/course.service.spec.ts` — H3 tests encoded the permissive course-detail behavior.

## Root Cause Hypothesis

High confidence: the Student query used `enrollment EXISTS OR published-case EXISTS`. The second disjunct granted course-detail access to every Student when a PUBLISHED Case existed, without checking the requester against `course_enrollments`.

## Proposed Remediation

Require a matching `(course_id, student_id)` enrollment for `GET /courses/:courseId`; retain the separate policy allowing a Student to open a PUBLISHED Case directly through `GET /cases/:id`.

## Files likely to change

- `backend/src/modules/course/course.service.ts`
- `backend/src/modules/course/course.service.spec.ts`
- QA-021 regression evidence and script

## Tests to add or update

- Verify an enrolled Student receives course details.
- Verify a non-enrolled Student receives 403 even when the course has a PUBLISHED Case.
- Verify direct access to a PUBLISHED Case remains available under its separate policy.

## Risks & Considerations

- Students who relied on course-detail access without enrollment will now receive 403. Direct PUBLISHED Case access remains unchanged.
- A post-fix HTTP check depends on the local Docker backend and database being available.

## Open Questions

- None for this scoped behavior change; the QA-021 requirement and PO's follow-up instruction authorize enrollment-only access to course details.


## Recovery addendum — 2026-11-30 (RCV-03)

PO duyệt G0, outputs G1–G6 và G7 spec015. Antigravity port product một phần trước quota429; Codex main review/retest riêng. Fallback writer chỉ bảo toàn hồ sơ và sửa QA harness/docs. Course detail đòi enrollment; direct PUBLISHED case không đòi enrollment theo OPD-001→A. Kết quả tại `specs/015-enrollment-access-qa/record.md`; không gán PASS/QG/Done từ nội dung lịch sử.
