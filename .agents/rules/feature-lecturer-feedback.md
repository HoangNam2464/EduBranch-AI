---
description: Rules for Lecturer Feedback / Open Review in EduBranch-AI.
trigger: model_decision
---

# Feature Rules: Lecturer Feedback & Review

## Scope
Backend Gateway (NestJS `backend/`) — `lecturer-feedback/` module (`BE-026`).
Frontend — `pages/feedback/` (`/lecturer/feedback`, `/lecturer/feedback/:submissionId`, `/lecturer/cases/:caseId/feedback` [route convention `OPEN PO DECISION`], and student view `ReviewFeedbackPage.tsx`).

## Included
- Lecturer inspects student work across both learning modes (both from the global feedback queue `/lecturer/feedback` and scoped to a specific case `/lecturer/cases/:caseId/feedback` or `?caseId=...` per `OPT-D E2`):
  - Branching Study: student attempt path, terminal outcome, submitted reasoning, and reflection
  - Review Study: student proposed solution, reasoning, optional analysis, and reflection
- **AI Qualitative Feedback Draft Assist (`OPT-D #8, C8`, `ADR-003 §2.3`)**:
  - Lecturer may optionally click *Suggest qualitative draft with AI* (`POST /api/v1/lecturer-feedback/suggest` → internal `POST /internal/v1/feedback-assist/suggest`; timeout ladder `FE 40s > BE 30s > AI 22s`).
  - Student work is wrapped inside untrusted `<student_work>...</student_work>` tags; Pydantic v2 Zero-Grading validation rejects any numeric score, percentage, letter grade, or pass/fail judgment.
  - Returns `{ suggestedText }` ONLY into the lecturer's composer textarea — **never inserts or updates `lecturer_feedback`** until the lecturer reviews/edits and explicitly submits via `POST /api/v1/lecturer-feedback`.
- Lecturer authors and submits qualitative feedback (`feedback_text`)
- Persisted to `lecturer_feedback` table:
  - Supports exactly one target: `branching_attempt_id` XOR `review_submission_id` (`chk_feedback_one_target`)
  - `lecturer_id` set from JWT
- Submitting feedback on Review Study advances `review_study_submissions.submission_status` from `SUBMITTED` to `REVIEWED`
- Student can view lecturer feedback (including authoring `lecturerName`) on both completed Branching Study attempts (`05.4`, `05.8`, `05.9` per `OPT-D C5 / BE-A02`) and Review Study submissions (`06.3`)

## Excluded
- AI-generated grading or automatic score calculation
- Automatic pass/fail determinations
- LMS gradebook synchronization in MVP

## Service Owner
Backend Gateway: feedback persistence, role authorization (LECTURER only), lifecycle state transitions.
Frontend: Lecturer Feedback dashboard & editor UI.

## Constraints
- Only authenticated users with role `LECTURER` can create or edit feedback
- Lecturer must be the owner of the course to which the case belongs
- `feedback_text` is required (NOT NULL) and sanitized
- One target per feedback row enforced at database level (`chk_feedback_one_target`)
