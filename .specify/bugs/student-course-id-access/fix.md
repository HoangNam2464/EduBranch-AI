> **HISTORICAL CANDIDATE RECORD** — `d0ab9ff`, Nguyen Duc Anh, 2026-11-29. Nội dung gốc mô tả nhánh/thử nghiệm ngày29/11, không phải recovery/develop hiện tại.

# Bug Fix: Student can access an unenrolled course by ID

- **Slug**: student-course-id-access
- **Status**: applied

## Summary

Changed Student course-detail authorization to require a matching enrollment. Direct access to a PUBLISHED Case remains handled separately and is unchanged.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `backend/src/modules/course/course.service.ts` | Replaced the enrollment-or-published-case predicate with an enrollment-only `EXISTS` predicate | Existing course/no enrollment still maps to 403 through the existing existence check; nonexistent course remains 404 |
| `backend/src/modules/course/course.service.spec.ts` | Updated Student authorization coverage | Covers enrolled access and denial even when the course has a PUBLISHED Case |
| `scripts/qa-021/run-qa021.ps1` | Kept the QA reproduction as a 403 regression check | The local API run could not be repeated after the code change because Docker Engine was unavailable |

## Tests Added or Updated

- `CourseService.getCourseForViewer` — only enrollment qualifies for course details.
- `CourseService.getCourseForViewer` — a PUBLISHED Case does not grant course details to an unenrolled Student.

## Local Verification

- `npm.cmd test -- --runInBand src/modules/course/course.service.spec.ts` — 38 tests passed.
- `npm.cmd test -- --runInBand src/modules/case/case.service.spec.ts` — 44 tests passed; direct PUBLISHED Case access test remains passing.
- `npm.cmd run build` — passed.
- HTTP post-fix reproduction — not run. `docker compose up -d --build backend` could not connect to `dockerDesktopLinuxEngine`; Docker Desktop executable was not found at its standard path.
- Independent review — no code issue found in the authorization predicate or tests.

## Deviations from Assessment

None.

## Follow-ups

- Rerun the QA-021 HTTP regression script after Docker Engine is available.


## Recovery addendum — 2026-11-30 (RCV-03)

PO duyệt G0, outputs G1–G6 và G7 spec015. Antigravity port product một phần trước quota429; Codex main review/retest riêng. Fallback writer chỉ bảo toàn hồ sơ và sửa QA harness/docs. Course detail đòi enrollment; direct PUBLISHED case không đòi enrollment theo OPD-001→A. Kết quả tại `specs/015-enrollment-access-qa/record.md`; không gán PASS/QG/Done từ nội dung lịch sử.
