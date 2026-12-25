# Reviewer Requirements & Contract Quality Checklist: RCV-04 — Review Study & AI Challenge Support

**Purpose**: Reviewer-owned unit test for requirement completeness, contract clarity, security isolation, and boundary consistency (`QG2` / `QG3` / `QG4`). Per `/speckit-checklist`, items stay unchecked (`[ ]`) at `G4` for independent review sign-off.
**Created**: `2026-12-02`
**Feature**: [spec.md](../spec.md) · [plan.md](../plan.md) · [contracts/review-study-challenge.md](../contracts/review-study-challenge.md)

## Lecturer `REVIEW_STUDY` Authoring & Lifecycle (`D-07 → A`, `ReviewStudy D5 → A`)

- [ ] CHK001 Are exact DTO constraints (`courseId` UUID, `learningMode === "REVIEW_STUDY"`, `title` trimmed `1..500`, `description <= 5000`, `contextText <= 20000`, `problemText <= 20000`) and HTTP status codes (`201/400/401/403/404/409`) specified identically across [spec.md](../spec.md) `FR-001` and [contracts/review-study-challenge.md](../contracts/review-study-challenge.md) `§1.1`?
- [ ] CHK002 Does the specification explicitly document the approved MVP scope deviation (`D-07 → A`: AI-generated `REVIEW_STUDY` deferred to Post-MVP, `OptionCard B` kept `disabled`) and prohibit marking deferred AI-generation ACs as `PASS`?
- [ ] CHK003 Are `PUT /api/v1/cases/:id` (`UpdateCaseDto`) compatibility requirements with `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })` specified for both `REVIEW_STUDY` (`contextText`/`problemText`, rejecting `nodes`) and legacy `BRANCHING_STUDY` (`nodes`, rejecting `contextText`/`problemText`)?
- [ ] CHK004 Does [spec.md](../spec.md) `FR-003` clearly require non-empty trimmed `context_text` and `problem_text` before advancing a `REVIEW_STUDY` case to `REVIEWED`, `APPROVED`, or `PUBLISHED` (`400 Bad Request` otherwise)?
- [ ] CHK005 Is the `SELECT ... FROM cases WHERE id = $1 FOR UPDATE` lock acquisition order specified identically in both `ReviewStudyService.submit` (`FR-004`) and `CaseService.updateCaseStatus` (`FR-003`) to prevent deadlock and `submit`-vs-`PUBLISHED → DRAFT` race conditions (`INV-01`)?
- [ ] CHK006 Is the `V7` `audit_events.event_type` `CHECK` constraint respected (`0` SQL migrations, no bogus `CASE_GENERATED` emitted on manual creation, `CASE_STATUS_CHANGED` preserved on lifecycle transitions)?

## Student `REVIEW_STUDY` Workspace, Badges & Navigation (`D4-13 → A`)

- [ ] CHK007 Are field rules for `POST /api/v1/cases/:caseId/review-study/submit` (`studentAnalysis` optional `<= 3000` normalized to `NULL` when blank per `D4-13 → A`; `proposedSolution` and `reasoningText` required `10..3000` trimmed; single submission `UNIQUE(student_id, case_id)` → `409`) consistent across [spec.md](../spec.md), [data-model.md](../data-model.md), and [contracts/review-study-challenge.md](../contracts/review-study-challenge.md)?
- [ ] CHK008 Are all three `submissionStatus` states (`SUBMITTED` → `"submitted"`, `REVIEWED` → `"reviewed"`, `REFLECTED` → `"reflected"`) explicitly mapped to `SubmissionBadge` props and `APPROVED` L10N keys on `ReviewStudyPage` (`06.2`)?
- [ ] CHK009 Does the specification define both the bottom `ActionBar` feedback CTA and the `ShellTitleContext` / `resolveShellNav` sidebar unlock (`to: null` on `06.1` before submit; active route `/student/cases/:caseId/review-study/:submissionId/feedback` on `06.2` after submit)?
- [ ] CHK010 Is the raw-key defect at `CaseReviewPage.tsx:727` (`caseReview.review.answerAnalysis`) explicitly addressed using `APPROVED` `g3.editor.submitAnalysis`, `g3.editor.submitSolution`, and `g3.editor.submitReasoning`?

## Dual-Mode AI Challenge Support, XOR & Dedicated Page (`OPD-005 → A`)

- [ ] CHK011 Is the P0 `BaseLLMProvider` contract fix (`provider.generate_text(prompt=..., system_prompt=..., temperature=0.7, max_tokens=300)`) paired with a mandatory `create_autospec(BaseLLMProvider, instance=True)` unit-test requirement (`FR-007`)?
- [ ] CHK012 Is the XOR invariant (`reasoningId` XOR `reviewSubmissionId` — rejecting `0` or `2` targets) enforced across all four layers: Frontend service, NestJS `CreateSessionDto` (`400`), FastAPI `ChallengeRequest` `@model_validator` (`422`), and PostgreSQL `chk_challenge_one_target`?
- [ ] CHK013 Is the security check ordering in `ChallengeSupportService` (`404` target missing → `403` `student_id` ownership → `400` `caseId` & `learning_mode` match → `403` `cases.status === 'PUBLISHED'` `INV-01` → `400` non-empty text) unambiguously specified so cross-student existence/status cannot leak?
- [ ] CHK014 Are the 2-round hard cap (`409 MAX_ROUNDS_REACHED` on round 3 and concurrent replies via `WHERE id = $1 AND current_round = 1 AND is_completed = FALSE`), early completion (`POST .../complete` at `current_round = 1`), and `23505` concurrent session-creation handling completely specified?
- [ ] CHK015 Does `OPD-005 → A` specify that both `BranchingReviewPage` (`05.4`) and `ReviewStudyPage` (`06.2`) navigate to `/student/cases/:caseId/challenge/:sessionId`, validate `session.caseId === routeCaseId`, render mode-appropriate sidebar navigation, and keep modal frames `05.5`/`05.6` in `HOLD`?

## AI Context Isolation, Prompt Injection, Failure Semantics & Governance

- [ ] CHK016 Does `FR-009` strictly derive `course_id` and `case_context` from PostgreSQL on the Gateway (never from client input) and restrict `VectorRetriever` to `COMPLETED` materials within `cases.course_id` (`0` cross-course leakage, `0` external search/tools)?
- [ ] CHK017 Are the two distinct retrieval states clearly separated: (a) course has `0` ready materials or `0` matching chunks → proceed cleanly with `retrieved_context = ""` grounded on `case_context`, versus (b) retrieval/DB/embedding/provider throws an error → fail closed (`503` internal → `502 AI_SERVICE_UNAVAILABLE` at Gateway) **before** opening any DB write transaction (`0` partial session/message rows)?
- [ ] CHK018 Are untrusted delimiter neutralization (`<sources>`, `<case_context>`, `<student_submission>`, `<previous_exchange>`) and the post-LLM zero-grading/no-answer guard (terminal 503 for rejected output and at most 3 transient provider attempts) explicitly specified and paired with adversarial test cases?
- [ ] CHK019 Does the plan preserve `RCV-01 DEC-01 A`, `RCV-02 Terminal A`, `RCV-03 OPD-001 A`, `CI-PROP-2`, `0` SQL migrations, `L10N-B` (`2047/2047 APPROVED` keys), and member attribution rules (distinguishing Jira Assignee vs Git Author)?
- [ ] CHK020 Does the verification plan require separate, non-conflated evidence across unit/mocked tests, real PostgreSQL 16 HTTP E2E (including concurrent race), Playwright `4` widths × `VI/EN` × `3` rounds (PNGs stored outside Git), and zero-mock Live Gemini `QA-015` for both `BRANCHING_STUDY` and `REVIEW_STUDY`?

- [ ] CHK021 Does the implementation use the PO-approved DS extension for selected-C, the 06.2 CTAs, and dedicated Challenge while preserving HOLD frames, UI tokens and L10N, and record Figma sync in RCV-05?
- [ ] CHK022 Do T012/T020/T021 verify 06.3 on an owned matching submission, owned wrong case, wrong owner, unpublished route/target, and stale navigation, with no wrong-case feedback or reflection?
- [ ] CHK023 Do tests force both D5 lock orders, reply vs complete and one immutable reflection under concurrency?
- [ ] CHK024 Do legacy Branching reasoning, numeric questions and rejected grading/no-answer outputs enter via normal product routes?
