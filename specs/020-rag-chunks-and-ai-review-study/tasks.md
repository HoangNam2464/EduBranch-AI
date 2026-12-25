# Tasks: Đoạn trích Nguồn RAG (`02.7`), AI Sinh `Review Study`, Khử trùng Bền vững & Chuẩn hóa Tầng AI/Vector (SLICE-02 / Spec 020)

**Input**: Design documents from `/specs/020-rag-chunks-and-ai-review-study/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/rag-and-review-generation-contracts.md`, `quickstart.md`)

**Prerequisites**: `G0–G6` completed (`Analyze PASS`). **Execution strictly requires explicit `G7 Authorization` from the Product Owner.**

**Organization**: Tasks are grouped by foundational dependencies and user stories (`US1`..`US4`) so each story can be implemented, tested, and verified cleanly within the exact allowlist in `plan.md`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, zero write overlap)
- **[Story]**: `[US1]` AI `Review Study` Generation · `[US2]` `02.7` Material Chunks API & UI · `[US3]` PostgreSQL Idempotency & Timeout Ladder · `[US4]` `600/100` Token Chunking, OpenAI Fallback, `embedding_model` Isolation & AI Hygiene

---

## Phase 1: Setup, Migration V10 & Configuration Alignment

**Purpose**: Establish database schema `V10`, environment defaults (`600/100` tokens & timeout ladder), dependency cleanup (`tiktoken`), and domain rule documentation sync.

- [x] T001 Create sequential PostgreSQL migration `backend/migrations/V10__generation_idempotency_and_chunk_meta.sql` adding `case_generation_requests`, `document_chunks.token_count`, `document_chunks.embedding_model`, safe legacy `token_count` backfill, and `idx_document_chunks_course_model`, and update `docs/database/DATA-MODEL.md`
- [x] T002 [P] Update `.env.example`, `docker-compose.yml`, and `backend/src/common/config/env.validation.ts` to align `RAG_CHUNK_SIZE=600`, `RAG_CHUNK_OVERLAP=100`, `AI_SERVICE_TIMEOUT_MS=65000`, `AI_CHALLENGE_TIMEOUT_MS=30000`, and task-scoped AI model/timeout variables
- [x] T003 [P] Update `ai-service/requirements.txt` (add `tiktoken`, remove unused `langchain`, `langchain-openai`, `langchain-google-genai`, `langchain-community`, `psycopg2-binary`, `python-jose`), delete empty directory `ai-service/app/evaluation/`, and sync `.agents/rules/feature-review-study.md` & `.agents/rules/feature-rag.md`

---

## Phase 2: Foundational AI Infrastructure (Shared Pool, Providers & Token Counter)

**Purpose**: Core internal `ai-service` primitives required by ingestion, retrieval, and generation stories.

- [x] T004 Implement shared `asyncpg.Pool` lifecycle with `pgvector` codec initialization in `ai-service/app/core/db.py`, wire lifespan startup/shutdown in `ai-service/app/main.py`, and update `ai-service/app/core/config.py` & `ai-service/app/core/exceptions.py` (removing `DebateAssistantException` and adding `EmbeddingModelMismatchError`)
- [x] T005 [P] [US4] Update `ai-service/app/providers/base.py`, `ai-service/app/providers/factory.py`, `ai-service/app/providers/gemini_provider.py` (`retrieval_query` vs `retrieval_document`), and `ai-service/app/providers/openai_provider.py` (`dimensions=768`, `json_mode` -> `response_format={"type": "json_object"}`, per-call timeout)
- [x] T006 [P] [US4] Implement model-appropriate deterministic token counter in `ai-service/app/ingestion/token_counter.py` (`tiktoken` `cl100k_base` for OpenAI + calibrated local subword counter for Gemini) and update `ai-service/app/ingestion/chunker.py` to default to `600` tokens / `100` overlap with populated `token_count`
- [x] T007 [US4] Update `ai-service/app/ingestion/vector_store.py`, `ai-service/app/ingestion/service.py` (`asyncio.to_thread` for PDF/DOCX parsing & chunking + `50s` internal timeout + shared pool + storing `token_count` & `embedding_model`), and `ai-service/app/retrieval/retriever.py` (`generate_query_embedding` + mandatory `WHERE dc.embedding_model = $active_model` filter)

**Checkpoint**: `ai-service` foundational pool, `600/100` token chunker, `768d` providers, and `embedding_model` vector space isolation ready.

---

## Phase 3: User Story 1 — AI-Generated `Review Study` Alongside Manual Creation (Priority: P1) 🎯

**Goal**: Enable Lecturers to generate grounded `REVIEW_STUDY` drafts via AI Studio Option B (`07.6 → 07.5 → 07.7 → 03.2/03.3 → 03.7`) while keeping Manual creation (Option C) intact.

**Independent Test**: Generate a `REVIEW_STUDY` case from an indexed course PDF via `/lecturer/ai-studio` Option B in real Chrome, verify `DRAFT` persistence (`context_text` & `problem_text` grounded in `<sources>`, `0` tree nodes, `0` grading/sample answers), and verify Option C manual creation still works.

- [x] T008 [P] [US1] Add `learning_mode` and `ReviewCaseGenerationOutput` (with Pydantic v2 Zero-Grading & Non-Solution validators and `source_chunks` subset check) in `ai-service/app/generation/schemas/requests.py`
- [x] T009 [US1] Implement grounded `REVIEW_STUDY` prompt assembly and LLM generation alongside `BRANCHING_STUDY` in `ai-service/app/generation/case_generator.py`, `ai-service/app/generation/service.py`, and `ai-service/app/generation/router.py`
- [x] T010 [P] [US1] Write unit and schema guardrail tests (including rejection of grading scores and sample student solutions) in `ai-service/tests/test_generation/test_review_case_generation.py`
- [x] T011 [US1] Extend `backend/src/modules/case/dto/generate-case.dto.ts` (+ `generate-case.dto.spec.ts`) and `backend/src/common/ai-client/ai-client.service.ts` (+ `ai-client.service.spec.ts`) to accept and forward `learningMode: 'BRANCHING_STUDY' | 'REVIEW_STUDY'`
- [x] T012 [US1] Update `backend/src/modules/case/case.service.ts` to persist AI-generated `REVIEW_STUDY` drafts (`status = 'DRAFT'`, `title`, `description`, `context_text`, `problem_text`, `root_node_id = NULL`, `0` nodes) while preserving `DEC-01 → A` material grounding checks
- [x] T013 [US1] Unlock `OptionCard B` (`mode === "REVIEW"`) in `frontend/src/pages/cases/AiStudioPage.tsx`, forward `learningMode` and `idempotencyKey` through `frontend/src/pages/cases/CasesPage.tsx`, `frontend/src/pages/cases/aiStudioValidation.ts`, `frontend/src/types/index.ts`, and `frontend/src/services/caseService.ts`, and add unit tests in `frontend/src/pages/cases/AiStudioPage.spec.ts`

---

## Phase 4: User Story 2 — `GET /api/v1/materials/:id/chunks` & `02.7` RAG Source Inspector (Priority: P1)

**Goal**: Allow the course-owning Lecturer (and nobody else) to inspect real indexed chunks, page counts, and token counts on screen `02.7`.

**Independent Test**: Open `/lecturer/courses/:courseId/materials/:materialId/chunks` as owning Lecturer to inspect chunks, search/filter, and paginate in `VI` & `EN`; verify `403` for non-owning Lecturer, Student, and Admin, `400` for non-UUID, and `404` for missing ID.

- [x] T014 [P] [US2] Create `backend/src/modules/material/dto/material-chunks-response.dto.ts` and implement `getMaterialChunks(materialId, lecturerId)` with strict course-owner verification (`403` / `404`) and ordered `document_chunks` query in `backend/src/modules/material/material.service.ts`
- [x] T015 [US2] Expose `GET /api/v1/materials/:id/chunks` protected by `@Roles('LECTURER')` and `new ParseUUIDPipe()` in `backend/src/modules/material/material.controller.ts`, and add unit tests in `backend/src/modules/material/material.controller.spec.ts` & `backend/src/modules/material/material.service.spec.ts`
- [x] T016 [P] [US2] Add `MaterialChunk` & `MaterialChunksSummary` types in `frontend/src/types/index.ts`, mapper `toMaterialChunksSummary` in `frontend/src/services/mappers/material.ts` (+ `material.spec.ts`), and `materialService.getMaterialChunks` in `frontend/src/services/materialService.ts` (+ `materialService.spec.ts`)
- [x] T017 [US2] Update `frontend/src/pages/materials/RagSourceInspectorPage.tsx` to render real `pageCount`, indexed chunk cards (`#index`, page badge, token count, full text), keyword search, client pagination, and accurate `PENDING`/`PROCESSING`/`FAILED` states; add bilingual copy in `frontend/src/locales/vi.json`, `frontend/src/locales/en.json`, and `docs/l10n/shared-copy-review.md` (`PROPOSED`), plus component tests in `frontend/src/pages/materials/RagSourceInspectorPage.spec.tsx`

---

## Phase 5: User Story 3 — Persistent PostgreSQL Idempotency & End-to-End Timeout Ladder (Priority: P1)

**Goal**: Prevent duplicate AI case drafts across retries/restarts via `case_generation_requests` (`T1`) and enforce `FE 90s > BE 65s > AI <= 45s` (`T4`).

**Independent Test**: Replay `POST /api/v1/cases/generate` with identical `(lecturerId, idempotencyKey)` and verify `1` `cases` row; replay with altered `topicHint` and verify `409`; verify `35s` simulated LLM delay succeeds end-to-end while `> 45s` cleanly returns `504` before `65s`.

- [x] T018 [US3] Implement transactional `case_generation_requests` state machine (`IN_PROGRESS`, `COMPLETED` replay, `409` concurrent/parameter mismatch, `FAILED`/expired safe retry, `> 90s` stale recovery) in `backend/src/modules/case/case.service.ts` and optional `Idempotency-Key` header support in `backend/src/modules/case/case.controller.ts`
- [x] T019 [P] [US3] Remove in-memory `IdempotencyManager` from `ai-service/app/generation/case_generator.py`, enforce monotonic `45.0s` total generation deadline (`38.0s` per attempt cap) in `case_generator.py`, and enforce `22.0s` LLM timeout in `ai-service/app/challenge_support/assistant/service.py`
- [x] T020 [P] [US3] Align Frontend & Gateway timeouts: `CASE_GENERATION_TIMEOUT_MS = 90_000` in `frontend/src/services/caseService.ts` (+ `caseService.spec.ts`), `CHALLENGE_SUPPORT_TIMEOUT_MS = 40_000` in `frontend/src/services/challengeSupportService.ts` (+ `challengeSupportService.spec.ts`), and `65_000 ms` (`504 GatewayTimeoutException` on abort) / `30_000 ms` in `backend/src/common/ai-client/ai-client.service.ts`
- [x] T021 [US3] Add comprehensive unit tests for idempotency states, parameter mismatch `409`, stale lock recovery, and `504` timeout propagation in `backend/src/modules/case/case.service.spec.ts`, `ai-service/tests/test_case_generator.py`, and `ai-service/tests/test_generation/test_generation_api.py`

---

## Phase 6: User Story 4 Verification, PostgreSQL 16 E2E & Live Acceptance Prep

**Goal**: Prove `600/100` token chunking, OpenAI `768d` / `json_object` compatibility, `embedding_model` space isolation, `V10` migration integrity, and full cross-tier regression (`QG1` → ready for `QG2/QG3`).

- [x] T022 [P] [US4] Write unit tests for `OpenAIProvider` (`dimensions=768`, `json_mode` -> `json_object`, timeout) and `GeminiProvider` (`retrieval_query` vs `retrieval_document`) in `ai-service/tests/test_providers/test_openai_and_gemini_providers.py`
- [x] T023 [P] [US4] Write unit tests for `600/100` token chunking, overlap continuity, and Vietnamese/English token counting in `ai-service/tests/test_ingestion/test_token_chunker.py` (and pass explicit `use_tokens=False` on the legacy 120-char paragraph test in `ai-service/tests/test_ingestion/test_chunker.py`)
- [x] T024 [US4] Write PostgreSQL 16 integration tests proving `embedding_model` isolation (`0` cross-space results when `gemini-embedding-001` and `text-embedding-3-small` chunks coexist in the same course) in `ai-service/tests/test_retrieval/test_embedding_model_isolation.py` and update `ai-service/tests/test_retrieval_boundary.py`
- [x] T025 [US2] [US3] Extend `backend/test/migration.integration.e2e-spec.ts` to verify `V10` schema/indexes/backfill, align non-owner lecturer `403` assertion in `backend/test/case-lifecycle-http.integration.e2e-spec.ts`, and create fail-closed PostgreSQL 16 HTTP E2E suite `backend/test/rag-chunks-and-ai-review.integration.e2e-spec.ts` covering `GET /materials/:id/chunks` (`200`, `400`, `403` Student/Admin/other Lecturer, `404`), `POST /cases/generate` `REVIEW_STUDY` (`201 DRAFT` + negative `400/403/409/422/504`), and `case_generation_requests` replay/`409`
- [x] T026 Run Backend `npm run lint`, `npm run build`, `npm test -- --runInBand`, and fail-closed `npm run test:e2e -- --runInBand` against isolated PostgreSQL 16 (`V1..V10`)
- [x] T027 Run `ai-service` `pytest --cov=app -rs -v` against isolated PostgreSQL 16 + MinIO (`0` DB/MinIO infra skips) and verify `DebateAssistantException` & `app/evaluation/` are completely absent
- [x] T028 Run Frontend `npm run lint`, `npm test`, `npm run build`, and `node scripts/l10n-approval-check.mjs --strict` (`exit 0`)
- [x] T029 Rebuild isolated 6-service Docker Compose stack with `V10`, run live Gemini `REVIEW_STUDY` generation + PDF/DOCX `600/100` token indexing + controlled OpenAI fallback verification (if `OPENAI_API_KEY` available, else verified via local OpenAI wire-contract mock server + documented in `record.md`), and hand off candidate fingerprint to `spec-independent-reviewer` (`QG2`) & `browser` subagent (`QG3`)

---

## Dependencies & Execution Order

1. **Phase 1 (`T001`–`T003`)** → Unlocks `V10` schema and `tiktoken` dependency.
2. **Phase 2 (`T004`–`T007`)** → Unlocks shared `asyncpg.Pool`, `600/100` token chunker, `768d` providers, and `embedding_model` filter.
3. **Phases 3, 4, 5 (`T008`–`T021`)**:
   - `US2` (`T014`–`T017`, Material Chunks API & `02.7` UI) touches `material/` and `RagSourceInspectorPage.tsx` — completely independent from `case/` and `AiStudioPage.tsx`.
   - `US1` (`T008`–`T013`) and `US3` (`T018`–`T021`) both touch `case.service.ts` and `case_generator.py` — execute sequentially (`US1` → `US3`) to obey `One Writer Per File`.
4. **Phase 6 (`T022`–`T029`)** → Runs full cross-tier verification (`QG1`) and prepares candidate handoff for `Independent Reviewer` (`QG2`) and `Browser QA` (`QG3`).
