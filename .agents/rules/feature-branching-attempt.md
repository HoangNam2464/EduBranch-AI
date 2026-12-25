---
description: Rules for the Branching Case Player, 3-Phase Branching Study flow, and branching attempt/retry model in EduBranch-AI.
trigger: model_decision
---

# Feature Rules: Branching Case Player & Branching Attempt Model

## Scope
Backend Gateway (NestJS `backend/`) — `branching-attempt/` module.
Frontend — `pages/branching/BranchingCasePlayerPage.tsx` (Phase 1: Experience) and `pages/branching/BranchingReviewPage.tsx` (Phase 2: REVIEW).

## Included (3-Phase Branching Study Flow)
- **Phase 1: Experience (`/student/cases/:caseId/branching-play`)**:
  - Student loads a `PUBLISHED` case with `learning_mode = 'BRANCHING_STUDY'` (`GET /cases/:id` includes `course_name` & `course_code` for `UI-DC-01` direct-link access without firing an extra `/courses/:id` request).
  - Student reads the current situation (`CaseNode`) and its available `CaseOption` choices in a focused prose layout (**2-column layout at `>= 1024px`, 1-column layout `< 1024px`** per `OPT-D C2`; NO ReactFlow graph on student screens).
  - **Confirm-Before-Advance (`OPT-D C1`)**: Student clicks an option to select/highlight it (`selectedOptionId`), then clicks the explicit `Confirm choice & see what happens next` (`Xác nhận phương án & Xem diễn biến tiếp theo`) button to commit the step. The system records `selected_option_id` (`student_reasoning` placeholder with `reasoning_text = NULL`) and advances `current_node_id` to `option.next_node_id` — **NO reasoning input and NO consequence text mid-flow**.
  - When reaching a terminal node (`is_terminal = TRUE`), the system records `outcome_node_id`, `is_completed = TRUE`, displays the Terminal Outcome Card, and enables `Proceed to Review & Analysis`.
- **Phase 2: REVIEW (`/student/cases/:caseId/attempt/:attemptId/review`)**:
  - Reveals the full decision journey in vertical chronological cards, displaying the lecturer-authored `consequence` for each chosen option, pivotal-decision badges (`case_nodes.is_pivotal`), retrospective reasoning input (`student_reasoning.reasoning_text`, valid when `reasoningText.trim().length >= 1` up to `2000` chars per `OPT-D C3, D6`), optional AI Reasoning / Challenge Support (max 2 rounds per node), and lecturer qualitative feedback (`lecturerFeedback`) once authored (`OPT-D C5 / BE-A02`).
  - Once `branching_attempts.reflection_status = 'SUBMITTED'`, retrospective reasoning is locked against further edits (`409 REASONING_LOCKED_AFTER_REFLECTION`, `BE-A09`).
- **Phase 3: Reflection & Retry (`/student/cases/:caseId/attempt/:attemptId/reflect`)**:
  - Submitting reflection (`POST /branching-attempts/:id/reflection`) verifies that every traversed decision step with `is_pivotal = TRUE` has non-empty trimmed `reasoning_text` (`400 PIVOTAL_REASONING_REQUIRED`, `OPT-D C3`), then sets `reflection_status = 'SUBMITTED'`.
  - Student can inspect lecturer qualitative feedback (`C5`) on Journey Review (`05.4`), Reflection (`05.8`), and Attempt History (`05.9`).
  - Student may retry when `cases.max_attempts IS NULL` or existing attempts `< max_attempts`: a retry creates a NEW `branching_attempts` row with `attempt_number = previous + 1` (`UNIQUE(student_id, case_id, attempt_number)`). If `max_attempts IS NOT NULL` and existing attempts `>= max_attempts`, starting a new attempt returns `409 MAX_ATTEMPTS_REACHED` (`OPT-D C4`), while preserving `100%` of historical attempts (even if `max_attempts` was lowered after earlier attempts).

## Excluded
- Student modifying the case or its content (nodes/options/consequences are lecturer-owned)
- Revealing consequence text or requiring reasoning text mid-flow during Phase 1
- Rendering ReactFlow graphs on student screens
- Skipping nodes or options
- Real-time multi-student interaction in the same attempt
- **No Comparison Engine**: no automated semantic diffs, ranking, or auto-comparison across attempts
- **No Attempt Scoring**: no scoring columns on `branching_attempts`, no grading of the path taken

## Service Owner
Backend Gateway: attempt persistence, node traversal logic, retry/versioning.
Frontend: Branching Case Player UI (`BranchingCasePlayerPage.tsx`), REVIEW UI (`BranchingReviewPage.tsx`), and Reflection UI (`ReflectionPage.tsx`).

## Constraints
- Only `PUBLISHED` cases can be loaded (`INV-01`)
- `studentId` is always set from JWT — never trust a client-provided student ID
- Terminal node detection is based on `CaseNode.is_terminal`
- `reflection_status` defaults to `NOT_STARTED`, transitions to `SUBMITTED` only via the Reflection screen

## Testing Expectations
- Test that non-`PUBLISHED` cases return 403/404
- Test attempt creation and node progression without requiring reasoning text mid-flow
- Test terminal node detection and `outcome_node_id` recording
- Test that retry creates a new attempt row rather than mutating the previous one, and that `attempt_number` increments correctly
