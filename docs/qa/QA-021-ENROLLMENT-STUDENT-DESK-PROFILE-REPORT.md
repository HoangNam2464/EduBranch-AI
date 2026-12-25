> **HISTORICAL REPORT** — candidate `d0ab9ff`, author Nguyen Duc Anh. Original results below describe the member run, not current recovery PASS.

# [QA-021] Test Suite for Enrollment, Student Desk & Profile

**Run dates:** 2026-11-28 and 2026-11-29 (Asia/Saigon)
**Environment:** Local Docker Compose; Backend `http://localhost:8080/api/v1`; Frontend `http://localhost:5173`
**Scope:** BE-029, BE-031, FE-028, FE-030
**Initial QA run (2026-11-28): FAIL / INCOMPLETE**
**Post-fix HTTP rerun (2026-11-29): 16 PASS, 0 FAIL**
**Overall QA-021: INCOMPLETE**

## Summary

- Initial HTTP integration checks: **15 PASS, 1 FAIL**. The course detail defect is now fixed and verified below.
- Post-fix HTTP integration checks: **16 PASS, 0 FAIL**. An unenrolled Student now receives **403** for `GET /courses/:courseId`; after enrollment the endpoint returns **200**.
- Invalid, valid, duplicate and disabled invite codes returned 404, 200, 409 and 410 respectively. The database schema represents expiry using `invite_code_active`; it has no expiry timestamp, so a truly time-expired code could not be distinguished from a disabled code.
- Profile self-update returned 200. An attempt to include another user's ID in the update body returned 400, and the other profile remained unchanged.
- UI evidence is **not verified**. Chrome headless crashed (`GPU process isn't usable`) and Edge timed out at `Page.enable`; no UI interaction or screenshot was produced.

The authorization defect is fixed. QA-021 still does not meet all acceptance criteria because UI evidence and a true time-expired invite scenario remain unverified; do not mark the QA task Done yet.

## Follow-up fix (2026-11-29)

The Student authorization query for `GET /courses/:courseId` now requires a matching enrollment. The separate policy for direct access to a PUBLISHED Case is unchanged. The updated QA script still expects HTTP 403 for an unenrolled Student requesting course details.

- Course service unit tests: **38/38 PASS**.
- Case service regression tests: **44/44 PASS**, including direct access to a PUBLISHED Case.
- Backend build: **PASS**.
- Independent code review: **PASS**, no issue found.
- Docker Engine was started, backend rebuilt, and post-fix HTTP checks passed **16/16**.
- An Edge UI capture attempt was also made, but no screenshot was produced because the page target timed out.

The original failure is preserved in [http-results-pre-fix.json](evidence/QA-021/http-results-pre-fix.json); the passing rerun is in [http-results-post-fix.json](evidence/QA-021/http-results-post-fix.json). See [post-fix-checks.json](evidence/QA-021/post-fix-checks.json) and [bug verification record](../../.specify/bugs/student-course-id-access/test.md). UI evidence and actual time-expired invite behavior still need verification.

## HTTP results

| Check | Expected | Actual | Result |
|---|---:|---:|---|
| Invalid invite code | 404 | 404 | PASS |
| Disabled invite code | 410 | 410 | PASS |
| Student course list before enrollment | 200, empty | 200, empty | PASS |
| Direct course details by ID, not enrolled (pre-fix) | 403 | 200 | **FAIL** |
| Direct course details by ID, not enrolled (post-fix) | 403 | 403 | PASS |
| Course case-list by ID, not enrolled | 403 | 403 | PASS |
| Direct PUBLISHED Case by ID | 200 (documented behavior) | 200 | PASS |
| Direct DRAFT Case by ID | 403 | 403 | PASS |
| Valid invite code (` demo2026 `) | 200 | 200 | PASS |
| Duplicate enrollment | 409 | 409 | PASS |
| Enrolled course appears in Student course list | once | once | PASS |
| Student Desk cases | PUBLISHED only | PUBLISHED only | PASS |
| Unenrolled course's cases absent from Student Desk | absent | absent | PASS |
| Own profile update | 200 | 200 | PASS |
| Spoof another user's ID in update body | rejected | 400 | PASS |
| Other user's profile unchanged | unchanged | unchanged | PASS |
| Restore temporary profile change | 200 | 200 | PASS |

Full request statuses and sanitized fixture references are in [http-results-post-fix.json](evidence/QA-021/http-results-post-fix.json). No credentials or bearer tokens are stored in the evidence.

## Findings and limits

1. **Course detail access by ID — fixed and verified.** Before the fix, `GET /courses/:courseId` returned 200 for a non-enrolled Student when a PUBLISHED Case existed. After the fix it returns 403; an enrolled Student gets 200. The separate course case-list route also returns 403 for the non-enrolled Student. See [course.service.ts](../../backend/src/modules/course/course.service.ts:112).
2. **Invite expiry — partially verified.** The disabled invite was rejected with 410. There is no `expires_at` field in the current invite-code model, so a code that expires solely due to time was not testable. This check must not be treated as proof of time-based expiration.
3. **Published Case access remains unchanged.** The direct `GET /cases/:id` route continues to allow a Student to open a PUBLISHED Case without enrollment, in line with the existing PO decision. QA-021's course-detail failure was fixed separately; the Case service regression test still passes.
4. **UI — not verified.** [ui-results.json](evidence/QA-021/ui-results.json) records the Chrome/Edge failures. There are no screenshots or UI PASS claims.

## Test data handling

QA users, enrollments and temporary invite-test courses were created through real API requests. After the run, the temporary records with `qa021.*@edubranch.test` accounts and `QA021 invite fixture` course names were removed. The demo course, published/draft Cases, demo users and pre-existing attempts were preserved. The temporary profile update was restored before cleanup.

## Reproduction

With Docker Compose running, execute:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\qa-021\run-qa021.ps1
```

The script writes HTTP evidence to `docs/qa/evidence/QA-021/http-results.json`. It uses the local demo lecturer and demo invite code and creates uniquely named temporary Student accounts and one temporary Course for invite-state checks.

After a run, remove those isolated fixtures with:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\qa-021\cleanup-fixtures.ps1
```


## Recovery addendum — 2026-11-30 / spec015

- Candidate author/date/SHA and original evidence are preserved; Jira QA assignee Nam Hoàng is separate. Codex fallback adapted harness/fixtures/docs, without claiming original member execution.
- New evidence lives under `docs/qa/evidence/recovery-enrollment/`. Current API/browser execution is NOT VERIFIED by this addendum; see `specs/015-enrollment-access-qa/record.md` for revision/commands and independent verification.
- Repairs: status/shape/content assertions, other-profile unchanged assertion, failing exit, target/sentinel guard, exact-ID cleanup/finally restoration. Disabled410 is not time-expiry proof; UI requires actual browser evidence.
