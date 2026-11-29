# Bug Verification: Student can access an unenrolled course by ID

- **Slug**: student-course-id-access
- **Tested**: 2026-11-29
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The post-fix HTTP rerun confirms the original course-ID request now returns 403 before enrollment and returns 200 after enrollment. The separate Case service tests and HTTP request confirm direct access to a PUBLISHED Case remains available.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | QA-021 HTTP regression script | pass | 403 before enrollment; 200 after valid enrollment |
| Course module tests | `npm.cmd test -- --runInBand src/modules/course/course.service.spec.ts` | pass | 38/38 tests |
| Case module regression | `npm.cmd test -- --runInBand src/modules/case/case.service.spec.ts` | pass | 44/44 tests; direct published Case access remains allowed |
| Build | `npm.cmd run build` | pass | Nest build completed |
| Independent review | Review of service predicate and tests | pass | No issue found |

## Output Excerpts

- `Test Suites: 1 passed, 1 total; Tests: 38 passed, 38 total` (course service).
- `Test Suites: 1 passed, 1 total; Tests: 44 passed, 44 total` (case service).
- `docker compose ps` — all six services healthy after backend rebuild.

## Residual Risks

- No remaining risk found for the course detail access fix within this scope.

## Recommendation

Close this bug fix as verified. The wider QA-021 task still has separate UI and time-expiration coverage gaps documented in its report.
