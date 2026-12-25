# Tasks: RCV-03 — Enrollment access và QA

**Input**: spec.md/plan.md/research.md/data-model.md/contracts/quickstart.md. [PO-ĐÃ-XÁC-NHẬN] G7 đã duyệt; implementation đang thực hiện, task chưa có actual acceptance evidence vẫn unchecked. Parent BE029/EBA97, FE028/EBA92, FE030/EBA94 → access/desk/profile; QA021/EBA103, QA022/EBA104, QA016/EBA81 → harness/evidence. Không task DB migration hoặc product admin/auth.

## Phase 1: Setup

- [x] T001 Record fresh develop, d0ab9ff/2403aaf/13a99f9 original SHA/author và selective paths trong `specs/015-enrollment-access-qa/record.md`; không whole material-backend (FR-005/006).

## Phase 2: Foundational

- [x] T002 Chuẩn bị isolated DB/API và exactID fixture manifest/snapshot cho `backend/test/course-enrollment-access-http.integration.e2e-spec.ts` và `docs/qa/evidence/recovery-enrollment/<run>/fixture-manifest.json`; DB absent phải fail; không DB người dùng/demoIDs (FR-003/004).

## Phase 3: US1 — Course enrollment permission (P1)

**Independent acceptance**: actual HTTP/PG full access matrix, giữ direct PUBLISHED no enrollment và no fieldleak.

- [x] T003 [US1] Reuse d0ab9ff predicate+unit trong `backend/src/modules/course/course.service.ts`, `course.service.spec.ts` cùng thư mục: enrollment EXISTS thay OR PUBLISHED, **known unenrolled403/missing404/enrolled200**, giữ safe projection/roles (FR-001).
- [x] T004 [US1] Sửa riêng H3 trong `backend/test/case-access.integration.e2e-spec.ts` thành unenrolled403; giữ H1 direct PUBLISHED200, H2case list403 và block null-terminal nguyên vẹn; reviewer kiểm hunk không chạm RCV02 (FR-001/002).
- [x] T005 [US1] Implement actual route+PG tests `backend/test/course-enrollment-access-http.integration.e2e-spec.ts`: enrolledprojection/unenrolledpublishedcourse/missing/ownerforeignAdmin/direct PUBLISHED/DRAFT/case list/không implicit join, assertions thực và infra fail (FR-001/002/003).
- [x] T006 [US1] Đồng bộ đúng câu access-policy `docs/features/FEATURE-COURSE-AND-MATERIALS.md` theo OPD001exception; preserve original bug records và thêm recovery addendum tại `.specify/bugs/student-course-id-access/{assessment,fix,test}.md` (FR-001/002/005).

## Phase 4: US2 — Reliable QA021/022 harness (P1)

**Independent acceptance**: positive + deliberate-failure, no secret evidence, exactIDs cleanup/restore, API/shape/content assertions.

- [x] T007 [US2] Port/adapt `scripts/qa-021/run-qa021.ps1`, `cleanup-fixtures.ps1` cùng thư mục; explicit isolated target/runIDs; assert status+shape+published-only+unjoinedhidden+profileotherunchanged; meaningful transportfailure+nonzero exit; finally restore/exact-ID cleanup (FR-003/004).
- [x] T008 [US2] Port/adapt `scripts/qa-022/run-qa022.ps1`: parse raw response/token trước redacted copy, không token evidence, explicit fixturetarget, expectedstatus/content/exit và finally restore role/status cho exactfixture (FR-003/004).
- [x] T009 [US2] Kiểm positive và deliberate failure cho hai runner; thêm missing manifest, mismatched API/DB target và manifest của run khác: reject với **0 mutation requests**, dùng transport stub thay vì probe phá dữ liệu; kiểm nonfixture rows unchanged, cleanup và no secret output; ghi commands/expectedactual/exit ở `docs/qa/evidence/recovery-enrollment/<run>/harness-results.json`; không chạy originalharness (FR-003/004/005).
- [x] T010 [US2] Thêm `frontend/tests/e2e/enrollment-role-isolation.spec.ts` dùng backend thật, explicit target khớp exact-run manifest và preflight trước UI mutation; abort khi thiếu/sai manifest, không demo credential hoặc target fallback; kiểm quyền/course/desk/profile/admin states; screenshots/console/bốn width/VIEN/review rounds theoQG3; không FE product changes, không UI claim từ API pass (FR-004/007).

## Phase 5: US3 — Member QA provenance và load review (P2)

**Independent acceptance**: manifest đúng7filesQA016/3QA022, no migration; historical và recovery tách, limitations đủ.

- [x] T011 [US3] Review/selectiveport đúng7QA016files tại `specs/015-enrollment-access-qa/plan.md`: `scripts/qa-016/{load-test.mjs,seed-load-users.sql,cleanup-load-users.sql,summarize-results.mjs}`, `docs/qa/QA-016-LOAD-TEST-REPORT.md`, `docs/qa/evidence/QA-016/{load-results.json,container-resource-summary.json}`; giữ historical JSON, adapt explicit isolatedfixture+exact-ID cleanup trước run; migrationdiff0 (FR-004/005/006).
- [x] T012 [US3] Đánh giá historical QA016 environment/concurrency/duration/latency/errors và fixture readiness, ghi manifest/limitations trong `docs/qa/evidence/recovery-enrollment/<run>/qa016-review.json`; **chỉ review/port, không campaign tải lại trong scope G7 lần này**; current load NOT VERIFIED, token/cost NOT MEASURED nếu không đo, không SLA claim (FR-005/006).
- [x] T013 [US3] Thêm datedrecoveryaddendum vào QA016/021/022 report paths trong plan và `docs/team/MEMBER-CONTRIBUTION-EVIDENCE.md`, `TEAM-CAPABILITY-MATRIX.md` cùng thư mục; ghi authorNguyễnĐứcAnh riêng recoveryreviewer/JiraassigneeNam; UI/expiry/liveAIgaps giữ NOTVERIFIED; không Jira Done (FR-005/007).

## Phase 6: Polish & gates

- [ ] T014 Update traceability/reconciliation đúng whitelist tại `specs/015-enrollment-access-qa/plan.md`; run quickstart/full backend unit/build/PGHTTP/harness/browser và independentreview same SHA; actualcommands/exit/QGresults/knownl10nblock trong `specs/015-enrollment-access-qa/record.md` trước commit/push/PR (FR-001–007, SC-001–004).

## Dependencies / parallel examples / implementation strategy

[ĐỀ-XUẤT] T001→T002→T003→T004→T005→T006; US2 T007→T008→T009→T010, sau isolatedfixtures và accessfix cho positiveexpectedresult. US3T011 review có thể read-only song song T003 vì khác file/contract; coding giữ one writer, T012 chỉ review sau T011; mọi campaign tải lại cần được nêu rõ trong một scope tiếp theo; T013→T014 sau evidence. Không[P] cho task có shared fixture/state dependencies; runner rawparsing review có thể đọc độc lập, không concurrentmutation. MVP product slice US1, QA integration tiếp theo cùng gate scope; không mở rộng toàn bộ QA tasksDone. Tổng14tasks: setup1, foundation1, US1=4, US2=4, US3=3, polish1.


## Fallback implementation evidence — 2026-11-30

T001/T006/T011/T012/T013 checked for their bounded record/doc/review-port deliverables only: original SHA/author/file SHA256 manifest and exact historical JSON byte comparisons at `docs/qa/evidence/recovery-enrollment/offline-harness-check/candidate-provenance.json`; QA016 review artifact records campaignExecuted=false and current load NOT VERIFIED. No migration was ported. These markers are not QG/whole QA Done.

T007/T008: code adapted; offline guard/assertion self-tests pass, actual API positive/failure and restoration still await main verifier. T009: four wrong/missing/mismatched-run/target cases reject before stub mutation; status0/500, null shape and changed-other-profile failures are detected; deliberate CLI exits1. Positive live run/nonfixture DB comparison remains unchecked. T010: browser spec implemented, offline manifest guard test passed; eight real viewport/language tests and visual review remain NOT VERIFIED. T002–T005/T014 are main-session product/infrastructure/verification responsibility; fallback writer does not mark them from AGY quota-error output.


## Main verification status — 2026-11-30

[DỮ-KIỆN] T001–T013 deliverables/code và scoped tests đã có evidence main rerun; marker không phải whole QA task Done. T014 vẫn chưa hoàn tất gate vì l10n dev/releasefailed, fullQG3signoff và QG5–QG7 chưa đạt. Root source fingerprint/evidence/limits trong `docs/qa/evidence/recovery-enrollment/main-verification/verification-summary.json`. QA016 chỉ review/port, no loadcampaign. R16AdminKPI phát hiện ngoài scope, không tự mở task sửa admin product.


## PO-approved direct-link regression addition — 2026-11-30

[PO-ĐÃ-XÁC-NHẬN] Seven-path approval and exact boundary at record/plan; existing14tasks remain unchanged.

- [x] T015 [FR-002, SC-001/004] Fix course-fetch403-only optional metadata in seven approved production/test-registration paths listed in plan; unit tests preserve other errors and existing context/attempt authorization.
- [x] T016 [FR-002/004/007, SC-001/004] Extend existing approved terminal browser regression on isolated combined02+03 fixture: unenrolled/enrolled directlink, player→terminal→review/reflection/history, ReviewStudy opening, DRAFT403; no fake product data or new API.
- [x] T017 [FR-005/007, SC-004] Independent scoped review/rerun, affectedFE lint/unit/build, source fingerprint and handoff; maintain QG1/4 BLOCKED until mandatory global l10n resolved.


[DỮ-KIỆN 2026-11-30] Approved additionT015–T017 complete with13newunit/independent348tests/combined352tests/four9passbrowser rounds. OriginalT014/QGgates stillblocked; see latestrecord, noDone.
