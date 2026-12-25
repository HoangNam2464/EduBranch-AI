> **HISTORICAL REPORT** — candidate `2403aaf`, author Nguyen Duc Anh. Original results below describe the member run, not current recovery PASS.

# QA-022 â€” Admin Portal & Role Isolation

**Test date:** 2026-11-29 (Asia/Saigon)
**Environment:** Local Docker Compose; API `http://localhost:8080/api/v1`, frontend `http://localhost:5173`
**Overall result:** **PARTIAL â€” backend/API checks PASS; UI evidence NOT VERIFIED.**

## Scope and evidence

Executed authenticated HTTP requests against the running local stack with Admin, Lecturer and Student demo accounts. Mutating tests used a newly registered temporary Student account; the account was restored to `STUDENT`/`ACTIVE`, its audit events were captured, and the temporary user was then deleted. No demo account was modified.

Full HTTP status codes and response bodies (without credentials or access tokens) are in [http-evidence.json](evidence/QA-022/http-evidence.json). The repeatable request runner is [run-qa022.ps1](../../scripts/qa-022/run-qa022.ps1).

## Results

| Check | Result | Evidence |
|---|---|---|
| Lecturer blocked from every Admin route, including direct write calls | PASS â€” 10/10 returned HTTP 403 | `rbac:LECTURER:*` records |
| Student blocked from every Admin route, including direct write calls | PASS â€” 10/10 returned HTTP 403 | `rbac:STUDENT:*` records |
| Admin cannot read student attempt/reasoning/review data by direct ID | PASS â€” 4/4 returned HTTP 403 | `admin-direct-*` records |
| Admin user and case read models avoid detailed student work | PASS â€” no `reasoning_text`, reflection fields, node contents, options or consequence content in sampled responses; cases expose a node count only | `privacyChecks`, `admin-users-page-filter`, `admin-cases-page-filter` |
| Lock/unlock and role changes | PASS â€” lock/unlock returned 200; login while locked returned 401; token for account after role changed to Lecturer was refused with 403; role restored to Student | `qa-user-*` records |
| Audit entries for account actions | PASS â€” `USER_LOCKED`, `USER_UNLOCKED`, `USER_ROLE_CHANGED` were present for the QA target | `admin-lock-role-audit-events`, `auditCheck` |
| Shared rubric API role boundary | PASS â€” `/evaluation/rubrics` returned 200 for Admin and Lecturer, 403 for Student; this is a shared Lecturer/Admin business API, not an `/admin` endpoint | `shared-rubrics-valid-query-*` |
| Filters, pagination, empty and invalid API query | PASS â€” filtered page requests returned 200; out-of-range pages returned 200 with empty list data; invalid role filter returned 400 | `admin-*-page-filter`, `admin-*-empty-page`, `admin-users-invalid-filter` |
| Admin portal screens 10.x and screenshots | NOT VERIFIED â€” no browser automation dependencies are installed in `frontend/node_modules`, so UI state and screenshot evidence were not captured | UI evidence still required |

## Notes and remaining work

- The Admin endpoint role guard behaved consistently for direct HTTP calls using authenticated Lecturer and Student tokens.
- Rubric APIs are deliberately shared with Lecturer for their own courses; treat those separately from the Admin-only controller routes. Student access to the shared rubric endpoint is denied.
- Admin account actions produced audit records. The failed login caused by the locked account also produced `LOGIN_FAILED` with `ACCOUNT_LOCKED`.
- API-level empty-list behavior was observed. This does not establish the visual empty/error states on the Admin screens.
- The browser/UI acceptance criteria remain open. Capture screenshots for screens 10.x and exercise their filter, pagination, empty and error states in a browser before marking QA-022 fully complete.
- No performance/SLA claim is part of this task run.


## Recovery addendum — 2026-11-30 / spec015

- Candidate author/date/SHA and original evidence are preserved; Jira QA assignee Nam Hoàng is separate. Codex fallback adapted harness/fixtures/docs, without claiming original member execution.
- New evidence lives under `docs/qa/evidence/recovery-enrollment/`. Current API/browser execution is NOT VERIFIED by this addendum; see `specs/015-enrollment-access-qa/record.md` for revision/commands and independent verification.
- Repairs: parse raw token before redacted evidence copy, target/sentinel guard, status/privacy assertions, failing exit and role/status/settings restoration. API PASS does not establish UI PASS.
