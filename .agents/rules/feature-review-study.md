---
description: Rules for the Review Study learning mode in EduBranch-AI.
trigger: model_decision
---

# Feature Rules: Review Study Learning Mode

## Scope
Backend Gateway (NestJS `backend/`) — `review-study/` module.
Frontend — `pages/review-study/ReviewStudyPage.tsx` and `pages/feedback/ReviewFeedbackPage.tsx`.

## Included
- Lecturer Manual Draft authoring in MVP (`D-07 -> A`, PO 2026-12-02): `POST /api/v1/cases` (`learning_mode = 'REVIEW_STUDY'`, `root_node_id = NULL`, archived course `409`, `0` `CASE_GENERATED` audit rows) and `PUT /api/v1/cases/:id` editing `context_text` / `problem_text`; advancing `DRAFT -> REVIEWED -> APPROVED -> PUBLISHED` requires non-empty `context_text` & `problem_text`
- Student accesses a `PUBLISHED` case with `learning_mode = 'REVIEW_STUDY'`
- Case presents `context_text` (case context/data) and `problem_text` (problem/question to analyze)
- Student submits their proposed solution and reasoning:
  - `student_analysis` (optional/nullable TEXT — `D4-13 -> A`, PO 2026-12-02; blank normalized to `NULL`)
  - `proposed_solution` (NOT NULL TEXT)
  - `reasoning_text` (NOT NULL TEXT)
- **ReviewStudy D5 Publish Lock (`ReviewStudy D5 -> A`, PO 2026-12-02)**: Once at least one row exists in `review_study_submissions`, transitioning `PUBLISHED -> DRAFT` MUST be blocked with `409 Conflict`. Both `ReviewStudyService.submit` and `CaseService.updateCaseStatus` acquire `SELECT ... FROM cases WHERE id = $1 FOR UPDATE` inside an explicit PostgreSQL transaction to prevent interleaving.
- Exactly one submission per student per Review Study case (`UNIQUE(student_id, case_id)`)
- System accepts several reasonable solutions and reasoning — does NOT determine a single correct answer
- Submission triggers optional AI Reasoning / Challenge Support (target: `review_submission_id` on Dedicated Challenge Page per `OPD-005 -> A`)
- Lecturer reviews submission and provides feedback (`lecturer_feedback`)
- Forward-only submission lifecycle: `SUBMITTED` → `REVIEWED` (after lecturer feedback) → `REFLECTED` (after student reflection)
- Student Feedback & Reflection view (`06.3`, `ReviewFeedbackPage.tsx`): must bind authorized submission `caseId`, route `:caseId`, owner identity, and `INV-01` (`PUBLISHED`) before rendering E5 feedback or E4 reflection form, and invalidate stale state on route/user change.

## Excluded
- AI-generated `REVIEW_STUDY` drafts (`D-07 -> A`, PO 2026-12-02): **Post-MVP (`DEFERRED / NOT PASS` in MVP)**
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
