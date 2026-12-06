# Implementation Plan, Data Model V12, Contracts & Tasks: `SLICE-05 / Spec 023` (`Case Versioning`)

**Branch**: `feature/case-versioning` | **Migration**: `backend/migrations/V12__case_versioning_lineage.sql` | **Spec**: [spec.md](spec.md)

## 1. Migration `V12` Design (`ADR-003 §2.6`)
- `ALTER TABLE cases ADD COLUMN IF NOT EXISTS case_group_id UUID, ADD COLUMN IF NOT EXISTS parent_case_id UUID REFERENCES cases(id) ON DELETE SET NULL;`
- `UPDATE cases SET case_group_id = id WHERE case_group_id IS NULL;`
- `ALTER TABLE cases ALTER COLUMN case_group_id SET NOT NULL;`
- `CREATE UNIQUE INDEX IF NOT EXISTS uq_cases_group_version ON cases (case_group_id, version);`
- `CREATE INDEX IF NOT EXISTS idx_cases_course_group_status ON cases (course_id, case_group_id, status, version DESC);`
- **Bảo toàn tuyệt đối 4 trạng thái**: Không thay đổi `CHECK (status IN ('DRAFT','REVIEWED','APPROVED','PUBLISHED'))`.

## 2. Source Code File Allowlist (Proposed for `G7` Approval)
```text
backend/migrations/V12__case_versioning_lineage.sql                      [NEW]
docs/database/DATA-MODEL.md                                              [MODIFY]
docs/architecture/ADR-003-FULL-COMPLETION-EXTENSIONS.md                  [MODIFY — mark §2.6 APPROVED on G7]
.agents/rules/feature-case-review.md                                     [MODIFY — sync OPT-D D1–D4]
.agents/rules/feature-review-study.md                                    [MODIFY — sync C6 case_group_id rule]
backend/src/modules/case/case.controller.ts                              [MODIFY — POST :id/versions & GET :id/versions]
backend/src/modules/case/case.service.ts                                 [MODIFY — deep clone DAG/Review version + student routing]
backend/src/modules/case/case.service.spec.ts                            [MODIFY — versioning & routing unit tests]
backend/src/modules/review-study/review-study.service.ts                 [MODIFY — C6 1 submission per student per case_group_id]
backend/src/modules/review-study/review-study.service.spec.ts            [MODIFY]
backend/test/migration.integration.e2e-spec.ts                           [MODIFY — V12 verification]
backend/test/case-versioning.integration.e2e-spec.ts                     [NEW — PG16 E2E for D1–D4 & C6]
frontend/src/types/index.ts                                              [MODIFY — caseGroupId, parentCaseId, CaseVersionSummary]
frontend/src/services/mappers/case.ts                                    [MODIFY]
frontend/src/services/caseService.ts                                     [MODIFY — createNewVersion & getCaseVersions]
frontend/src/components/cases/CaseGovernanceBar.tsx                      [MODIFY — FE-A04 REVIEWED->DRAFT button + Create New Version button]
frontend/src/pages/cases/CaseReviewPage.tsx                              [MODIFY — Version badge/switcher/history + RUN-04 icon aria-label]
frontend/src/pages/cases/CasesPage.tsx                                   [MODIFY — group/version badge display for Lecturer]
frontend/src/locales/vi.json                                             [MODIFY]
frontend/src/locales/en.json                                             [MODIFY]
docs/l10n/shared-copy-review.md                                          [MODIFY — PROPOSED keys]
```
