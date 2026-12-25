# EduBranch AI — Data Model

> **Terminal A — PO 2026-11-30, spec016 G1–G6/G7 approved.** Valid Branching Study graphs contain a root and at least one child, reachable explicit outcome nodes (`is_terminal = TRUE`, zero outgoing options), and 2–4 choices per decision. Every choice targets a node in the same case; NULL/omitted targets do not complete an attempt. SQL nullable columns remain unchanged for compatibility; no automatic legacy-data repair is authorized. This correction does not approve unrelated scope or claim merged/verified release status.

> **Document Class**: `[LIVING ARCHITECTURE / OPS SPEC]` — **SSOT for PostgreSQL Schema & Migrations** (`V1`–`V29` active: `28` business tables + `schema_migrations`, `0` legacy V1 tables, executed by Backend Gateway `MigrationRunner`)

---

## 0. Entity Relationship Overview

```mermaid
erDiagram
    USERS |o--o{ AUDIT_EVENTS : "actor_id"
    USERS |o--o{ SYSTEM_SETTINGS : "updated_by"
    USERS ||--o{ CASE_RUBRIC_EVALUATIONS : "evaluator_id"
    CASES ||--o{ CASE_RUBRIC_EVALUATIONS : "case_id"
    USERS ||--o{ NOTIFICATIONS : "user_id"
    CASES |o--o{ NOTIFICATIONS : "case_id"
    USERS ||--o{ NOTIFICATION_DELIVERIES : "user_id"
    CASES ||--o{ NOTIFICATION_DELIVERIES : "case_id"
    CASES ||--o{ CASE_SOURCE_SNAPSHOTS : "case_id"
    TEACHING_MATERIALS |o--o{ CASE_SOURCE_SNAPSHOTS : "material_id"
    SUBJECT_CATALOG ||--o{ SUBJECT_PROGRAMS : "subject_code"
    AUTH_RATE_WINDOWS
    USERS ||--o{ COURSES : "lecturer_id"
    USERS ||--o{ AUTH_SESSIONS : "user_id (V11)"
    USERS ||--o{ USER_OAUTH_ACCOUNTS : "user_id (V11)"
    USERS ||--o{ OAUTH_LINK_VERIFICATIONS : "user_id (V11)"
    USERS ||--o{ PASSWORD_RESET_TOKENS : "user_id (V11)"
    USERS ||--o{ COURSE_ENROLLMENTS : "student_id"
    COURSES ||--o{ COURSE_ENROLLMENTS : "course_id (V5)"
    COURSES ||--o{ TEACHING_MATERIALS : "course_id"
    TEACHING_MATERIALS ||--o{ DOCUMENT_CHUNKS : "material_id (V4 vector 768)"
    COURSES ||--o{ CASES : "course_id"
    USERS ||--o{ CASE_GENERATION_REQUESTS : "lecturer_id (V10)"
    COURSES ||--o{ CASE_GENERATION_REQUESTS : "course_id (V10)"
    CASES |o--o{ CASE_GENERATION_REQUESTS : "case_id (V10)"
    CASES ||--o{ CASE_NODES : "case_id (Branching)"
    CASE_NODES ||--o{ CASE_OPTIONS : "node_id / next_node_id"
    CASES ||--o{ BRANCHING_ATTEMPTS : "case_id"
    BRANCHING_ATTEMPTS ||--o{ STUDENT_REASONING : "attempt_id"
    CASES ||--o{ REVIEW_STUDY_SUBMISSIONS : "case_id"
    STUDENT_REASONING ||--o| CHALLENGE_SUPPORT_SESSIONS : "reasoning_id XOR"
    REVIEW_STUDY_SUBMISSIONS ||--o| CHALLENGE_SUPPORT_SESSIONS : "review_submission_id XOR"
    CHALLENGE_SUPPORT_SESSIONS ||--o{ CHALLENGE_MESSAGES : "session_id"
    BRANCHING_ATTEMPTS ||--o{ LECTURER_FEEDBACK : "branching_attempt_id XOR"
    REVIEW_STUDY_SUBMISSIONS ||--o{ LECTURER_FEEDBACK : "review_submission_id XOR"
```

---

## 1. Core Relational Tables

V17–V20 add option ordering, demo accounts, previews, course years, case archival and sections. V22 adds invite expiry. V25–V28 cover scan progress, catalog alignment, demo aliases and course labels. The migration history below describes earlier schema versions at the time they shipped.

| Table | Description | Learning Mode |
|---|---|---|
| `auth_rate_windows` | Shared authentication rate windows (V21). | Both |
| `subject_catalog` | Course code and subject catalog (V23). | Both |
| `case_source_snapshots` | Preserves case evidence when a material is removed (V24). | Both |
| `subject_programs` | Maps subjects to teaching programs (V29). | Both |
| `users` | All users with role RBAC (`LECTURER`, `STUDENT`, `ADMIN`), lock state `is_active`, optional `password_hash` (OAuth support), `student_code`, `department`, and `lecturer_verification_status` (`NOT_APPLICABLE`/`PENDING`/`VERIFIED`/`REJECTED`) — extended in V11 | Shared |
| `auth_sessions` | Stateful session ledger for `Remember Me` (`8h` vs `30d`) and immediate server-side revocation (`revoked_at`) — V11 | Shared |
| `user_oauth_accounts` | Verified Google & Microsoft OIDC provider links (`UNIQUE(provider, provider_subject)`, `UNIQUE(user_id, provider)`) — V11 | Shared |
| `oauth_link_verifications` | Short-lived ownership verification tickets & single-use email link hashes when OAuth email collides with an existing account (`A4`) — V11 | Shared |
| `password_reset_tokens` | Single-use `SHA-256` hashed password recovery tokens (`30m` TTL, `consumed_at`) — V11 | Shared |
| `courses` | Lecturer courses scoped to `lecturer_id`, with `course_code` (required on create/edit via DTO `B1`, nullable in SQL for historical compatibility), `invite_code`, `invite_code_active`, and soft-archive/restore `is_active` (`B2, B5, B6`) | Shared |
| `course_enrollments` | Student class enrollments (`course_id`, `student_id`, `UNIQUE(course_id, student_id)`) — V5 | Shared |
| `teaching_materials` | Uploaded PDF/DOCX materials stored in MinIO, metadata in PostgreSQL | Shared |
| `cases` | Case studies supporting both `BRANCHING_STUDY` and `REVIEW_STUDY`, with immutable version lineage (`case_group_id`, `parent_case_id`, `version`, `UNIQUE(case_group_id, version)` — V13), optional retry ceiling `max_attempts` (`>= 1` or `NULL` — V14), and deadline governance `due_at` & `late_policy` (`ALLOW_LATE_WITH_TAG` / `CLOSE_AFTER_DEADLINE` — V15) | Shared |
| `case_generation_requests` | Persistent idempotency & deduplication ledger for AI case generation (`UNIQUE(lecturer_id, idempotency_key)`, `IN_PROGRESS`/`COMPLETED`/`FAILED`) — V10 | Both |
| `case_nodes` | Situation nodes in a decision tree, including `is_terminal` and pivotal-decision flag `is_pivotal` (`BOOLEAN NOT NULL DEFAULT FALSE` — V14) | Branching Study |
| `case_options` | Decision options with consequences connecting nodes in a decision tree, including deterministic business `option_index` (`INTEGER NULL`, `>= 0` when populated, `UNIQUE(node_id, option_index) DEFERRABLE INITIALLY DEFERRED` — V17) | Branching Study |
| `branching_attempts` | Student attempts on Branching Study cases, tracking current node, outcome, reflection, and `is_late` (`BOOLEAN NOT NULL DEFAULT FALSE` — V15) | Branching Study |
| `student_reasoning` | Student written justifications submitted at decision points, owned by attempt | Branching Study |
| `review_study_submissions` | Student submissions for Review Study (proposed solution, reasoning, reflection, and `is_late` `BOOLEAN NOT NULL DEFAULT FALSE` — V15) | Review Study |
| `challenge_support_sessions` | AI Reasoning / Challenge Support sessions (supports both modes, max 2 rounds) | Both |
| `challenge_messages` | Messages within a challenge support session (`CHALLENGE_SUPPORT`, `STUDENT`) | Both |
| `lecturer_feedback` | Qualitative feedback provided by lecturer on attempts or review submissions | Both |
| `notifications` | User-scoped In-App notifications (`user_id`, `case_id`, `type`, `title`, `body`, `link_path`, `read_at`, `created_at`) — V15 | Shared |
| `notification_deliveries` | Deduplication ledger for `24H` / `2H` deadline reminders across `IN_APP` & `EMAIL` (`UNIQUE(case_id, user_id, reminder_window, channel)`) — V15 | Shared |

---

## 2. Vector & RAG Tables (FastAPI AI Service)

| Table | Description |
|---|---|
| `document_chunks` | Parsed text chunks with pgvector embeddings (`vector(768)` per V4), `token_count` (`INTEGER >= 0`), and `embedding_model` (`VARCHAR(100) NOT NULL DEFAULT 'gemini-embedding-001'` per V10, indexed by `(course_id, embedding_model)`), linked to `material_id` and `course_id` |

### `teaching_materials.chunk_count` Definition (PO Option 1, 2026-11-28)
- `teaching_materials.chunk_count` stores the **current number of chunk rows existing in `document_chunks`** for that material (not a historical peak).
- Any transition to `FAILED` (both `ai-service` `_mark_failed` and Backend `MaterialService.uploadMaterial` fallback) atomically removes that material's `document_chunks` rows and resets `chunk_count = 0`.

---

## 3. Key Table Details & Constraints

### 3.1 `cases`
- `learning_mode`: VARCHAR(50) NOT NULL CHECK (`learning_mode IN ('BRANCHING_STUDY', 'REVIEW_STUDY')`)
- `status`: VARCHAR(50) NOT NULL CHECK (`status IN ('DRAFT', 'REVIEWED', 'APPROVED', 'PUBLISHED')`) — strict 4-state lifecycle (`0` 5th status; Spec 023 `OPT-D D3`)
- `context_text`: TEXT (Review Study background context/data)
- `problem_text`: TEXT (Review Study problem statement/question)
- `root_node_id`: UUID FK → `case_nodes(id)` (Branching Study root pointer)
- `version`: INTEGER NOT NULL DEFAULT 1
- `case_group_id`: UUID NOT NULL (initialized to `id` on `v1`; shared across cloned versions `v2, v3...` — V13)
- `parent_case_id`: UUID NULL FK → `cases(id)` ON DELETE SET NULL (points to source `PUBLISHED` version when cloned — V13)
- `max_attempts`: INTEGER NULL CHECK (`max_attempts IS NULL OR max_attempts >= 1`) (`OPT-D C4` — V14; `NULL` = unlimited retries; lowering `max_attempts` blocks new retries via `409 MAX_ATTEMPTS_REACHED` while preserving `100%` of historical attempts)
- `due_at`: TIMESTAMPTZ NULL (`OPT-D E4` — V15; optional case deadline)
- `late_policy`: VARCHAR(32) NOT NULL DEFAULT `'ALLOW_LATE_WITH_TAG'` CHECK (`late_policy IN ('ALLOW_LATE_WITH_TAG', 'CLOSE_AFTER_DEADLINE')`) (`OPT-D E6` — V15)
- **Constraints & Indexes**:
  - `uq_cases_group_version UNIQUE (case_group_id, version)` (V13)
  - `idx_cases_course_group_status ON cases (course_id, case_group_id, status, version DESC)` (V13)
  - `chk_cases_max_attempts_positive CHECK (max_attempts IS NULL OR max_attempts >= 1)` (V14)
  - `chk_cases_late_policy CHECK (late_policy IN ('ALLOW_LATE_WITH_TAG', 'CLOSE_AFTER_DEADLINE'))` (V15)

### 3.1b `case_options` (V1, V17)
- `id`: UUID PRIMARY KEY DEFAULT `uuid_generate_v4()`
- `node_id`: UUID NOT NULL FK → `case_nodes(id)` ON DELETE CASCADE
- `option_text`: TEXT NOT NULL
- `consequence`: TEXT NOT NULL
- `next_node_id`: UUID NULL FK → `case_nodes(id)`
- `option_index`: INTEGER NULL (`0..N-1` on all new, edited, and newly versioned cases; `NULL` preserved on pre-V17 historical rows without authoritative stored order — V17)
- **Constraints**:
  - `chk_case_options_option_index_nonneg CHECK (option_index IS NULL OR option_index >= 0)` (V17)
  - `uq_case_options_node_option_index UNIQUE (node_id, option_index) DEFERRABLE INITIALLY DEFERRED` (V17 — allows multiple historical `NULL`s per node while permitting atomic in-transaction option reordering)

### 3.2 `branching_attempts`
- `attempt_number`: INTEGER NOT NULL DEFAULT 1
- `outcome_node_id`: UUID FK → `case_nodes(id)` (recorded when reaching a terminal node)
- `is_completed`: BOOLEAN NOT NULL DEFAULT FALSE
- `is_late`: BOOLEAN NOT NULL DEFAULT FALSE (`OPT-D E6` — V15; `TRUE` when started or completed after `cases.due_at` under `ALLOW_LATE_WITH_TAG`)
- `reflection_text`: TEXT
- `reflection_status`: VARCHAR(50) NOT NULL CHECK (`reflection_status IN ('NOT_STARTED', 'SUBMITTED')`)
- `reflection_submitted_at`: TIMESTAMPTZ
- **Constraint**: `uq_branching_attempt_number UNIQUE (student_id, case_id, attempt_number)`

### 3.3 `student_reasoning`
- `attempt_id`: UUID NOT NULL FK → `branching_attempts(id)` ON DELETE CASCADE
- `node_id`: UUID NOT NULL FK → `case_nodes(id)`
- `selected_option_id`: UUID NOT NULL FK → `case_options(id)`
- `reasoning_text`: TEXT NULL (populated during the post-journey REVIEW phase; valid when `TRIM(reasoning_text) <> ''` per `OPT-D C3, D6`; required on traversed `case_nodes.is_pivotal = TRUE` nodes before reflection submission; locked against edits with `409` once `branching_attempts.reflection_status = 'SUBMITTED'` per `BE-A09`)
- **Constraint**: `uq_reasoning_per_node UNIQUE (attempt_id, node_id)` (one reasoning per decision point per attempt)

### 3.4 `review_study_submissions`
- `student_analysis`: TEXT (nullable, R2 Confirmed Option A)
- `proposed_solution`: TEXT NOT NULL
- `reasoning_text`: TEXT NOT NULL
- `submission_status`: VARCHAR(50) NOT NULL CHECK (`submission_status IN ('SUBMITTED', 'REVIEWED', 'REFLECTED')`)
- `reflection_text`: TEXT
- `reflection_status`: VARCHAR(50) NOT NULL CHECK (`reflection_status IN ('NOT_STARTED', 'SUBMITTED')`)
- `reflection_submitted_at`: TIMESTAMPTZ
- **Constraint**: `uq_review_submission_per_student_case UNIQUE (student_id, case_id)` (plus transactional cross-version uniqueness `1` submission per `student_id` per `cases.case_group_id` enforced under `FOR UPDATE` row lock in `ReviewStudyService.submit` — Spec 023 `OPT-D C6`)

### 3.5 `challenge_support_sessions`
- `reasoning_id`: UUID UNIQUE FK → `student_reasoning(id)` (nullable)
- `review_submission_id`: UUID UNIQUE FK → `review_study_submissions(id)` (nullable)
- `current_round`: INTEGER NOT NULL DEFAULT 0 CHECK (`current_round >= 0 AND current_round <= 2`)
- `is_completed`: BOOLEAN NOT NULL DEFAULT FALSE
- **Constraint**: `chk_challenge_one_target CHECK ((reasoning_id IS NOT NULL AND review_submission_id IS NULL) OR (reasoning_id IS NULL AND review_submission_id IS NOT NULL))`

### 3.6 `challenge_messages`
- `session_id`: UUID NOT NULL FK → `challenge_support_sessions(id)` ON DELETE CASCADE
- `round_number`: INTEGER NOT NULL CHECK (`round_number >= 1 AND round_number <= 2`)
- `role`: VARCHAR(50) NOT NULL CHECK (`role IN ('CHALLENGE_SUPPORT', 'STUDENT')`)
- `content`: TEXT NOT NULL

### 3.7 `lecturer_feedback`
- `lecturer_id`: UUID NOT NULL FK → `users(id)`
- `branching_attempt_id`: UUID FK → `branching_attempts(id)` (nullable)
- `review_submission_id`: UUID FK → `review_study_submissions(id)` (nullable)
- `feedback_text`: TEXT NOT NULL
- **Constraints**:
  - `chk_feedback_one_target CHECK ((branching_attempt_id IS NOT NULL AND review_submission_id IS NULL) OR (branching_attempt_id IS NULL AND review_submission_id IS NOT NULL))`
  - `uq_feedback_branching_attempt UNIQUE (branching_attempt_id) WHERE branching_attempt_id IS NOT NULL` (V9)
  - `uq_feedback_review_submission UNIQUE (review_submission_id) WHERE review_submission_id IS NOT NULL` (V9)

### 3.8 `case_generation_requests` (V10)
- `lecturer_id`: UUID NOT NULL FK → `users(id)` ON DELETE CASCADE
- `course_id`: UUID NOT NULL FK → `courses(id)` ON DELETE CASCADE
- `idempotency_key`: VARCHAR(128) NOT NULL
- `learning_mode`: VARCHAR(50) NOT NULL CHECK (`learning_mode IN ('BRANCHING_STUDY', 'REVIEW_STUDY')`)
- `request_fingerprint`: VARCHAR(64) NOT NULL (SHA-256 of normalized request parameters)
- `status`: VARCHAR(30) NOT NULL CHECK (`status IN ('IN_PROGRESS', 'COMPLETED', 'FAILED')`)
- `case_id`: UUID FK → `cases(id)` ON DELETE SET NULL (nullable)
- `error_code`: VARCHAR(64) (nullable)
- `expires_at`: TIMESTAMPTZ NOT NULL DEFAULT (`NOW() + INTERVAL '24 hours'`)
- **Constraints & Indexes**:
  - `uq_case_gen_req_lecturer_key UNIQUE (lecturer_id, idempotency_key)`
  - `idx_case_gen_req_expires_at ON case_generation_requests (expires_at)`
  - `idx_case_gen_req_case_id ON case_generation_requests (case_id) WHERE case_id IS NOT NULL`

### 3.9 `users` Extensions & Auth/OAuth/Recovery Tables (V11)
- `users`:
  - `password_hash`: VARCHAR(255) NULL (nullable for OAuth-created accounts; checked non-null before BCrypt comparison on password login)
  - `student_code`: VARCHAR(64) NULL (`A5` — student identifier)
  - `department`: VARCHAR(255) NULL (`A5` — faculty/department)
  - `lecturer_verification_status`: VARCHAR(24) NOT NULL DEFAULT `'NOT_APPLICABLE'` CHECK (`IN ('NOT_APPLICABLE', 'PENDING', 'VERIFIED', 'REJECTED')`) (`A1` / `OPD-008`; pre-V11 lecturers backfilled `'VERIFIED'`, new self-registered lecturers start `'PENDING'`)
  - `lecturer_verified_at`: TIMESTAMPTZ NULL
  - `lecturer_verified_by`: UUID FK → `users(id)` ON DELETE SET NULL
- `auth_sessions`: `id`, `user_id` FK → `users(id)` ON DELETE CASCADE, `remember_me` BOOLEAN, `ip_address`, `user_agent`, `created_at`, `expires_at`, `revoked_at` (`idx_auth_sessions_user_active` partial index `WHERE revoked_at IS NULL`)
- `user_oauth_accounts`: `user_id` FK → `users(id)` ON DELETE CASCADE, `provider` CHECK (`IN ('GOOGLE', 'MICROSOFT')`), `provider_subject`, `provider_email`, `uq_oauth_provider_subject UNIQUE (provider, provider_subject)`, `uq_oauth_user_provider UNIQUE (user_id, provider)`
- `oauth_link_verifications`: `user_id` FK → `users(id)` ON DELETE CASCADE, `provider`, `provider_subject`, `provider_email`, `ticket_hash` UNIQUE, `email_token_hash` UNIQUE, `expires_at`, `consumed_at`
- `password_reset_tokens`: `user_id` FK → `users(id)` ON DELETE CASCADE, `token_hash` VARCHAR(64) UNIQUE (`SHA-256`), `expires_at`, `consumed_at` (`idx_password_reset_user` partial index `WHERE consumed_at IS NULL`)

### 3.10 `notifications` & `notification_deliveries` (V15)
- `notifications`: `id`, `user_id` FK → `users(id)` ON DELETE CASCADE, `case_id` FK → `cases(id)` ON DELETE CASCADE (nullable), `type` VARCHAR(50), `title` VARCHAR(255), `body` TEXT, `link_path` VARCHAR(255) NULL, `read_at` TIMESTAMPTZ NULL, `created_at` TIMESTAMPTZ NOT NULL DEFAULT `NOW()` (`idx_notifications_user_unread ON notifications (user_id, created_at DESC)`)
- `notification_deliveries`: `id`, `case_id` FK → `cases(id)` ON DELETE CASCADE, `user_id` FK → `users(id)` ON DELETE CASCADE, `reminder_window` VARCHAR(16) CHECK (`IN ('24H', '2H')`), `channel` VARCHAR(16) CHECK (`IN ('IN_APP', 'EMAIL')`), `delivered_at` TIMESTAMPTZ NOT NULL DEFAULT `NOW()`, `uq_notification_delivery_once UNIQUE (case_id, user_id, reminder_window, channel)` (`OPT-D E5` — guarantees zero duplicate reminder dispatches)

---

## 4. Migrations

Migrations are maintained in SQL files executed against PostgreSQL:
- Backend migrations directory: `backend/migrations/` — the **sole authoritative directory** the migration runner reads (`backend/src/common/database/migration-runner.ts`, advisory lock, on backend start when `AUTO_MIGRATE` is not false). The obsolete stale copy `infrastructure/postgres/migrations/` was removed in Spec 019 (`BE-A08`). Compose mounts only `infrastructure/postgres/init/` (extensions).
- **V1__init_schema.sql**: Initial baseline schema
- **V2__new_flow_schema.sql**: Proposal V1.2 flow schema (cases extensions, branching_attempts, student_reasoning, review_study_submissions, challenge_support_sessions, challenge_messages, lecturer_feedback)
- **V3__add_admin_role.sql**: Updates `users.role` check constraint to support `ADMIN` (matches Proposal V1.2 System Context Diagram)
- **V4__document_chunks.sql**: `document_chunks` with `vector(768)` embeddings for RAG (Gemini `gemini-embedding-001`, 768 dims; the file header still names the retired `text-embedding-004`)
- **V5__course_enrollments.sql**: `courses.invite_code` (unique) and `invite_code_active`; `course_enrollments(course_id, student_id)` with `UNIQUE(course_id, student_id)` (BE-029, OPD-001 → A)
- **V6–V8**: See Section 6 below (`preferred_language`, `audit_events`, `system_settings`, `case_rubric_evaluations`).
- **V9__legacy_cleanup_and_constraints.sql**: Fail-closed empty-table verification and removal of the 4 retired V1 skeleton tables (`debate_messages`, `debate_sessions`, `student_arguments`, `simulation_sessions`), plus upgrade of `lecturer_feedback` partial indexes to physical `UNIQUE` partial indexes (`uq_feedback_branching_attempt`, `uq_feedback_review_submission`) (Spec 019 / `OPT-D T6`).
- **V10__generation_idempotency_and_chunk_meta.sql**: Creates `case_generation_requests` (`UNIQUE(lecturer_id, idempotency_key)`) for persistent AI case generation deduplication across restarts (`OPT-D T1`), adds `token_count` and `embedding_model DEFAULT 'gemini-embedding-001'` (with `(course_id, embedding_model)` index and safe legacy `token_count` backfill) to `document_chunks` (`OPT-D T2, T3` / Spec 020).
- **V11__auth_verification_oauth_and_recovery.sql**: Extends `users` (`password_hash` nullable, `student_code`, `department`, `lecturer_verification_status` + `'VERIFIED'` backfill), creates `auth_sessions`, `user_oauth_accounts`, `oauth_link_verifications`, and `password_reset_tokens`, and widens `audit_events.event_type` for `LECTURER_VERIFIED` / `LECTURER_REJECTED` (Spec 021 / `OPT-D A1–A7`), bringing active schema to `22` business tables + `schema_migrations` (`23` physical tables, `0` legacy V1 tables).
- **V12__course_audit_event_types.sql**: Widens `audit_events_event_type_check` to `14` event types by adding `'COURSE_ARCHIVED'` and `'COURSE_RESTORED'` for Admin course archive/restore auditing on `10.5` / `10.9`, while keeping `courses.course_code` nullable in SQL so historical rows without a course code continue to read cleanly without fabricated codes (Spec 022 / `OPT-D B1, B5, B6`).
- **V13__case_versioning_lineage.sql**: Adds `case_group_id UUID NOT NULL` (backfilled to `id`, with `BEFORE INSERT` default trigger) and `parent_case_id UUID REFERENCES cases(id) ON DELETE SET NULL` on `cases`, plus `uq_cases_group_version (case_group_id, version)` and `idx_cases_course_group_status`, enabling immutable multi-version `Case Versioning` (`v1, v2...`) while strictly preserving the 4-state `status` lifecycle (Spec 023 / `OPT-D #10, D1–D4, C6`).
- **V14__pivotal_nodes_and_attempt_limits.sql**: Adds `is_pivotal BOOLEAN NOT NULL DEFAULT FALSE` on `case_nodes` (`OPT-D C3, D6`) and `max_attempts INTEGER NULL CHECK (max_attempts IS NULL OR max_attempts >= 1)` on `cases` (`OPT-D C4`, Spec 024).
- **V29__subject_programs.sql**: Adds `due_at TIMESTAMPTZ NULL` and `late_policy VARCHAR(32) NOT NULL DEFAULT 'ALLOW_LATE_WITH_TAG' CHECK (late_policy IN ('ALLOW_LATE_WITH_TAG', 'CLOSE_AFTER_DEADLINE'))` on `cases`, adds `is_late BOOLEAN NOT NULL DEFAULT FALSE` on `branching_attempts` and `review_study_submissions`, and creates `notifications` + `notification_deliveries` (`UNIQUE(case_id, user_id, reminder_window, channel)`) for deduplicated `24H` / `2H` In-App and Email deadline reminders (Spec 025 / `OPT-D #9, E4–E6`), bringing active schema to `24` business tables + `schema_migrations` (`25` physical tables).
- **V16__admin_alert_acknowledgements.sql**: Widens `system_settings.key` to `VARCHAR(100)` and updates `system_settings_key_check` (`key IN ('platformName', 'operatorUnit', 'loginNotice', 'supportEmail', 'aiPolicyNote') OR key LIKE 'admin_alert_acks:%'`) to persist per-admin operational alert acknowledgements keyed by deterministic alert fingerprints across reloads and sessions while keeping the `25` physical tables unchanged.

---

## 5. Naming Convention

- Table names: `snake_case`, plural (e.g., `branching_attempts`, `student_reasoning`)
- Column names: `snake_case` (e.g., `attempt_number`, `current_round`)
- Primary keys: `id UUID DEFAULT uuid_generate_v4()`
- Foreign keys: `<referenced_entity>_id UUID`
- Timestamps: `created_at TIMESTAMPTZ`, `updated_at TIMESTAMPTZ`

---

## 6. Additions from spec 007 (migrations V6–V8)

Source: `specs/007-mvp-completion-backend/data-model.md`. All additive; no existing column or constraint changes.

| Migration | Table / column | Purpose |
|---|---|---|
| **V6__user_preferred_language.sql** | `users.preferred_language` `VARCHAR(5) NOT NULL DEFAULT 'vi'`, `CHECK IN ('vi','en')` | Interface language of the profile (BE-031) |
| **V7__audit_events_and_settings.sql** | `audit_events(id, event_type, outcome, actor_id → users ON DELETE SET NULL, target_id, meta JSONB, created_at)` with a `CHECK` on event types (`10` in V7; widened to `12` with `LECTURER_VERIFIED`/`LECTURER_REJECTED` in V11, and to `14` with `COURSE_ARCHIVED`/`COURSE_RESTORED` in V12) | System activity log for Admin 10.2 / 10.5 / 10.7 / 10.9 (BE-032). `meta` holds non-sensitive context only: no passwords, tokens, typed e-mails of failed logins or student text |
| | `system_settings(key VARCHAR(100) PK CHECK IN 5 keys OR LIKE 'admin_alert_acks:%' [V16], value, updated_by, updated_at)` | Editable platform information for Admin 10.10 (BE-032) plus per-admin operational alert acknowledgement state (`V16`) |
| **V8__case_rubric_evaluations.sql** | `case_rubric_evaluations(case_id → cases ON DELETE CASCADE, evaluator_id → users, realism/difficulty/alignment_score SMALLINT 1–5, notes ≤ 2000, UNIQUE(case_id, evaluator_id))` | Case quality rubric (BE-033, FR-EVAL-01, OPD-011 → A). Rates the case, never a student |

`users.is_active` (V1) is now enforced: a locked account cannot log in and its issued tokens are refused (spec 007 AC-A5).
