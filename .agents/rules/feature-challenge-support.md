---
description: Rules for AI Reasoning / Challenge Support in EduBranch-AI.
trigger: model_decision
---

# Feature Rules: AI Reasoning / Challenge Support

## Scope
FastAPI `ai-service/` — `challenge_support/` package (`/internal/v1/challenge-support/generate`).
Backend Gateway (NestJS `backend/`) — `challenge-support/` module (session + message persistence).
Frontend — `pages/challenge/ChallengeSupportPage.tsx` (Dedicated Challenge Page `/student/cases/:caseId/challenge/:sessionId` per `OPD-005 -> A`, PO 2026-12-02; modal frames `05.5`/`05.6` remain `HOLD`).

## Included
- Supports **both** learning modes: probes `student_reasoning` (`reasoning_id` for `BRANCHING_STUDY`) or `proposed_solution`/`reasoning_text` in `review_study_submissions` (`review_submission_id` for `REVIEW_STUDY`)
- Dedicated Challenge Page (`OPD-005 -> A`, PO 2026-12-02) for both learning modes with `session.caseId === route.caseId` binding, mode-aware context summary, and mode-aware Back navigation (`05.4` vs `06.2`); Round 2 completion banner shown only when `currentRound >= 2`
- Course-scoped RAG retrieval: AI service retrieves ONLY `COMPLETED` `document_chunks` filtered by `course_id` (`VectorRetriever`); empty course material (`0` chunks) degrades gracefully with empty `retrieved_context`
- AI receives case context + student reasoning + course-scoped chunks wrapped inside neutralized untrusted boundary tags (`<sources>`, `<case_context>`, `<student_submission>`, `<previous_exchange>`)
- Calls unified `BaseLLMProvider.generate_text(...)` contract (never legacy `.generate()`)
- AI generates ONE targeted, contextual challenge/counter-question (Round 1) probing assumptions and trade-offs
- Student may optionally respond/clarify (Round 2) or skip/complete early (`POST .../complete`)
- AI generates one final follow-up question if Round 2 is triggered
- After Round 2 — no further rounds; session is marked `is_completed = TRUE`
- Session and all messages are persisted (`challenge_support_sessions`, `challenge_messages`)
- Exactly one target per session: `reasoning_id` XOR `review_submission_id` (`chk_challenge_one_target`, HTTP `400`/`422` when `0` or `2` targets)

## Excluded
- **GRADING** — AI must NEVER assign academic grades, scores, or numerical ratings
- **PASS/FAIL determination** — AI must NEVER decide if a student is correct or incorrect
- **Academic integrity judgments** — out of scope for AI
- Open-ended chatbot conversation — fixed 1–2 round structure only, hard-capped
- Student-to-student debate — not in scope
- **Debate platform framing** — this is a support function embedded in the student's learning flow, not a standalone debate mode or independent platform

## Service Owner
FastAPI: counter-question generation (`challenge_support/`).
Backend Gateway: `challenge_support_sessions` + `challenge_messages` persistence, round enforcement.

## Constraints
- **MAXIMUM 2 ROUNDS — enforced at both backend and AI service** (`CHECK (current_round >= 0 AND current_round <= 2)`)
- **Post-LLM zero-grading & single-question guard**: AI service validates generated output before returning (`validate_counter_question`), rejecting empty output, grading/scoring/pass-fail judgments, direct answer leakage, and multi-question output with HTTP `503 CHALLENGE_OUTPUT_REJECTED` (no silent `?` append)
- Gateway checks ownership, `caseId` + `learning_mode` consistency, and `INV-01` (`PUBLISHED`) before DB persistence; upstream AI failures return HTTP `502 AI_SERVICE_UNAVAILABLE` with zero partial DB writes
- Retrieved teaching-material context (if used) and all untrusted text inputs must be sanitized and isolated inside `<sources>`, `<case_context>`, `<student_submission>`, `<previous_exchange>` boundaries
- Session is completed after Round 2 — backend must enforce this at the data layer, not only in the UI

## Testing Expectations
- Test `create_autospec(BaseLLMProvider, instance=True)` (never unspecced mocks)
- Test that `current_round` cannot exceed 2 and concurrent Round 2 / reply-vs-complete races yield `409`
- Test that completed sessions reject new messages
- Test that `chk_challenge_one_target` is enforced (exactly one of `reasoning_id` / `review_submission_id`)
- Test course-scoped PG16 chunk isolation and zero-grading / prompt-injection rejection (`503`) without blocking valid numeric questions
