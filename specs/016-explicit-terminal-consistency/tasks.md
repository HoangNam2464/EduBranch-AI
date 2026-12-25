# Tasks: RCV-02 — Explicit terminal consistency

**Input**: spec/plan/research/data-model/contracts/quickstart cùng thư mục. [PO-ĐÃ-XÁC-NHẬN] G7 đã duyệt; implementation checkpoint và evidence tại record.md. Các ô chưa tick giữ pending/blocked, không là Done. Parent BE017/EBA43 → graph/edit; BE018/EBA44 → publish; QA008/EBA47 → QA; related BE015/EBA41, BE028/EBA75, FE008/009/010/012/013. Không migration/data repair hoặc new API task.

## Phase 1: Setup

- [x] T001 Ghi baseline/candidate PR103/6260d85 SHA/author và hunk provenance, shared-file ownership RCV01/03 trong `specs/016-explicit-terminal-consistency/record.md`; chỉ sau G7 mới port code, không whole branch merge (FR-007).

## Phase 2: Foundational

- [x] T002 Chuẩn bị isolated PG/API fixture và read-only inventory `scripts/qa-terminal/inventory-terminal.mjs`, ghi sanitized environment/date/counts/invalidIDs tại `docs/qa/evidence/recovery-terminal/<run>/inventory.json`; không DDL/repair/text/secret, target DB chưa truy cập ghi UNKNOWN; invalid data chỉ proposal riêng (FR-007,SC-004).
- [x] T003 Chốt cùng TerminalA contract/test fixtures ở `specs/016-explicit-terminal-consistency/contracts/terminal-a.md`: explicit flagTRUE/zerooptions, decision2–4options, every target samecase; positive shared-child DAG, min2nodes/root+child theo FR-TREE-01; negative singleton terminal root, null/missing/flag mismatch/cycle/orphan; không invent rootindex0/uniqueparent/outcome_text (FR-001/002/007).

## Phase 3: US1 — Generated draft graph hợp lệ (P1)

**Independent test**: schema+production+gateway negative matrix không INSERT partial rows; valid DAG accepted. US1 cần T001–T003, không RCV01 source guard mới.

- [x] T004 [US1] Đồng bộ mỗi node required **options array explicit** (không default omitted/null/object thành terminal), required valid next_node_index và min2nodes/root+child theo FR-TREE-01, strict **2–4options/decision, terminal0options** trong `ai-service/app/generation/schemas/decision_tree.py`, `ai-service/app/generation/tree_validator.py`; không null/missing terminal-path fallback; giữ valid root/reachability/DAG/index checks (FR-001/002).
- [x] T005 [US1] Update graph prompt/retry feedback/production validation paths trong `ai-service/app/generation/case_generator.py`; fixture/provider stubs phải hợp lệA, không canned fallback mới; phối hợp RCV01 sở hữu removal fallback trên sharedfile (FR-001/002/007).
- [x] T006 [US1] Mở graph unit/schema/production/error tests tại `ai-service/tests/{test_case_generation_schema.py,test_graph_invariants.py,test_case_generator.py}`, `ai-service/tests/test_generation/{test_decision_tree.py,test_generation_api.py}`; reject singleton terminal root, omitted/null/object options raw output và null/missing target/1or5options/zero-terminal/cycle/orphan, accept shared-child DAG; assert validation retry/exhaustion mapping hiện hữu (FR-001/002,SC-001).
- [x] T007 [US1] Adapt selected PR103 generated-tree helper theo A trong `backend/src/modules/case/case-tree.validator.ts`, `case.service.ts` cùng thư mục; validate raw omitted/null/object options, min2nodes/singleton và malformed shape/targets/root/DAG/terminal trước mọi INSERT; không port TerminalB/loose options/migration/log hunks (FR-001/002).
- [x] T008 [US1] Add gateway/DTO/rollback assertions trong `backend/src/modules/case/{case-tree.validator.spec.ts,case.service.spec.ts,case.service.audit.spec.ts,dto/update-case-node.dto.spec.ts}`, `backend/test/case-lifecycle-http.integration.e2e-spec.ts`; omitted/null/object options và singleton graph đều invalid upstream502, zero case/node/option rows, no source/error-contract regression (FR-001/002,SC-001).

## Phase 4: US2 — Editor/publish integrity (P1)

**Independent test**: save→reload links/IDs giữ; full invalid graph không publish; controlled edit/publish snapshot race không bypass. Edit compatibility hiện hành giữ.

- [x] T009 [US2] Publish full graph/terminal flag-coherence dưới current case-row lock trong `backend/src/modules/case/case.service.ts`; re-read root/mode/status snapshot cùng transaction, preserve existing lifecycle/ownership/ReviewStudy/D5; giữ checked-node edit compatibility, no automatic normalization (FR-001/003).
- [x] T010 [US2] Add singleton terminal root rejection/full-publish/invalid-status/no-write và controlled edit/publish interleaving tests trong `backend/test/{case-lifecycle-http.integration.e2e-spec.ts,attempt-publish-lock.integration.e2e-spec.ts}` và `backend/src/modules/case/case.service.spec.ts`; case published chính là graph validated, D5/startAttempt locking không mất (FR-003,SC-001).
- [x] T011 [US2] Sửa analyzer/local edit derived terminal trong `frontend/src/pages/cases/{caseTree.ts,caseEdits.ts,CaseReviewPage.tsx}`; null target/flagTRUEwithoptions/flagFALSEzerooptions không valid, reuse issue categories/copy/tokens; tests `caseTree.spec.ts`, `caseEdits.spec.ts` cùng thư mục và `frontend/src/services/mappers/case.spec.ts` chứng minh links/IDs và terminal không mất sau save/reload (FR-001/003/006,SC-003).

## Phase 5: US3 — Runtime/Outcome/review/statistics (P1)

**Independent test**: real PG/HTTP journey đến explicit terminal, correct Outcome/review/count; invalid chosen step rollback hoàn toàn và retry giữ history.

- [x] T012 [US3] Bỏ null-target/current-decision Outcome fallback trong `backend/src/modules/branching-attempt/branching-attempt.service.ts`; root/current/target cùngcase và flag/options coherent, chỉ target terminalTRUE/zerooptions mới complete; invalidtransition rollback reasoning/progress, giữ INV01/consequence hiding/retry contract (FR-004/005).
- [x] T013 [US3] Update TerminalB oracle trong `backend/src/modules/branching-attempt/branching-attempt.service.spec.ts`, `backend/test/case-access.integration.e2e-spec.ts` **chỉ graph fixture/null-target H**, thêm rollback/terminal/identity proof ở `backend/test/learning-flow-http.integration.e2e-spec.ts`; H3 enrollment thuộc RCV03 không chỉnh đè (FR-001/004/007,SC-002).
- [x] T014 [US3] Verify existing terminal-only statistics query qua `backend/src/modules/statistics/statistics.service.spec.ts`, `backend/test/statistics-aggregation.integration.e2e-spec.ts`; correct outcome/count/percent/denominator và retry history, không broaden SQL để đếm decision node; mapper projection tests ở `frontend/src/services/mappers/branchingAttempt.spec.ts`, `frontend/src/pages/statistics/StatisticsPage.spec.ts` (FR-005/006,SC-002).

## Phase 6: US4 — Integrated browser/evidence (P2)

**Independent test**: explicit isolated fixture target trước mutation, read-only inventory và exact revision proof; không data repair/RCV01G6 tự động.

- [ ] T015 [US4] Thêm `frontend/tests/e2e/branching-terminal-consistency.spec.ts` trên real backend/isolated fixture với explicit targets và preflight trước mutate; editor save/reload/publish→player→terminal→JourneyReview→statistics, bad graph/error/403/loading/success,4widths VI/EN/noJSerrors/screenshots/3–4 review rounds; no demo/fallback target, no redesigned UI (FR-003/004/005/006/007,SC-002/003).
- [ ] T016 [US4] Compose shared hunks theo one-writer order trong `specs/016-explicit-terminal-consistency/record.md`, chạy combined suites với RCV01/03 trên exact integrated diff/SHA khi các gói được cấp gates tương ứng; attach actual commands/exit/inventory/provenance ở `docs/qa/evidence/recovery-terminal/<run>/`; không khép RCV01 dependencyHigh bằng plan hoặc mocked pass (FR-007,SC-004).

## Phase 7: Polish & Quality Gates

- [x] T017 Reconcile TerminalA wording/docs, gồm `docs/features/FEATURE-DECISION-TREE.md` FR-TREE-04/Inputs/BR-TREE-02 legacy NULL, và dated QA/member addenda đúng allowlist `specs/016-explicit-terminal-consistency/plan.md`; preserve historicalSHA/author/outcomes, không rewrite FND/DDL hoặc tự JiraDone (FR-001/007).
- [ ] T018 Chạy full QG1 affectedservices, independent QG2 rerun cùngSHA, QG3 và dev/release l10n; actualcommands/exits/blockeditems trong `specs/016-explicit-terminal-consistency/record.md`; QG5/6/7 chỉ sau scope-approvedPR/currentHEAD và postmerge, không commit khi mandatorygatefailed (FR-001–007,SC-001–004).

## Dependencies / parallel opportunities / strategy

[ĐỀ-XUẤT] T001→T002→T003; US1 T004→T005→T006, T007→T008 sau graphcontract. US2 T009→T010 sau T007; FE T011 sau contract và giữ one writer. US3 T012→T013→T014 sau TerminalA validation. US4 T015→T016 sau valid backend/editor/fixture. T017→T018 cuối. Read-only inventory/FE research có thể song song module khác; không[P] coding vì sharedcontract/files/fixtures và cần one writer. MVP slice US1 chỉ chặn generatedbadgraph; không gọi deployable/converged toàn gói khi runtime/publish chưa sửa. Tổng18tasks: setup1, foundation2, US1=5, US2=3, US3=3, US4=2, polish2.


## Checkpoint 2026-11-30

[DỮ-KIỆN] T015 functional3rounds×9pass; fullvisual signoff NOT VERIFIED. T016 backendcombined176pass nhưng direct-link UI High BLOCKED theo record; RCV01 chưa đượcG6/G7. T018 dev/releasel10n và integration blocked. Không tick ba tasks này hoặc declareConverged.
