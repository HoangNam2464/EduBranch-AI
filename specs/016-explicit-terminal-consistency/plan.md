# Implementation Plan: RCV-02 — Explicit terminal consistency

**Branch**: `docs/capstone-recovery-audit` (outputs) | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)
**Status**: [PO-ĐÃ-XÁC-NHẬN] G3 được duyệt trong batch outputs G1–G6 ngày2026-11-30; G7 APPROVED bởi PO ngày2026-11-30. Không code correction trong giai đoạn này.

## Summary

[ĐỀ-XUẤT] Áp TerminalA tại AI schema/graph/prompt, gateway output validator, locked publish snapshot và runtime chosen-edge guard; FE analyzer/editor phản ánh cùng policy. Statistics SQL đang filter explicit terminal đúng hướng, chỉ regression, không broaden. Inventory DB read-only, legacy repair proposal riêng nếu cần. Giữ public shape/status/lifecycle/ownership/locks, không migration/stack/provider/font/UI redesign.

## Technical Context

[DỮ-KIỆN; FND§1/3, current manifests] NestJS10/TypeScript/Node20 + raw pg/PostgreSQL16; Python3.12/FastAPI/Pydanticv2; React19/Vite/ReactFlow/TypeScript. Jest/Supertest, pytest, tsx tests, Playwright hiện có. No new dependency. BranchingStudy only; valid generated/published graph min2nodes theo FR-TREE-01 (root+child) và AI contract, giữ draft edit compatibility; không áp thêm rootindex0, unique-parent rule hoặc field Outcome mới. Không performance/SLA mới; fixtures gồm DAG shared-child, không đòi strict-tree.

## Constitution Check

[ĐỀ-XUẤT] Pre/post design: authority PO TerminalA/FND§5/6 giải quyết legacyNULL wording; service boundaries FE→gateway→internalAI giữ; raw SQL parameterized; schema validation trước persistence, DRAFT human-review; no student consequence in EXPERIENCE/no grading. Không changes open OPD002/004, ReviewStudy/D5 semantics, enrollment, durable idempotency/chunking, providerpin/stack. Không Figma mutation, UI token/color/copy mới. Không auto data repair; every FR có task/proof. G0 không phải approval outputs/G7; QG4 EN global vẫn chưa đạt. Plan không có ngoại lệ constitution được tự miễn.

## Project Structure / file allowlist

| Tier | Files | Boundary |
|---|---|---|
| AI product | `ai-service/app/generation/schemas/decision_tree.py`, `ai-service/app/generation/tree_validator.py`, `ai-service/app/generation/case_generator.py` | mọi generated node phải có options array tường minh (không omitted/null/object); target required valid index, strict2–4 bounds, min2nodes/root+child và explicit terminal; prompt/retry feedback nhất quán; không tạo fallback thay thế RCV01 |
| AI tests | `ai-service/tests/test_case_generation_schema.py`, `test_graph_invariants.py`, `test_case_generator.py` cùng thư mục; `ai-service/tests/test_generation/{test_decision_tree.py,test_generation_api.py}` | positive shared-child DAG/explicit terminal; singleton terminal root, omitted/null/object options và null/missing target/zero-terminal/1or5options/cycle/orphan; retry/error and output validation paths |
| BE product | `backend/src/modules/case/{case-tree.validator.ts,case.service.ts}`, `backend/src/modules/branching-attempt/branching-attempt.service.ts` | generated graph validate before INSERT, publish full locked snapshot, preserve edit compatibility; runtime no null-currentdecision outcome, rollback chosen-edge errors; root/current/target case ownership |
| BE unit | `backend/src/modules/case/{case-tree.validator.spec.ts,case.service.spec.ts,case.service.audit.spec.ts,dto/update-case-node.dto.spec.ts}`, `backend/src/modules/branching-attempt/branching-attempt.service.spec.ts`, `backend/src/modules/statistics/statistics.service.spec.ts` | TerminalA oracles, existing DTO target UUID guard regression, statistics query unchanged |
| BE PG/HTTP | `backend/test/{case-lifecycle-http.integration.e2e-spec.ts,learning-flow-http.integration.e2e-spec.ts,statistics-aggregation.integration.e2e-spec.ts,attempt-publish-lock.integration.e2e-spec.ts,case-access.integration.e2e-spec.ts}` | graph→publish→runtime→Outcome→review→stats, invalid rollback, concurrency; **case-access graph fixture/null-target H only**, H3 course permission thuộc RCV03 |
| FE product | `frontend/src/pages/cases/{caseTree.ts,caseEdits.ts,CaseReviewPage.tsx}` | analyzer flags null targets/flag mismatch, local derived terminal consistent save/reload; reuse existing issue categories/copy/tokens; no new node CRUD/API |
| FE tests | `frontend/src/pages/cases/{caseTree.spec.ts,caseEdits.spec.ts}`, `frontend/src/services/mappers/{case.spec.ts,branchingAttempt.spec.ts}`, `frontend/src/pages/statistics/StatisticsPage.spec.ts`, `frontend/tests/e2e/branching-terminal-consistency.spec.ts` (mới) | existing mapper projections correct terminal; editor/player/review/stats realbackend checks; no production mapper/player/statistics changes without evidence+scope revisit |
| Inventory | `scripts/qa-terminal/inventory-terminal.mjs` (mới), `docs/qa/evidence/recovery-terminal/**` | read-only query, explicit target, counts/IDs only no student text/credentials; output files only, no DDL/repair |
| Docs | `docs/architecture/DECISION-TREE-MODEL.md`, `docs/features/{FEATURE-DECISION-TREE.md,FEATURE-CASE-GENERATION.md,FEATURE-CASE-REVIEW.md,FEATURE-BRANCHING-STUDY.md,FEATURE-BRANCHING-ATTEMPT.md}`, `docs/database/DATA-MODEL.md`, `docs/qa/{BE-017-REPORT.md,QA-008-REPORT.md}`, `docs/mvp-scope/PO-SCOPE-DECISIONS.md`, `docs/04_JIRA/JIRA-KEY-MAP.md`, `docs/team/{MEMBER-CONTRIBUTION-EVIDENCE.md,TEAM-CAPABILITY-MATRIX.md}`, `docs/README.md`, `docs/audits/RECOVERY-2026-11-30.md`, `specs/016-explicit-terminal-consistency/**` | reconcile TerminalA wording, preserve historical author/SHA/results with dated addendum; no normative rule rewrite or taskDone inference |

[ĐỀ-XUẤT] File không tồn tại trước run phải ghi rõ new report; report paths có thể tạo đúng tên listed khi baseline chưa có. Không `.github`, migration/schema DDL, frontend locales/package, Figma/font, auth/course product, stats query rewrite, admin/log/PG pool hunks của PR103. Không widening bằng wildcard ngoài evidence/spec directories.

## Phases / synchronization

1. Fresh develop baseline, candidate6260d85 diff/hunk provenance, inventory từng DB đích read-only. Nếu invalid data cần repair: dừng riêng repair, không fabricate terminal/nắn outcome.
2. AI schema+graph strict TerminalA, update prompt/fixtures; gateway graph guard trước INSERT. Chọn lọc ý tưởng helper PR103 nhưng bỏ TerminalB/loose-shape/option-count semantics, không wholesale cherry-pick.
3. Publish lấy graph hiện hành sau case-row lock dùng cùng transaction; updateCaseNode đã lock case row nên serialize; re-read relevant status/root/mode fields, giữ lifecycle và D5/startAttempt ordering. Edit compatibility không bị thay bằng full invalid-draft lockout.
4. Runtime chosen edge phải hợp lệ cùng case/terminal coherence; invalid branch rollback toàn transaction. Statistics hiện có terminal filter giữ nguyên; thêm proof count/denominator/history.
5. FE analyzer/form derives terminal bằng options nhất quán, reuse issue categories; browser editor→save→reload→publish→player→review→statistics trên realfixture tại approved frames, không invented payload/UI design.
6. Compose RCV02 graph correction trước RCV01 source-guard integration; **không hai writer cùng file**. RCV03 H3 chỉ compose sau đóng writer của worktree đó; preserve graph H change riêng và rerun whole suite trên same revision. RCV01 G6 vẫn pending đến dependency closed và re-Analyze14.
7. QG1 full affected service checks, real PG readiness/no silent skip; QG2 independent sameSHA; QG3 4widths/VIEN/relevantstates/3–4reviewrounds, QG4 ENrelease0 + no open mandatoryfailure. Existing global l10n failure không waive. QG5 PRHEADCI/manual, QG6 CodeOwner/PO merge riêng, QG7 mergeddevelop retest trước JiraDone.

## Complexity Tracking

[DỮ-KIỆN] Không stack/DDL exception; reuse existing validators/modules; responsibilities không đổi. Main risks: wire/schema vs persistedflag drift, corrupt-data runtime bypass, publish/edit race, historic tests mã hóa TerminalB, shared files với RCV01/03. Tests/data-model/contracts/quickstart map cụ thể; không coi regression mock pass là live generation acceptance.
