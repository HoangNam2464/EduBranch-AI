# Implementation Plan, Migration V14 & Allowlist: `SLICE-06 / Spec 024`

**Branch**: `feature/pedagogical-flows-ai-feedback` | **Migration**: `backend/migrations/V14__pivotal_nodes_and_attempt_limits.sql` | **Spec**: [spec.md](spec.md)

## 1. Migration `V14` DDL
```sql
ALTER TABLE case_nodes
    ADD COLUMN IF NOT EXISTS is_pivotal BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE cases
    ADD COLUMN IF NOT EXISTS max_attempts INTEGER NULL
        CHECK (max_attempts IS NULL OR max_attempts >= 1);
```

## 2. Source Code File Allowlist (`G7` Approved + Pre-Flight Test & Env Sync)
```text
backend/migrations/V14__pivotal_nodes_and_attempt_limits.sql             [NEW]
docs/database/DATA-MODEL.md                                              [MODIFY]
docs/architecture/ADR-003-FULL-COMPLETION-EXTENSIONS.md                  [MODIFY — sync §2.3 V14]
.agents/rules/feature-branching-attempt.md                               [MODIFY — sync C1..C5]
.agents/rules/feature-lecturer-feedback.md                               [MODIFY — sync C8]
.agents/rules/feature-reasoning.md                                       [MODIFY — sync C3 & BE-A09]
.env.example                                                             [MODIFY — optional AI_FEEDBACK_SUGGEST_MODEL]
docker-compose.yml                                                       [MODIFY — pass AI_FEEDBACK_SUGGEST_MODEL]
ai-service/app/main.py                                                   [MODIFY — mount feedback_assist router]
ai-service/app/core/config.py                                            [MODIFY — AI_FEEDBACK_SUGGEST_MODEL]
ai-service/app/providers/factory.py                                      [MODIFY — register feedback_suggest task scope]
ai-service/app/feedback_assist/__init__.py                               [NEW]
ai-service/app/feedback_assist/schemas.py                                [NEW — Zero-Grading validators]
ai-service/app/feedback_assist/service.py                                [NEW — qualitative feedback draft generation]
ai-service/app/feedback_assist/router.py                                 [NEW — POST /internal/v1/feedback-assist/suggest]
ai-service/app/challenge_support/assistant/service.py                    [MODIFY — AI-A05 context enrichment]
ai-service/tests/test_feedback_assist/test_feedback_suggest.py           [NEW]
backend/src/common/ai-client/ai-client.service.ts                        [MODIFY — suggestFeedback 30s timeout]
backend/src/common/ai-client/ai-client.service.spec.ts                   [MODIFY]
backend/src/modules/case/dto/update-case.dto.ts                          [MODIFY — maxAttempts]
backend/src/modules/case/dto/update-case-node.dto.ts                     [MODIFY — isPivotal]
backend/src/modules/case/case.service.ts                                 [MODIFY — maxAttempts, isPivotal, version clone copy, UI-DC-01 courseName on PUBLISHED]
backend/src/modules/case/case.service.spec.ts                            [MODIFY]
backend/src/modules/branching-attempt/dto/save-reasoning.dto.ts          [MODIFY — C3/D6 trimmed non-empty]
backend/src/modules/branching-attempt/branching-attempt.service.ts       [MODIFY — C3 pivotal check, C4 max_attempts, C5/BE-A02 feedback join, BE-A09 lock]
backend/src/modules/branching-attempt/branching-attempt.service.spec.ts  [MODIFY]
backend/src/modules/reasoning/reasoning.controller.ts                    [MODIFY — expose PUT /reasoning/:id for BE-A09]
backend/src/modules/reasoning/reasoning.controller.spec.ts               [MODIFY]
backend/src/modules/reasoning/reasoning.service.ts                       [MODIFY — BE-A09 lock after reflection SUBMITTED]
backend/src/modules/reasoning/reasoning.service.spec.ts                  [MODIFY]
backend/src/modules/review-study/review-study.service.ts                 [MODIFY — include lecturerName in feedback response]
backend/src/modules/review-study/review-study.service.spec.ts            [MODIFY]
backend/src/modules/lecturer-feedback/dto/suggest-feedback.dto.ts        [NEW]
backend/src/modules/lecturer-feedback/lecturer-feedback.controller.ts    [MODIFY — POST suggest]
backend/src/modules/lecturer-feedback/lecturer-feedback.controller.spec.ts [MODIFY]
backend/src/modules/lecturer-feedback/lecturer-feedback.service.ts       [MODIFY — suggestDraft]
backend/src/modules/lecturer-feedback/lecturer-feedback.service.spec.ts  [MODIFY]
backend/test/migration.integration.e2e-spec.ts                           [MODIFY — V14]
backend/test/learning-flow-http.integration.e2e-spec.ts                  [MODIFY — C3, C4, C5, C8, BE-A09 E2E]
frontend/src/types/index.ts                                              [MODIFY]
frontend/src/services/caseService.ts                                     [MODIFY — maxAttempts & isPivotal request types]
frontend/src/services/branchingAttemptService.ts                         [MODIFY — REASONING_MIN_LENGTH = 1 per C3/D6]
frontend/src/services/lecturerFeedbackService.ts                         [MODIFY — suggestFeedback 40s timeout]
frontend/src/services/lecturerFeedbackService.spec.ts                    [MODIFY]
frontend/src/services/mappers/branchingAttempt.ts                        [MODIFY — lecturerFeedback & isPivotal]
frontend/src/services/mappers/branchingAttempt.spec.ts                   [MODIFY]
frontend/src/services/mappers/case.ts                                    [MODIFY — maxAttempts, isPivotal, courseName]
frontend/src/services/mappers/case.spec.ts                               [MODIFY]
frontend/src/services/mappers/reviewStudy.ts                             [MODIFY — lecturerName]
frontend/src/services/mappers/reviewStudy.spec.ts                        [MODIFY]
frontend/src/pages/cases/CaseReviewPage.tsx                              [MODIFY — isPivotal toggle & maxAttempts input]
frontend/src/pages/cases/caseEdits.ts                                    [MODIFY — track & serialize isPivotal node edits]
frontend/src/pages/cases/caseEdits.spec.ts                               [MODIFY]
frontend/src/pages/branching/components/useStudentCase.ts                [MODIFY — UI-DC-01 avoid extra /courses/:id call when courseName present]
frontend/src/pages/branching/components/useStudentCase.spec.ts           [MODIFY]
frontend/src/pages/branching/BranchingCasePlayerPage.tsx                 [MODIFY — C1 confirm button, C2 2-col desktop, C4 maxAttempts cap]
frontend/src/pages/branching/BranchingReviewPage.tsx                     [MODIFY — C3 pivotal badge/requirement & C5 lecturer feedback card]
frontend/src/pages/branching/ReflectionPage.tsx                          [MODIFY — C5 lecturer feedback card & pivotal check]
frontend/src/pages/branching/StudentAttemptsHistoryPage.tsx              [MODIFY — C4 & C5 feedback indicator]
frontend/src/pages/feedback/LecturerFeedbackPage.tsx                     [MODIFY — E2 & Branching/Review suggest integration]
frontend/src/pages/feedback/lecturerFeedbackLogic.ts                     [MODIFY — QG3 Defect #2: Branching REVIEWED status & filter precedence]
frontend/src/pages/feedback/lecturerFeedbackLogic.spec.ts                [MODIFY]
frontend/src/pages/feedback/StudentSubmissionFeedbackPage.tsx            [MODIFY — C8 AI suggest button + R05-FA-M01 focus recovery]
frontend/src/pages/feedback/ReviewFeedbackPage.tsx                       [MODIFY — display lecturerName on 06.3]
frontend/src/pages/feedback/ReviewFeedbackPage.spec.ts                   [MODIFY]
frontend/src/locales/vi.json                                             [MODIFY]
frontend/src/locales/en.json                                             [MODIFY]
docs/l10n/shared-copy-review.md                                          [MODIFY — PROPOSED keys]
```
