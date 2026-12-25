---
description: Rules for the Review Study learning mode in EduBranch-AI.
trigger: model_decision
---

# Feature Rules: Review Study Learning Mode

## Scope
Backend Gateway (NestJS `backend/`) — `case/` and `review-study/` modules.
Internal AI Service (FastAPI `ai-service/`) — `generation/` package (`learning_mode = "REVIEW_STUDY"`).
Frontend — `pages/cases/AiStudioPage.tsx` (`OptionCard B` AI + `OptionCard C` Manual), `pages/review-study/ReviewStudyPage.tsx`, and `pages/feedback/ReviewFeedbackPage.tsx`.

## Included
- **Dual Draft Authoring (`OPT-D C7`, `T5`, `DEC-01 -> A`, `ADR-003 §2.3`, PO 2026-12-06; extends `D-07 -> A`)**:
  - **AI-Generated `REVIEW_STUDY` Drafts (`OptionCard B` on `07.6`)**: `POST /api/v1/cases/generate` with `learningMode = 'REVIEW_STUDY'` and `>= 1` `COMPLETED` course material (`chunk_count > 0`), retrieving `<sources>`-bounded chunks, validating `ReviewCaseGenerationOutput` (`title`, `description`, `context_text`, `problem_text`, `source_chunks` subset check, strict Zero-Grading & Non-Solution guardrails), and persisting in `DRAFT` (`root_node_id = NULL`, `0` tree nodes) coordinated by PostgreSQL `case_generation_requests` (`T1`).
  - **Lecturer Manual Draft Authoring (`OptionCard C` on `07.6`, `D-07 -> A`)**: `POST /api/v1/cases` (`learning_mode = 'REVIEW_STUDY'`, `root_node_id = NULL`, archived course `409`, `0` `CASE_GENERATED` audit rows) and `PUT /api/v1/cases/:id` editing `context_text` / `problem_text`; advancing `DRAFT -> REVIEWED -> APPROVED -> PUBLISHED` requires non-empty `context_text` & `problem_text`.
- Student accesses a `PUBLISHED` case with `learning_mode = 'REVIEW_STUDY'`
- Case presents `context_text` (case context/data) and `problem_text` (problem/question to analyze)
- Student submits their proposed solution and reasoning:
  - `student_analysis` (optional/nullable TEXT — `D4-13 -> A`, PO 2026-12-02; blank normalized to `NULL`)
  - `proposed_solution` (NOT NULL TEXT)
  - `reasoning_text` (NOT NULL TEXT)
- **ReviewStudy D5 Publish Lock (`ReviewStudy D5 -> A`, PO 2026-12-02)**: Once at least one row exists in `review_study_submissions`, transitioning `PUBLISHED -> DRAFT` MUST be blocked with `409 Conflict` (revisions go through `POST /api/v1/cases/:id/versions` per Spec 023 `OPT-D D1`). Both `ReviewStudyService.submit` and `CaseService.updateCaseStatus` acquire `SELECT ... FROM cases WHERE id = $1 FOR UPDATE` inside an explicit PostgreSQL transaction to prevent interleaving.
- **Root-Case Submission Uniqueness (`OPT-D C6`, Spec 023, PO 2026-12-06)**: Exactly **one submission per student per root case (`cases.case_group_id`)** across all versions (`UNIQUE(student_id, case_id)` in SQL plus transactional lock over `WHERE case_group_id = $1 FOR UPDATE` in `ReviewStudyService.submit` returning `409 ALREADY_SUBMITTED_IN_CASE_GROUP` if the student already submitted on an earlier version; publishing `v2` never opens a second submission slot for `v1` submitters, while new students route to `v2`).
- System accepts several reasonable solutions and reasoning — does NOT determine a single correct answer
- After submission, students can open Challenge Support in a dialog targeting `review_submission_id`. See [MVP register](../../docs/mvp-scope/MVP-FIGMA-REGISTER.md).
- Lecturer reviews submission and provides feedback (`lecturer_feedback`)
- Forward-only submission lifecycle: `SUBMITTED` → `REVIEWED` (after lecturer feedback) → `REFLECTED` (after student reflection)
- Student Feedback & Reflection view (`06.3`, `ReviewFeedbackPage.tsx`): must bind authorized submission `caseId`, route `:caseId`, owner identity, and `INV-01` (`PUBLISHED`) before rendering E5 feedback or E4 reflection form, and invalidate stale state on route/user change.

## Excluded
- Pre-written sample student solutions or model answers inside AI-generated `context_text` / `problem_text` (strictly forbidden)
- Decision tree navigation or branching nodes (Review Study does not use `case_nodes` / `case_options`)
- Automated grading or scoring of solutions/reasoning
- Automatic correctness determination
- Multi-student collaborative editing

## Service Owner
Backend Gateway: submission persistence, uniqueness enforcement, lifecycle transitions.
Frontend: Review Study workspace UI (context viewer, solution/reasoning forms, feedback/reflection viewer).

## Constraints
- Case must have `status = 'PUBLISHED'` and `learning_mode = 'REVIEW_STUDY'`
- `student_id` is always derived from JWT
- `proposed_solution` and `reasoning_text` must meet minimum length validation (min 10 chars)
- AI never grades or decides correctness
