# RCV-03 — Change record

## Discover

[DỮ-KIỆN 2026-11-30] Worktree `docs/capstone-recovery-audit`, HEAD `1c7f735e5bf011b015a34836f75d98c9dafe6aa8`; product chưa sửa. BE-029/EBA-97, FE-028/EBA-92, FE-030/EBA-94, QA-021/EBA-103, QA-022/EBA-104, QA-016/EBA-81. Baseline HTTP unenrolled-course200 thay403; direct published200 đúng. Candidate d0ab9ff có fix hẹp; không ancestor develop. QA016/021/022 author Nguyễn Đức Anh, Jira assignee hiện Nam; identity placeholder email không được tự sửa lịch sử.

## Approval — lời PO nguyên văn

[PO-ĐÃ-XÁC-NHẬN 2026-11-30] “Duyệt G0 RCV-01 và RCV-03”. Câu hỏi đã nêu RCV-03: sửa quyền đọc khóa học bằng d0ab9ff và review các bộ QA thành viên; không merge whole material-backend; chuẩn bị outputs batch G1–G6, trình G7 riêng.

## Approval update — 2026-11-30

[PO-ĐÃ-XÁC-NHẬN] PO nguyên văn: “Duyệt outputs G1–G6 của RCV-03 theo phạm vi đã báo cáo. Duyệt G0 RCV-02 theo Terminal A đã chốt và cho chuẩn bị batch G1–G6. Giữ G7 riêng theo workflow. RCV-01 chưa thông qua G6 toàn gói khi dependency High chưa được giải quyết. Tiếp tục các phần độc lập đã được ủy quyền, không mở rộng phạm vi.”

Phê duyệt outputs G1–G6 chỉ áp dụng spec015 đã trình, 14 tasks; G7 vẫn PENDING. G4 được PO review trong batch; không biến checkbox thành bằng chứng implementation.

## Gate log

| Gate | Trạng thái | Evidence |
|---|---|---|
| G0 | APPROVED bởi PO | Quote trên |
| G1–G6 | APPROVED bởi PO ngày 2026-11-30 | Quote approval update; đúng outputs/14 tasks đã báo cáo; QG implementation chưa được chạy |
| G7 | APPROVED bởi PO ngày 2026-11-30 | “Duyệt G7 RCV-03 đúng phạm vi trên”; chỉ 14 tasks/file allowlist đã trình, không waiver QG4 |
| G8/G9; QG1–QG7 | NOT VERIFIED cho recovery | Audit tests khác retest sau fix và post-merge |

## Research / independent read-only review

[DỮ-KIỆN] Agent recovery03_research đọc d0ab9ff/2403aaf/13a99f9 và source, không writes/tests. Phát hiện PG H3 kỳ vọng lỗi cũ; QA022 return token đã redact; QA021 content assertion không được dùng và runner không fail exit; cleanup hardcode/wildcard. Main session kiểm lại code trước khi lập plan. Không gọi đây là QG2 code review; chưa có code diff implementation.

[DỮ-KIỆN] Requirements review độc lập trước Analyze phát hiện 3 Medium: scope QA016 rerun không nhất quán; thiếu negative target-guard proof; browser test chưa buộc exact-run manifest. Main session đã sửa spec/plan/tasks/quickstart: chỉ review/port QA016; thêm missing/mismatched target tests bằng transport stub với 0 mutation requests; browser explicit target/preflight và no demo/fallback. Agent recheck xác nhận ba finding đã khép; một Low về wording rerun trong plan đã được main session sửa theo cùng boundary. Đây không phải PO approval hoặc QG2 implementation review.

## Tool provenance & boundaries

[DỮ-KIỆN] Mechanics Spec Kit1.4.0 qua project PowerShell scripts do CLI uv launcher lỗi; explicit feature directory; hooks `{}` không mandatory hooks; constitution giữ nguyên. Chỉ course predicate + tests đúng scope, repair QA harness và docs/evidence. QA016 lần này chỉ review/port và chuẩn bị fixture, không campaign tải lại. Không auth/admin/profile product changes, không legacy migration, không RCV-02 tree change; H3 edit giới hạn enrollment assertions, không block null-terminal trong cùng test file. Nếu diff/contract không tách được theo block thì dừng và trình PO, không claim independent by filename alone.

[CHƯA-QUYẾT] EN release checker baseline chưa đạt là QG4 chung chưa được waive. UI QA chưa chạy thì không nâng lên PASS. G7 có thể duyệt bounded scope nhưng commit/PR vẫn không được bỏ qua gate hay conditions cần PO.

## G7 implementation authorization — 2026-11-30

[PO-ĐÃ-XÁC-NHẬN] PO nguyên văn: **“Duyệt G7 RCV-03 đúng phạm vi trên”**. Câu hỏi đã nêu 14 tasks và allowlist plan015: port d0ab9ff, H3/HTTP/PG regression, QA021/022 harness isolation/assertions/redaction/exit/cleanup, browser exact-run manifest, review/port đúng7QA016files không campaign tải lại; giữ direct PUBLISHED link, no migration/auth/admin/profile product changes/wholebranch merge/JiraDone tự động. Không miễn QG4 EN.

[DỮ-KIỆN] Checklist có 10 ô reviewer-owned chưa tick do agent không tự tick; PO đã duyệt outputs G1–G6 và sau đó G7 đúng scope này. Đây là authorization hiện hữu để proceed implementation; không hỏi lại cùng approval hoặc đổi checkbox thành product proof. Implementation worktree `D:/CAPSTONE_2026/EduBranch-AI-enrollment-recovery`, branch `fix/student-course-access-backend`, baseline1c7f735. Một implementer; main session review/retest độc lập. G8/G9 chưa pass.

## Candidate & Recovery Manifest (T001)

[DỮ-KIỆN 2026-11-30] Kiểm tra thực tế trong worktree `D:/CAPSTONE_2026/EduBranch-AI-enrollment-recovery`:
- **Branch & HEAD**: `fix/student-course-access-backend` tại `1c7f735e5bf011b015a34836f75d98c9dafe6aa8`, khớp `origin/develop` (`1c7f735e5bf011b015a34836f75d98c9dafe6aa8`). (Nhánh local `develop` cũ ở `dec96f07068bebf991e9c7f6169643bbc1fa67ef`, không dùng làm baseline).
- **Candidate `d0ab9ffb94b5f731785b862b3af84b0151a38de5`** (`origin/fix/qa-021-student-course-access`, author `Nguyen Duc Anh <EMAIL_GITHUB_CUA_BAN>`, date `Sun Nov 29 15:29:28 2026 +0700`, 13 files):
  - Product + unit (2): `backend/src/modules/course/course.service.ts`, `backend/src/modules/course/course.service.spec.ts`.
  - Bug records (3): `.specify/bugs/student-course-id-access/{assessment.md,fix.md,test.md}`.
  - QA-021 scripts, report & historical evidence (8): `scripts/qa-021/{cleanup-fixtures.ps1,run-qa021.ps1}`, `docs/qa/QA-021-ENROLLMENT-STUDENT-DESK-PROFILE-REPORT.md`, `docs/qa/evidence/QA-021/{http-results-pre-fix.json,http-results-post-fix.json,http-results.json,post-fix-checks.json,ui-results.json}`.
- **Candidate `2403aaff2ec927396d19ccad98835d991091c729`** (author `Nguyen Duc Anh <EMAIL_GITHUB_CUA_BAN>`, date `Sun Nov 29 16:01:19 2026 +0700`, 3 files):
  - `scripts/qa-022/run-qa022.ps1`, `docs/qa/QA-022-ADMIN-PORTAL-ROLE-ISOLATION-REPORT.md`, `docs/qa/evidence/QA-022/http-evidence.json`.
- **Candidate `13a99f98569588675323f73d3b91fc1e1123c5b5`** (`origin/feature/material-backend`, author `Nguyen Duc Anh <EMAIL_GITHUB_CUA_BAN>`, date `Sat Nov 28 03:16:44 2026 +0700`, 7 files selective port only; KHÔNG merge `origin/feature/material-backend` và KHÔNG kéo `V6__review_submission_lifecycle_guard.sql` hay code thừa):
  - `scripts/qa-016/{load-test.mjs,seed-load-users.sql,cleanup-load-users.sql,summarize-results.mjs}`, `docs/qa/QA-016-LOAD-TEST-REPORT.md`, `docs/qa/evidence/QA-016/{load-results.json,container-resource-summary.json}`.
- **Recovery Run ID (T002)**: `recovery-20261130-r1` với fixture manifest cô lập tại `docs/qa/evidence/recovery-enrollment/recovery-20261130-r1/fixture-manifest.json`.


## Result — fallback coding subagent / 2026-11-30

Authorization: PO G7 “Duyệt G7 RCV-03 đúng phạm vi trên”. Antigravity CLI1.5.18 conversation `d3ca6692-74c4-4a32-9cab-cffd4c44dde8` stopped ERROR429quota after partial product changes. Per policy02 §10, main delegated one fallback writer for harness/docs only. Workspace `EduBranch-AI-enrollment-recovery`, branch `fix/student-course-access-backend`, HEAD `1c7f735e5bf011b015a34836f75d98c9dafe6aa8`. No product files, Git commit/push/PR, Jira, Figma, migrations, rules or another worktree were written by this writer. No live API or database mutation was executed by this writer.

Implemented: T006 historical bug records plus exact course/direct-case exception; T007/T008 harness code; T009 offline guard/assertion checks; T010 browser test code; T011/T012 QA016 seven-file port/adaptation/readiness review; T013 historical/current contribution overlays. T001 candidate SHA/author/path manifest captured. T007–T010 actual positive API/browser/restoration and T014 independent verification remain unchecked. Do not infer whole QA Done from checked documentation/port tasks.

Provenance: original author Nguyen Duc Anh, dates/SHA preserved for `d0ab9ff`, `2403aaf`, `13a99f9`; placeholder author email unchanged. Original JSON evidence was compared byte-for-byte to git objects and remains identical. Candidate manifest: `docs/qa/evidence/recovery-enrollment/offline-harness-check/candidate-provenance.json`. Reports/bug records visibly label original claims HISTORICAL and add recovery separately. QA016 exactly seven candidate files; no whole material-backend or old V6. Driver now runs offline --review only; seed/cleanup require explicit sentinel/exact manifest IDs. SQL adaptation NOT VERIFIED, current load NOT VERIFIED, token/cost NOT MEASURED.

Harness: local manifest guard → read-only PostgreSQL current_database/course sentinel → read-only authenticated API course sentinel → runtime login/mutation. Target/run/fixture IDs are explicit, no demo/DB/API fallback. Raw tokens stay in memory; evidence recursively redacts secret-key fields on a separate copy. Assert status/shape/content; unexpected results exit1. QA021 restores profile and removes exact new enrollment/course IDs in finally, including lost-response recovery; exact cleanup file available for manual recovery. QA022 restores fixture role/status/settings in finally; audits are scoped by actor/target/time via read-only DB. Browser rejects wrong targets, uses real backend and exact fixture, patches actual profile language after preflight and restores student/admin preferences, and captures eight viewport/language cases. It does not approve visual quality or English copy.

Writer-executed commands and outcomes:

| Command | Actual exit / result |
|---|---|
| check-prerequisites.ps1 -Json -RequireTasks -IncludeTasks with spec015 directory | 0; feature directory/docs found; hooks `{}` |
| QA021 run-qa021.ps1 -SelfTest | 0; four negative target/run cases,0 stub mutation calls; status0/500/null shape/changed other profile detected; raw token/redacted copy checked |
| QA022 run-qa022.ps1 -SelfTest | 0; shared repaired transport/guard/assertion checks |
| Both runners -SelfTest -DeliberateFailure | each1, expected intentional wrong-status failure; not a failed live product test |
| node --check QA016 load-test.mjs and summarize-results.mjs | each0 |
| QA016 driver / summarizer without required explicit args | each1, expected reject; no network/load execution |
| QA016 driver --review with explicit isolated manifest/run/API/DB/output | 0; offline review artifact, campaignExecuted=false, networkRequests0, DB mutations0, no50-account load manifest so readiness NOT VERIFIED |
| frontend npm run test:e2e -- enrollment-role-isolation.spec.ts --grep 'manifest guard' --output=<recovery evidence> | 0;1 passed offline guard test; five invalid API/DB/run/frontend/missing cases,0 mutations; final rerun after language/restoration edits also1 passed |
| git diff --check | 0; only existing line-ending normalization warnings |

Exact CLI output/exits are stored in `docs/qa/evidence/recovery-enrollment/offline-harness-check/harness-results.json`; writer fingerprints in `implementation-file-hashes.json`. Browser guard reports are under the same offline evidence directory. Real browser/API positive and deliberate-failure execution is NOT VERIFIED by this writer; main orchestrator provisions credentials in memory and independently reruns on the frozen revision. Main-owned backend/frontend/l10n reports must be recorded separately by that verifier. QG1–QG7/G8/G9 are not self-approved; known release-copy gate is not waived. Remaining limits: true time-expiry absent, UI visual rounds/screenshots need execution/review, QA016 campaign not in scope, no live-AI/token-cost proof.

Writer handoff captured at UTC 2026-11-30T06:42:45.870093+00:00.


### Independent-review correction — QA022 empty pages

Root live verification found QA021 exit0 and a QA022 harness false failure: the real users response contained `users:[]`, but assigning an `if` expression to `$items` enumerated the array into null. Fallback writer changed only QA022: branch-local property assignment preserves [], then asserts `-is [array]` and Count0. Shared/API/product/browser files unchanged. Offline regression parses JSON: users[] and logs[] accepted (2 cases); missing/null/object/nonempty collections rejected (8 cases), no network/DB mutations. QA022 `-SelfTest` exit0; `-SelfTest -DeliberateFailure` exit1 expected. Evidence: `docs/qa/evidence/recovery-enrollment/offline-harness-check/qa022-empty-page-regression.json`. Failed live artifact r03-mx2wftzt remains unchanged; root will rerun a fresh fixture. No independent review or QG is self-approved.


### Independent-review correction — inline ForbiddenPage browser oracle

Root round1 browser run preserved 8 failed UI results at one harness expectation: Student visiting `/admin/users` was expected to redirect to `/student/403`. That expectation was incorrect. Verified sources `PrivateRoute.tsx:29`, `ForbiddenPage.tsx`, `ForbiddenStatusPage.tsx` render a localized403 inline with own-portal link; router does not redirect wrong-role access. Writer changed only browser spec and this record: assert localized heading and403code, own-portal link href from `ROLE_HOME.STUDENT`, absence of the Admin users table and search control. Backend role403 checks remain unchanged; no product/router/locale edits. Root reported all8 previous flows reached profile-saved at four widths/VIEN; those remain failed round1 evidence, not full PASS. Offline browser manifest-guard rerun after correction:1 passed, exit0, no API/DB mutations; output `docs/qa/evidence/recovery-enrollment/offline-harness-check/browser-inline-forbidden-guard-results`. Root will rerun fresh fixture/round2; no live/QG approval claimed by this writer.


### Independent-review correction — remove nonexistent QA022 review route

Root live QA022 verification found the fourth detailed-work URL `/cases/:caseId/branching-attempts/:attemptId/review` does not exist (404); that historical runner path is not valid RBAC proof. Writer retained the three real detailed-work routes expecting403, replaced the fourth with actual `GET /cases/:caseId/attempts` from BranchingAttemptController. Source verification: BranchingAttemptService.getAttemptsByCase calls resolveStudent, whose users query requires roleSTUDENT, so ADMIN must403, not200/empty; root confirmed this source-based correction. Student request must return a real array containing exact seeded manifest.attemptId; outsider Student list must be actual empty array; Admin must403 with an object response, no data field and no seeded attempt ID. No product/controller/policy change, no acceptance of404 as permission proof. QA022 -SelfTest rerun exit0 (existing raw-token/guard/assertion/empty-array regressions); these new endpoint checks await root live final fixture. Only QA022 script and this record changed; old failed evidence remains untouched. No QG approval claimed by writer.


## Main independent verification — 2026-11-30

[DỮ-KIỆN] Main đọc productdiff, script guard/SQL/redaction/assertions/cleanup và browser source; yêu cầu fallback implementer sửa3oracle/harness defects rồi freeze: PowerShell emptyarray bị if-expression enumerate; browserinventedredirect thay inlineForbiddenPage; reviewURL không tồn tại thay actual seededattempt route với source-based403/owner200/outsiderempty. Failedartifacts giữ nguyên; không sửa product/router để làm testxanh.

**Source fingerprint SHA256:** `cf191d36f9b862575119071624ed589a1b4789a1febe16873fbdd8d643071ab0` cho12product/test/harness sourcefiles, chi tiết [verification-summary](../../docs/qa/evidence/recovery-enrollment/main-verification/verification-summary.json). Đây là uncommitted worktree diff trên baseline1c7f735, không mergeddevelop. Full backendcode không thay từ lầnunit/PGpass; harness/browser revisions và mỗi passinground được đối chiếu sourcehash.

| Command / scenario | Actual result |
|---|---|
| backend `npm run build` standalone | exit0 |
| backend `npm test -- --runInBand` | exit0,41suites431pass0fail0skip |
| selected JestHTTP/PG/auth/security9suites | exit0,171pass0fail0skip; actualPGselectedsuites có readiness và assertions; authorizationmock suites được ghi riêng, không gọi171testsđềuPG |
| new course-enrollmentHTTP/PG suite |7 actualroute tests; unenrolledcourse403/enrolledsafe200/missing404/directPUBLISHED200/DRAFT403/ownerforeignroles/mycoursesdesk/noimplicitjoin |
| new HTTPsuite with PostgreSQLport1 | actualexit1 expected1,7failedECONNREFUSED,0pass; chứng minh không warn-return pass |
| frontend lint / unit / build | each exit0;335unitpass; existingwarnings không bị sửa ngoài scope |
| QA021 live isolatedfixture | exit0,55checks/28requests; no failedcheck |
| QA022 live isolatedfixture | exit0,101checks/58requests; real studentwork403/ownerattempt200/outsiderempty/privacy/audit/role/restore |
| live QA021/022 `-DeliberateFailure` | each exit1expected; only deliberatewrongoracle failed, finallyrestore/cleanupexecuted; không là lỗi product |
| bothPS `-SelfTest` on finalfrozen scripts | each exit0; mismatchedtargets/run negative0stubmutations, wrongstatus/nullshape/changedprofile và parsedemptyarray regressions |
| bothPS `-SelfTest -DeliberateFailure` | each exit1expected |
| Playwrightround1 |1guardpass,8UIflowsfailed tại inventedredirect oracle; preserved, không currentacceptance |
| Playwrightround2/3/4 | each exit0,9pass0skip0unexpected:8 realbackendflows4widths×VIEN plus1offlineguard; newprofilelanguage set qua API/restorefinally; screenshotsgenerated |
| root visualsample review |1024VI inline403 và1920EN lockedadminrow inspected; no admin table exposed in403; foundR16staleKPI, không fullpixel/a11ysignoff |
| historicalJSON provenance |8JSONfiles byte-identical với d0ab9ff/2403aaf/13a99f9; originalauthors/history giữ |
| dev l10n / release l10n | each exit1;2041keys752registered0approved; dev1319errors752warnings,release2069errors30warnings |
| `git diff --check` | exit0 |

**Gate status:** QG1 **BLOCKED** by mandatorydevl10n checker; QG2 scoped independentreview/reruns cóevidence nhưng overallgate chưa qua khiQG1failed; QG3 fullFigma/generalquality signoff **NOT VERIFIED** (functionalflowsPASS, R16outside-scope); QG4 **BLOCKED** releasel10n; QG5/6/7 **NOT VERIFIED** noPR/merge/postmerge. G8 chưa qua, G9 chưaConverged. Không commit/push/PR/JiraDone. T014 đểunchecked; không waivegate hoặc approveEnglish.

**Out-of-scope finding R16:** FE032/EBA96 vàQA022/EBA104: `AdminUsersPage.tsx:118` chỉ setUsers khi lock/unlock, không update/refetchmetrics; screenshot lockedrow/toast cùnglockedUsersKPI0. Record ởRecoveryaudit, không sửaadminproduct trongRCV03/02. Chưa fullQA022Done dùharness/currentroleflowPASS.

**Environment:** finalrunr03-mx2wwsv8, isolatedDBrcv03_415493147aecbf2f/API18080/frontend15173;5syntheticaccounts, seededpublished/draftcases/attempt/reasoning. Credentials chỉ RAM/env, manifest khôngpassword/token. Earlierfailedruns giữevidence; onlydisposablefixtures mutated/restored, no preexistingDB/volume removal. LiveAI/load/timeexpiry khôngđượcclaimPASS.


## Cross-package integration checkpoint — 2026-11-30

[DỮ-KIỆN] RCV02+03 composed approved product/test hunks on baseline1c7f735, verification worktree `D:/CAPSTONE_2026/EduBranch-AI-recovery-integration`; selected9suites176pass0fail0skip. New High frontend integration blocker: unenrolledStudent GETcase200/PUBLISHED but GETcourse403; shared FE loader waits course and shows misleading unpublished403/noStart. Previous isolated RCV03 permission/harness passes remain valid but do not prove direct-link UI acceptance. Full RCV03 signoff/T014/QG1/3/4 remain BLOCKED. No approved security guard rollback or autoenrollment.

[ĐỀ-XUẤT] Seven-path frontend/test addition and reviewable patch prepared at `D:/CAPSTONE_2026/EduBranch-AI-terminal-recovery/docs/qa/evidence/recovery-terminal/main-verification/DIRECT-LINK-BLOCKER.md`; implementation pending explicit PO scope decision. No production file outside current allowlist changed. RCV01 G6 remains pending; no commit/PR/merge/Done.


## Approved direct-link addition — 2026-11-30

[PO-ĐÃ-XÁC-NHẬN] PO nguyên văn: “Tôi **chọn phương án 1 — Duyệt bổ sung đúng 7 đường dẫn và regression nêu trong hồ sơ.**”. Đúng hồ sơ DIRECT-LINK-BLOCKER.md và proposedpatch đã trình; bổ sung bảy đường dẫn sau:

- `frontend/src/pages/branching/components/useStudentCase.ts`
- `frontend/src/pages/branching/BranchingCasePlayerPage.tsx`
- `frontend/src/pages/branching/BranchingReviewPage.tsx`
- `frontend/src/pages/branching/ReflectionPage.tsx`
- `frontend/src/pages/review-study/ReviewStudyPage.tsx`
- `frontend/src/pages/branching/components/useStudentCase.spec.ts`
- `frontend/package.json`

[PO-ĐÃ-XÁC-NHẬN] Extend existing `frontend/tests/e2e/branching-terminal-consistency.spec.ts` regression: unenrolled direct PUBLISHED Branching player→terminal→JourneyReview/reflection/history, ReviewStudy opening; enrolled flow and DRAFT403 retained. Course-fetch403 only becomes unavailable metadata, existing placeholder, case errors/course401/404/500/network still propagate. No API/enrollment/auth/locale/Figma/admin change. No gate waiver; RCV01G6 remains pending. Implementation remains Stage8; reviewer-owned checklist markers untouched under existing proceed approval.


## Direct-link addition implementation / independent verification — 2026-11-30

[DỮ-KIỆN] Exact seven PO-approved paths implemented in RCV03 worktree only; copied byte-identically into combined02+03 verification worktree. Existing terminal browser test extended in RCV02 worktree and copied byte-identically into integration. StudentCaseContext.course optional only after its own course fetch403; case errors, course401/404/500/network and attempt ownership failures still propagate. Five consumer changes reuse existing “—”/optional badge, no fake course, enrollment grant or new API/copy/design. No backend/AI edits in this addition:21file hashes match previous combined176pass revision, so unrelated backend/AI suites not rerun.

**Evidence:** [direct-link verification summary](../../docs/qa/evidence/recovery-enrollment/direct-link-verification/verification-summary.json), source mapping SHA256 `fbd4c90acdd2b452086a8c49574654207fae91b34b0dec35e18fa048aea5c66a`, browser SHA256 `eb24e348472f4090e15b4ac622ac014faf582e82d1e1d730855a3176256fe8b3`. Baseline1c7f735, uncommitted diffs; not mergeddevelop. All seven files match independent review and integration bytes. Final source remained frozen throughout four passing rounds.

| Command / scenario | Actual result |
|---|---|
| New loader unit before product fix | exit1,13tests10pass3fail; regression reproduced course403 dependency |
| `npx --offline tsx --test src/pages/branching/components/useStudentCase.spec.ts` independent reviewer | exit0,13pass0fail0skip |
| RCV03 frontend `npm test` independent reviewer | exit0,348tests94suites348pass0fail0skip |
| RCV03 frontend `npm run lint`, `npm run build` independent reviewer | both exit0; existing warnings retained |
| Combined02+03 frontend `npm test`, `npm run build` root | both exit0;352tests94suites352pass0fail0skip |
| Playwright combined regression rounds1/2/3 | each exit0,9pass0fail0skip0flaky; unenrolledStudent/course403 |
| Playwright combined regression round4 | exit0,9pass0fail0skip0flaky; fixture explicitly enrolled/course200 |
| Every browser round |8liveAPI/UI flows4widths1024/1280/1440/1920×VIEN plus1offline transportguard; casePUBLISHED200, course403/200, DRAFT403, editor→save→publish→player→explicit terminal→JourneyReview→Reflection form→History→ReviewStudy opening→forbidden Lecturer route→statistics |
| Read-only fixture verification after round3 / round4 | enrollment0 / enrollment1,24 /32attempts; only explicit fixture setup created enrollment in round4; no implicit enrollment from directlink |
| Root visual sample | EN1280 Reflection form and ReviewStudy show established course “—” and usable controls; sample only, fullFigma/R01/a11y signoff not claimed |
| dev/release l10n after addition | both exit1; dev1319errors752warnings,release2069errors30warnings;2041keys752registered0approved |
| secret-pattern scan/new evidence and `git diff --check` | exit0; no token/key patterns found |

[DỮ-KIỆN] Reviewer recovery03_research independently reran13/348unit/lint/build and reviewed allseven production/test-registration files and regression source: no new Critical/High/Medium. Initial launcher wrongpath, rootwrongcwd invocation and unitfixture typebuild issue were corrected; successful final commands above ran against reviewed source. Existing failed evidence retained, not overwritten. Requirements reviewer10uncheckedmarkers remain untouched; PO G7 addition was explicit proceedauthorization. Extension hooks{}: no pre/post mandatory hook.

**R17 High integration defect:** FIXED AND SCOPED-VERIFIED in uncommitted02+03 diff; old failing evidence preserved in terminal mainverification. Direct PUBLISHED link now works without enrollment and still denies course metadata; no autoenrollment/DRAFT access. Reflection coverage opens form, History loads recorded attempt, ReviewStudy coverage opens real workspace; no claim of submitted reflection/ReviewStudy submission workflow or fullproduct acceptance from these tests. Regression addition tasksT015/T016/T017 complete; originalT014 remains uncompleted because mandatory gates not passed.

**Gate status:** QG1 BLOCKED mandatorydevl10n; QG2 scoped independent review/reruns PASS but overall gate NOT PASSED while mandatory checks fail; QG3 functional directlink matrix PASS, fullFigma/R01/visual signoff NOT VERIFIED; QG4 BLOCKED releaseEN/fullmandatory signoff. QG5/6/7 NOT VERIFIED, noPR/merge/postmerge. G8/G9 not passed, no Converged/Done. R16AdminKPI outside both scopes unchanged; RCV01G6/G7 not approved. Next work depends on authorized localization/fullvisual gates, then exactrevision QG1–4 before commit/push/PR. No repeat approval requested for sevenpaths already granted.

[DỮ-KIỆN] Fixture run r03d-mx3conoe, DB rcv02_c8022e59d3fec465/API18084/frontend15177. Disposable QA data only; all credentials RAM/env, evidence sanitized. Existing DBs/volumes not removed or repaired. Runtime services stopped after tests, fixtureDB/evidence retained.


## Rebased candidate verification on post-PR-#107 develop — 2026-12-01

[DỮ-KIỆN] Candidate duy nhất `D:/CAPSTONE_2026/EduBranch-AI-rcv03-candidate`, nhánh `fix/student-course-access-rebased`, base `origin/develop` `4e5911eec14c4c4ff11e111f4b0290942d41c0f2` (sau khi PR #107 L10N merge và QG7 PASS). Dirty worktree cũ `D:/CAPSTONE_2026/EduBranch-AI-enrollment-recovery` bảo toàn nguyên vẹn (không reset/clean/stash). 4 file L10N trùng đã loại khỏi diff (`0` L10N diff); toàn bộ PNG lưu ngoài Git theo quyết định PO `2026-12-01` (`0` PNG trong candidate; `8/8` historical JSON của Nguyễn Đức Anh từ `d0ab9ff`, `2403aaf`, `13a99f9` byte-identical; `0` migration diff).

- **Fingerprints:** `19` core files SHA256 `08e190d48c3e1bee2b21d252649a32c1bf6f21d7e73cdec213ea4915cb352024`; `7` direct-link files SHA256 `bac892b1c053087168e3c07a91cb1a191b5bd613ad0959dec66dc4cbe6596abf`; `280` new PNG manifest SHA256 `9de4a68891e26db7291ff67cca00c966c1feee17b97b1c5720569513e878b679` (indexed in `recovery-audit/docs/recovery/rcv03-evidence/PNG-EVIDENCE-INDEX.md`).
- **QG1 (`run r03-mx3ndhdp`, DB `rcv03_cand_mx3ndhdp`, API `18086`, FE `15179`):**
  - Backend: `npm run build` exit `0`; `npm test -- --runInBand` exit `0` (`41/41` suites, `431/431` pass, `0` skip); PG16+HTTP E2E `14/14` suites (`336/336` pass, `0` skip); negative `POSTGRES_PORT=1` trên `course-enrollment-access-http` exit `1` (`7` failed `ECONNREFUSED`). Baseline gap: `backend npm run lint` exit `1` (`eslint` chưa có trong `backend/package.json`, không chạy trên `backend-ci.yml`).
  - Frontend & L10N: `npm run lint` exit `0`; `npm test` exit `0` (`94/94` suites, `348/348` pass, `0` skip); `VITE_API_BASE_URL=http://localhost:8080/api npm run build` exit `0`; `l10n-approval-check.mjs` (dev & `--release`) exit `0` (`2041/2041 APPROVED`, `0` errors, `30` warnings); checker tests `26/26` pass.
  - QA-016: `node --check` exit `0`; missing-arg reject exit `1`; `load-test.mjs --review` exit `0` (`campaignExecuted: false`, `networkRequests: 0`, `databaseMutations: 0`, `currentLoad: NOT VERIFIED`, `llmTokensAndCost: NOT MEASURED`).
  - QA-021: `-SelfTest` exit `0`, `-SelfTest -DeliberateFailure` exit `1`; live `r03-mx3ndhdp` exit `0` (`55` checks / `28` requests), live `-DeliberateFailure` exit `1` (cleanup & profile restore verified).
  - QA-022: `-SelfTest` exit `0`, `-SelfTest -DeliberateFailure` exit `1`; live `r03-mx3ndhdp` exit `0` (`101` checks / `58` requests), live `-DeliberateFailure` exit `1` (restore verified).
  - OPD-001 Direct-Link (live browser + DB): unenrolled `GET /cases/:pub` `200`, `GET /courses/:id` `403`, `GET /cases/:draft` `403`, UI degrades to `—`, `dbEnrollmentAfterUnenrolled = 0`; enrolled `GET /courses/:id` `200` safe projection, `dbEnrollmentAfterEnrolled = 1`, cleanup back to `0`.
- **QG3 Visual Evidence (`r03-mx3ndhdp`, lưu ngoài Git):** `240` PNG (`enrollment-role-isolation.spec.ts` × 3 rounds, `9/9 pass` mỗi vòng, `0` skipped, `0` pageErrors, `0` overflow) + `40` PNG direct-link (`1024/1280/1440/1920` × `VI/EN`, `0` pageErrors), đối chiếu với `416` PNG baseline và `52` PNG post-L10N.
- **Out-of-scope UI findings observed (NOT edited in RCV-03, logged in `TEAM-RECOVERY-TODO.md`):** `M-3e/R18` (`BranchingCasePlayerPage.tsx` `1024px` attempt-row horizontal overflow, pre-existing on `develop`), `M-3c` (`"1 steps"` EN on `BranchingReviewPage`/`ReflectionPage`), `R16` (`AdminUsersPage.tsx:118` stale `Locked accounts: 0` KPI).
- **Gate status:** QG1 **PASS WITH CONDITIONS** (backend eslint baseline); QG4 L10N **PASS**; **QG2 & QG3 NOT VERIFIED** (bàn giao independent reviewer & PO, chưa commit/push/PR).


## Independent Technical Review & PO Acceptance — 2026-12-01

- **Independent Technical Reviewer (Governance Exception `2026-12-01`):** Gemini 4 Carbon (High) hoàn tất review độc lập trên `D:/CAPSTONE_2026/EduBranch-AI-rcv03-candidate` (`fix/student-course-access-rebased`, base `4e5911eec14c4c4ff11e111f4b0290942d41c0f2`, `CORE_19_SHA256 = 08e190d48c3e1bee2b21d252649a32c1bf6f21d7e73cdec213ea4915cb352024`, `DL_7_SHA256 = bac892b1c053087168e3c07a91cb1a191b5bd613ad0959dec66dc4cbe6596abf`, `VIS_280_SHA256 = 9de4a68891e26db7291ff67cca00c966c1feee17b97b1c5720569513e878b679`), chạy độc lập `5/5` PG16+HTTP security suites (`68/68` pass, `0` skip) + negative DB-absent (`ECONNREFUSED`), BE build/unit `54/54`, FE lint/`useStudentCase.spec.ts` `13/13`/build, L10N `--release` (`2041/2041 APPROVED`), QA-021/022 `-SelfTest`, và đo DOM `1024px` cho `M-3e/R18`.
- **[PO-ĐÃ-XÁC-NHẬN 2026-12-01] PO Nguyễn Hoàng Nam chấp thuận:**
  - **QG1 / QG2 / QG3:** **`PASS WITH CONDITIONS`**. **QG4:** **`PASS`**.
  - **Điều kiện kèm owner (bắt buộc kiểm chứng lại trước release):**
    - Baseline `backend npm run lint` thiếu `eslint` → **RCV-06** (owner: Nam QA + Đức Anh infra).
    - `M-3a/b/c/d/e` và `R18` → **RCV-05** (`fix/figma-ui-parity`, owner: Hướng/Baohy + visual reviewer độc lập).
    - `R16` (`AdminUsersPage.tsx:118` stale KPI) → **`FE-032/EBA-96` (`fix/admin-users-metrics`)** (owner: Hướng FE + Nam QA).
    - `QA-016` giữ `currentLoad: NOT VERIFIED`, `llmTokensAndCost: NOT MEASURED`.
    - Không commit PNG vào Git (lưu ngoài Git theo `PNG-EVIDENCE-INDEX.md`); bảo toàn toàn bộ attribution Nguyễn Đức Anh (`d0ab9ff`, `2403aaf`, `13a99f9`, `8/8` JSON lịch sử byte-identical).
  - **Quyền được cấp:** Commit (`fix(course): enforce student enrollment access and recover QA-016/021/022 [BE-029]`), push `fix/student-course-access-rebased`, mở PR vào `develop` và theo dõi QG5 CI (chưa cấp quyền merge, chưa chuyển Jira Done).
