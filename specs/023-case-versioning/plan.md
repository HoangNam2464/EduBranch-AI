# Implementation Plan, Data Model V13, Contracts & Tasks: `SLICE-05 / Spec 023` (`Case Versioning`)

**Branch**: `feature/case-versioning` | **Migration**: `backend/migrations/V13__case_versioning_lineage.sql` | **Spec**: [spec.md](spec.md)

## 1. Migration `V13` Design (`ADR-003 §2.6`)
- `ALTER TABLE cases ADD COLUMN IF NOT EXISTS case_group_id UUID, ADD COLUMN IF NOT EXISTS parent_case_id UUID REFERENCES cases(id) ON DELETE SET NULL;`
- `UPDATE cases SET case_group_id = id WHERE case_group_id IS NULL;`
- `ALTER TABLE cases ALTER COLUMN case_group_id SET NOT NULL;`
- `CREATE UNIQUE INDEX IF NOT EXISTS uq_cases_group_version ON cases (case_group_id, version);`
- `CREATE INDEX IF NOT EXISTS idx_cases_course_group_status ON cases (course_id, case_group_id, status, version DESC);`
- **Bảo toàn tuyệt đối 4 trạng thái**: Không thay đổi `CHECK (status IN ('DRAFT','REVIEWED','APPROVED','PUBLISHED'))`.

## 2. Source Code File Allowlist (`G7` Approved + Pre-Flight Student Desk & Test Sync)
```text
backend/migrations/V13__case_versioning_lineage.sql                      [NEW]
docs/database/DATA-MODEL.md                                              [MODIFY]
docs/architecture/ADR-003-FULL-COMPLETION-EXTENSIONS.md                  [MODIFY — sync V13 reference]
.agents/rules/feature-case-review.md                                     [MODIFY — sync OPT-D D1–D4]
.agents/rules/feature-review-study.md                                    [MODIFY — sync C6 case_group_id rule]
backend/src/modules/case/case.controller.ts                              [MODIFY — POST :id/versions & GET :id/versions]
backend/src/modules/case/case.service.ts                                 [MODIFY — deep clone DAG/Review version + student routing + D1 v1 edit lock]
backend/src/modules/case/case.service.spec.ts                            [MODIFY — versioning & routing unit tests]
backend/src/modules/course/course.service.ts                             [MODIFY — Student Desk getStudentDashboard per-case_group_id version routing]
backend/src/modules/course/course.service.spec.ts                        [MODIFY — Student Desk version routing unit test]
backend/src/modules/review-study/review-study.service.ts                 [MODIFY — C6 1 submission per student per case_group_id]
backend/src/modules/review-study/review-study.service.spec.ts            [MODIFY]
backend/test/migration.integration.e2e-spec.ts                           [MODIFY — V13 verification]
backend/test/case-versioning.integration.e2e-spec.ts                     [NEW — PG16 E2E for D1–D4, Student Desk + Course routing & C6]
frontend/src/types/index.ts                                              [MODIFY — caseGroupId, parentCaseId, hasStudentActivity, CaseVersionSummary]
frontend/src/services/mappers/case.ts                                    [MODIFY]
frontend/src/services/mappers/case.spec.ts                               [MODIFY — mapper unit tests]
frontend/src/services/caseService.ts                                     [MODIFY — createNewVersion & getCaseVersions]
frontend/src/services/caseService.spec.ts                                [MODIFY — service unit tests]
frontend/src/components/cases/CaseGovernanceBar.tsx                      [MODIFY — FE-A04 REVIEWED->DRAFT button + Create New Version button]
frontend/src/pages/cases/CaseReviewPage.tsx                              [MODIFY — Version badge/switcher/history + RUN-04 icon aria-label]
frontend/src/pages/cases/CasesPage.tsx                                   [MODIFY — group/version badge display for Lecturer]
frontend/src/locales/vi.json                                             [MODIFY]
frontend/src/locales/en.json                                             [MODIFY]
docs/l10n/shared-copy-review.md                                          [MODIFY — PROPOSED keys]
```
