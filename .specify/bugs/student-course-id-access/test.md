> **HISTORICAL CANDIDATE RECORD** — `d0ab9ff`, Nguyen Duc Anh, 2026-11-29. Nội dung gốc mô tả nhánh/thử nghiệm ngày29/11, không phải recovery/develop hiện tại.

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


## Recovery addendum — 2026-11-30 (RCV-03)

PO duyệt G0, outputs G1–G6 và G7 spec015. Antigravity port product một phần trước quota429; Codex main review/retest riêng. Fallback writer chỉ bảo toàn hồ sơ và sửa QA harness/docs. Course detail đòi enrollment; direct PUBLISHED case không đòi enrollment theo OPD-001→A. Kết quả tại `specs/015-enrollment-access-qa/record.md`; không gán PASS/QG/Done từ nội dung lịch sử.
