# Tasks & Reviewer Checklist: `SLICE-05 / Spec 023` (`Case Versioning`)

> **Prerequisites**: `G0–G6` completed (`Analyze PASS`). **Requires explicit `G7 Authorization` (+ `ADR-003 §2.6`) before executing product code.**

## Reviewer Checklist (All `[ ]` reviewer-owned)
- [x] CHK001 — `V13` giữ nguyên 4 trạng thái `DRAFT → REVIEWED → APPROVED → PUBLISHED` không sinh thêm trạng thái thứ 5 (`D1–D4`)?
- [x] CHK002 — Nhân bản cây `BRANCHING_STUDY` ánh xạ lại toàn bộ `root_node_id` và `next_node_id` sang UUID mới mà không trỏ chéo về `v1`?
- [x] CHK003 — Ràng buộc `C6` chặn nộp bài `Review Study` lần 2 trong cùng `case_group_id` kể cả khi `v2` đã `PUBLISHED`?
- [x] CHK004 — `FE-A04` (nút `REVIEWED → DRAFT`) và `RUN-04` (`aria-label` nút icon `03.4`) đều có task triển khai và kiểm thử?

## Tasks (`T001`–`T008`)
- [x] T001 Create `backend/migrations/V13__case_versioning_lineage.sql` (`case_group_id`, `parent_case_id`, `uq_cases_group_version`) and sync `docs/database/DATA-MODEL.md`, `ADR-003 §2.6`, `.agents/rules/feature-case-review.md`, and `.agents/rules/feature-review-study.md`
- [x] T002 Implement transactional deep-clone `createCaseVersion` (`POST /api/v1/cases/:id/versions`), `listCaseVersions` (`GET /api/v1/cases/:id/versions`), and version-aware student case listing (`v1` for existing participants, latest `PUBLISHED` for new students) in `backend/src/modules/case/{case.controller.ts, case.service.ts, case.service.spec.ts}` AND `backend/src/modules/course/{course.service.ts, course.service.spec.ts}` (`getStudentDashboard`)
- [x] T003 [P] Enforce `C6` (`1` `Review Study` submission per student per `case_group_id`) with row-level locking in `backend/src/modules/review-study/{review-study.service.ts, review-study.service.spec.ts}`
- [x] T004 [P] Add `caseGroupId`, `parentCaseId`, `createNewVersion`, and `getCaseVersions` in `frontend/src/types/index.ts`, `frontend/src/services/mappers/{case.ts, case.spec.ts}`, and `frontend/src/services/{caseService.ts, caseService.spec.ts}`
- [x] T005 Add `REVIEWED → DRAFT` button (`FE-A04`) and *"Tạo phiên bản mới"* trigger on `frontend/src/components/cases/CaseGovernanceBar.tsx`
- [x] T006 Add version history selector/banner and `aria-label` fix (`RUN-04`) on `frontend/src/pages/cases/CaseReviewPage.tsx` and version pill on `frontend/src/pages/cases/CasesPage.tsx` (+ `vi.json`, `en.json`, `docs/l10n/shared-copy-review.md` `PROPOSED`)
- [x] T007 Extend `backend/test/migration.integration.e2e-spec.ts` for `V13` and create PG16 HTTP E2E suite `backend/test/case-versioning.integration.e2e-spec.ts` verifying `v1` in-progress continuity, new student `v2` routing (on both Course Cases & Student Desk), and `C6` cross-version `409`
- [x] T008 Run Backend `lint/build/unit/test:e2e`, Frontend `lint/test/build`, `l10n-approval-check.mjs --strict`, rebuild Docker, and hand off to `spec-independent-reviewer` (`QG2`) & Chrome `browser` QA (`QG3`)
