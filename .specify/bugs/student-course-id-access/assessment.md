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
