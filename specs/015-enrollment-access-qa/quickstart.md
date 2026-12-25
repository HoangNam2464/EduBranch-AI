# Validation guide: RCV-03

[ĐỀ-XUẤT] Sau G7 mới port/run adapted harness. Dùng API instance với PostgreSQL16 DB riêng và fixture mới; readiness query bắt buộc; không scripts nguyên bản hardcodeDB/demoIDs. Record baseline/retestSHA, commands/exit/DB assertions và IDs của run; credentials qua env memory không lưu evidence. Tất cả kết quả mới ở `docs/qa/evidence/recovery-enrollment/<run>/`.

Tại `backend/` sau implementation:
```powershell
npm run build
npm test -- --runInBand
npm run test:e2e -- --runInBand --testPathPattern='case-access|course-enrollment-access-http|auth-matrix|security-regression|case-lifecycle-http|learning-flow-http'
```
[ĐỀ-XUẤT] Test mới phải fail khi DB absent. Suite cũ warn/return phải kiểm logs/readiness và assertion thực, không dựa Jest totals. H1/H2/H3 proof theo contract table; không tree test edits.

## Proof matrix

| Requirement | Bằng chứng phải thu |
|---|---|
| FR-001/002, SC-001 | HTTP+PG matrix known unenrolled403/missing404/enrolled200safe; foreignlecturer403/ownerAdmin200; directpublished200/draft403; case-list403; không implicit enrollment |
| FR-003/004, SC-002 | QA021/022 runner positive + deliberate wrong status/shape/content → exit nonzero; token usable runtime nhưng sanitized on disk; failed requests không empty-pass; exact-ID cleanup+restore verified, nonfixture rows unchanged; missing/mismatched target/manifest phải reject với 0 mutation requests (transport stub) |
| FR-005, SC-003 | original SHA/author/path manifest; separate current evidence; Jira assignee không đổi thay author |
| FR-006, SC-003 | review exactly7QA016 files, migrationsdiff0; chỉ review/port và fixture readiness; historical latency/error/duration/env giữ provenance; không campaign tải lại trong G7 lần này, current load NOT VERIFIED; AI calls/tokens/cost rõ measured hay NOT MEASURED |
| FR-007, SC-004 | browser explicit target khớp exact-run manifest và preflight, abort trước mutation khi thiếu/sai target, không demo/fallback; data thật cho enrollment/desk/profile/admin role states; bốnwidths/VIEN/console/screenshot/review rounds theoQG3; API-only vẫn UI NOT VERIFIED |

[ĐỀ-XUẤT] Harness params được ghi trong help sau implementation, không đưa lệnh giả như đã chạy. Scope lần này không chạy lại QA016 load campaign; report review/port không phải current load PASS. Profile spoofed ID400 phải assert account khác không đổi; khóa tài khoản/role chỉ fixture. Invite time-expiry chưa có nguồn triển khai nên không claim toàn bộ QA021Done.

Tại frontend nếu thêm test browser: `npm run test:e2e -- enrollment-role-isolation.spec.ts`; không source/locale changes. Repo root: `node scripts/l10n-approval-check.mjs` và `node scripts/l10n-approval-check.mjs --release`; known global release failures phải báo, không tự waive. QG2 independent same SHA, QG5 actualPRHEAD, QG6 CodeOwner/PO, QG7 mergeddevelop retest trước JiraDone.


## Adapted harness invocation — G7 authorized, execution evidence still separate

PowerShell7 + Node + installed backend pg dependency. Required manifest shape: schemaVersion1, isolated true, runId, apiBaseUrl, frontendBaseUrl, databaseName, fixture {courseId, courseCode=`RCV03-<runId>`, publishedCaseId, draftCaseId, attemptId, reasoningId}, accounts {admin,lecturer,student,outsider,foreignLecturer}: each {id,email}. Fixture accounts are disposable; student/outsider start unenrolled. No credentials belong in this JSON. AGY's `recovery-20261130-r1` artifact is an unexecuted template, not seeded proof.

Explicit environment: `QA_DB_HOST`, `QA_DB_PORT`, `QA_DB_USER`, `QA_DB_PASSWORD`, `QA_PREFLIGHT_TOKEN` for the exact seeded lecturer/admin, and `QA_ADMIN_PASSWORD`, `QA_LECTURER_PASSWORD`, `QA_STUDENT_PASSWORD`, `QA_OUTSIDER_PASSWORD`. Guard checks local manifest first, read-only PostgreSQL current_database/sentinel next, API GET course ID/code with preflight token next, then login/mutations. A wrong target is never probed destructively.

Commands for the verifier after provisioning (these lines are usage, not a live PASS claim):

```powershell
pwsh -NoProfile -File scripts/qa-021/run-qa021.ps1 -ManifestPath $manifest -ApiBaseUrl $api -DatabaseName $db -RunId $run
pwsh -NoProfile -File scripts/qa-022/run-qa022.ps1 -ManifestPath $manifest -ApiBaseUrl $api -DatabaseName $db -RunId $run
```

`-DeliberateFailure` runs the same checks/restoration and deliberately fails an oracle (expected exit1); evidence is separate `QA021-deliberate-results.json` / `QA022-deliberate-results.json`. Positive evidence uses `QA021-results.json` / `QA022-results.json`. Existing result files are rejected before mutation; use a fresh run for a repeated execution. QA021 writes an exact cleanup state file `QA021-cleanup.json` for recovery after interruption; cleanup script requires all explicit target args plus `-CleanupManifestPath`. No wildcard namespace deletion.

Offline `-SelfTest` checks guard/repaired transport/assertion logic without network or DB; `-SelfTest -DeliberateFailure` must exit1. These checks do not establish actual API/UI acceptance.

Browser additionally requires `QA_MANIFEST_PATH`, `QA_RUN_ID`, `QA_API_BASE_URL`, `QA_DATABASE_NAME`, `QA_FRONTEND_BASE_URL`, `QA_REVIEW_ROUND` (1..4). New test directly reads these explicit values and aborts cross-target API calls; it does not consume demo accounts or baseURL fallback. It sets actual fixture profile language through API after preflight and restores it in finally. Run from frontend with a fresh round directory:

```powershell
npm run test:e2e -- enrollment-role-isolation.spec.ts --output=$explicitRecoveryOutput
```

Browser guard can be tested offline using `--grep 'manifest guard'`. Eight real viewport/language tests still require the dedicated stack; screenshot creation alone is not independent visual review. QA016 `load-test.mjs --review` requires explicit manifest/run/API/DB/output arguments and never invokes the retained member load main(). No campaign execution in this scope; SQL seed/cleanup adaptation remains NOT VERIFIED until separately executed under authorization.
