---
description: Rules for lecturer case review, edit, and publication workflow in EduBranch-AI.
trigger: model_decision
---

# Feature Rules: Lecturer Review & Edit

## Scope
Backend Gateway (NestJS `backend/`) — `case/` module.
Frontend — `pages/cases/CaseReviewPage.tsx`.

## Included
- Lecturer sees generated case in `DRAFT` status
- For `BRANCHING_STUDY`: Lecturer inspects all nodes and options on a split ReactFlow tree canvas + Node Inspector panel (`docs/design/screens/P1-LECTURER-CORE.md §4` owns layout geometry)
- For `REVIEW_STUDY`: Lecturer inspects and edits the context/data and problem fields in a structured form editor (no ReactFlow canvas)
- Lecturer can edit case title, description, node situations, option text, consequence, and Review Study prompts
- Lifecycle transitions: `DRAFT → REVIEWED → APPROVED → PUBLISHED` (with `REVIEWED → DRAFT` and `APPROVED → DRAFT` revert buttons on `CaseGovernanceBar.tsx`, `FE-A04`)
- Immutable Case Versioning (`v1, v2...`, `OPT-D #10 / D1–D4`, Spec 023, migration `V13`): `POST /api/v1/cases/:id/versions` deep-clones a `PUBLISHED` case (including remapped `case_nodes`/`case_options` UUIDs for `BRANCHING_STUDY` or `context_text`/`problem_text` for `REVIEW_STUDY`) into a new `DRAFT` record with `version = MAX(version) + 1`, shared `case_group_id`, and `parent_case_id = :id`; `GET /api/v1/cases/:id/versions` exposes version history and per-version student activity counts to the owning Lecturer and Admin
- Accessible icon controls (`RUN-04`): every icon-only action on `03.4` (`CaseReviewPage.tsx`) carries an explicit localized `aria-label`

## Excluded
- Real-time collaboration editing — out of scope
- AI auto-regeneration of specific nodes without lecturer request — out of scope
- Automatic approval — human-in-the-loop is mandatory

## Service Owner
Backend Gateway (NestJS) — enforces lifecycle transitions
Frontend — `pages/cases/CaseReviewPage.tsx` (ReactFlow decision tree visualization for Branching Study and form editor for Review Study)

## Constraints
- **STUDENTS MUST NEVER SEE CASES THAT ARE NOT PUBLISHED** (`INV-01`)
- This check must be at the repository query level
- **Strict 4-State Lifecycle (`FND §4`, `OPT-D D3`)**: `cases.status` uses only `DRAFT`, `REVIEWED`, `APPROVED`, `PUBLISHED` (`0` 5th status).
- Reverting an unpublished `REVIEWED` or `APPROVED` draft to `DRAFT` is allowed for further editing (`FE-A04`).
- **Post-publication edits & Case Versioning (`OPT-D #10 / D1–D5`, Spec 023, superseding `OPD-007` Post-MVP deferral)**:
  - A `PUBLISHED` case with `>= 1` student `branching_attempts` or `review_study_submissions` is immutable (`PATCH /cases/:id/status` to `DRAFT` returns `409 Conflict`; `PUT /cases/:id` returns `403`). To revise it, the owning lecturer invokes `POST /api/v1/cases/:id/versions` to clone a new `DRAFT` version (`v2`, `v3`...), which advances independently through all 4 states (`409 UNPUBLISHED_VERSION_EXISTS` if an unpublished version already exists in the same `case_group_id`).
  - A `PUBLISHED` case with `0` student activity can still revert directly to `DRAFT` (`D5`) or be cloned into a new version.
  - **Student Version Routing (`D2, D4`)**: `GET /courses/:courseId/cases` (for `STUDENT`) and `GET /student/dashboard` return at most **1 `PUBLISHED` version per `case_group_id`** — preferring the `PUBLISHED` version where the student already has an attempt/submission, otherwise the highest `PUBLISHED` `version`. Direct `GET /cases/:id` continues serving any `PUBLISHED` version so historical `v1` attempts, Journey Review, feedback, Challenge Support, and reflections remain `100%` intact.

## Testing Expectations
- Status transition tests (valid and invalid transitions)
- Confirm student endpoint returns 404 for non-`PUBLISHED` cases
- Confirm lecturer can edit only their own courses' cases
