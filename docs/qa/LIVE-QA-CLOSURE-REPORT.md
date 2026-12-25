# Live QA Closure Report — `43` Backend `QA_LIVE` & `3` AI `QA_LIVE` Zero-Mock Suites

> **Spec**: `BLOCK 05–06 / Spec 027` (`T001` / `FR-001` / `JQA-04`) · **Execution Date**: `2026-12-07`
> **Target Stack**: Isolated 6-service Clean-Room Docker stack (`eba-cleanroom-027`: PostgreSQL 16 + `pgvector`, Redis 7, Chainguard MinIO, FastAPI AI Service, NestJS 10 Gateway, React 19 SPA; `Migrations V1..V15`) + live Google Gemini credentials (`gemini-embedding-001` `768d` & Gemini Flash family).
> **Verdict**: **PASS** (`43/43` Backend `QA_LIVE` tests executed & passed across `5` suites; `3/3` AI `QA_LIVE` files / `5/5` tests executed & passed with **`0` skipped, `0` failed**).

---

## 1. Defects Discovered & Remediated During Live Execution

1. **`F-QG2-09` (`ai-service/tests/test_generation/test_live_flow2.py`)**:
   - **Root Cause**: `test_full_flow2_generation_and_lifecycle` previously seeded `document_chunks.embedding` with a synthetic constant vector `"[" + ",".join(["0.05"] * 768) + "]"` instead of a real provider embedding.
   - **Fix**: Replaced the synthetic vector with a live `embedder = get_provider(); embedding = await embedder.generate_embedding(chunk_text); assert len(embedding) == 768` call (`gemini-embedding-001`, measured cosine similarity `0.716` on retrieval) and populated `V11` `lecturer_verification_status = 'VERIFIED'` + `student_code`.
2. **`V11` Verified Lecturer & Academic Field Compatibility (`backend/test/helpers/qa-live.ts`)**:
   - **Root Cause**: Sprint 2 live helper registered test accounts without `studentCode` (`STUDENT`) or `department` (`LECTURER`) and did not promote registered lecturers past the `V11` `PENDING` verification gate.
   - **Fix**: Added `studentCode`/`department` to registration payloads, promoted live QA test lecturers to `VERIFIED` in PostgreSQL, and re-authenticated via `POST /api/v1/auth/login` so `lecA` and `lecB` carry verified JWTs.
3. **Lexicographical `V10+` Migration Sort Bug (`backend/test/reasoning-access.live.spec.ts` & `backend/test/feedback-stats.live.spec.ts`)**:
   - **Root Cause**: Plain `.sort()` ordered `V10__*.sql`..`V15__*.sql` ahead of `V1__init_schema.sql` (`'0' < '_'` in ASCII), failing live temp-DB creation once migrations exceeded `V9`.
   - **Fix**: Replaced lexicographical `.sort()` with numeric version sorting (`/^V(\d+)__/`), matching `MigrationRunner`.

---

## 2. Backend `QA_LIVE=1` Execution Matrix (`5` Suites · `43 / 43` Unique Tests `PASS`)

Because `backend/test/material-upload.spec.ts` contains two mutually-exclusive fault-injection tests (`QA_AI_DOWN=1` requiring the AI container stopped, and `QA_EMBEDDINGS=0` requiring missing embedding credentials), all `43` tests were executed across 3 controlled live passes against `eba-cleanroom-027` (`0` tests left unexecuted):

| Suite | Related Task | Live Pass | Executed / Total | Result | Key Verified Invariants |
|---|---|---|:---:|:---:|---|
| `backend/test/material-storage-security.spec.ts` | `QA-004` (`EBA-28`) | Pass 1 (`QA_LIVE=1`, `QA_EMBEDDINGS=1`) | `14 / 14` | **PASS** | Cross-lecturer IDOR `403` without metadata leak, student `403`, anonymous `401`, MinIO anonymous read/list `403`, unguessable UUID object keys, soft-archive (`C1-B`) data preservation & `409` read-only lock. |
| `backend/test/material-upload.spec.ts` (Normal Live) | `QA-003` (`EBA-27`) | Pass 1 (`QA_LIVE=1`, `QA_EMBEDDINGS=1`) | `7 / 9` | **PASS** | Valid PDF/DOCX `201` + MinIO persistence, unsupported MIME `400`, spoofed MZ executable header `400`, `> 50 MB` `400`, exact `50 MB` boundary `201`, empty multipart `400`. |
| `backend/test/ingestion-pipeline-integration.spec.ts` | `QA-005` (`EBA-29`) | Pass 1 (`QA_LIVE=1`, `QA_EMBEDDINGS=1`) | `3 / 3` | **PASS** | Live PDF & DOCX upload → MinIO → FastAPI parse/chunk → `gemini-embedding-001` `vector(768)` stored in `document_chunks` (`COMPLETED`), plus corrupt PDF `422` → `FAILED` with `0` orphan chunks. |
| `backend/test/reasoning-access.live.spec.ts` | `EBA-71` / `T006` | Pass 1 (`QA_LIVE=1`, temp PG16 `V1..V15`) | `10 / 10` | **PASS** | Mid-flow `consequence = null` while `is_completed = FALSE`, full consequence reveal once `is_completed = TRUE`, `INV-01` `DRAFT` case `403`, cross-student ownership `403`, unknown UUID `404`. |
| `backend/test/feedback-stats.live.spec.ts` | `EBA-72/73/75` | Pass 1 (`QA_LIVE=1`, temp PG16 `V1..V15`) | `7 / 7` | **PASS** | Review Study `UNIQUE` submission constraint (`409`), single-feedback `C2-A` invariant (`409`), concurrent reflection `FOR UPDATE` race (`1` `200` + `1` `409`), `chk_feedback_one_target` DB check, zero PII leak in statistics JSON. |
| `backend/test/material-upload.spec.ts` (Outage Drill) | `QA-003 AC-3` | Pass 2 (`QA_LIVE=1`, `QA_AI_DOWN=1`, `cr027_ai_service` stopped) | `1 / 1` | **PASS** | Upload returns `201` without crashing Gateway; material transitions cleanly to `FAILED` with explicit network error and `chunk_count = 0`. |
| `backend/test/material-upload.spec.ts` (Missing Key Drill) | `FND §6` | Pass 3 (`QA_LIVE=1`, `QA_EMBEDDINGS=0`, empty provider key) | `1 / 1` | **PASS** | Missing provider credential transitions material cleanly to `FAILED` with non-empty `processing_error` and `0` chunks. |
| **Total Unique Backend `QA_LIVE` Tests** | — | **Passes 1–3** | **`43 / 43`** | **100% PASS** | **`0` failed, `0` unexecuted tests** |

---

## 3. Internal AI Service `QA_LIVE` Execution Matrix (`3` Files · `5 / 5` Tests `PASS`, `0` Skipped)

| Test File | Related Task | Mode / Target DB | Tests Executed | Result | Key Verified Invariants |
|---|---|---|:---:|:---:|---|
| `ai-service/tests/test_ingestion/test_live_flow1.py` | `QA-005` / `QA-006` (`EBA-29/30`) | `QA_LIVE=1` (`edubranch_ai` + MinIO + Gemini) | `1 / 1` (`0` skipped) | **PASS** (`7.21s`) | Synthetic DOCX uploaded to MinIO → parsed → chunked → embedded via live `gemini-embedding-001` (`768d`) → retrieved via `pgvector` cosine search → wrapped strictly inside `<sources>...</sources>`. |
| `ai-service/tests/test_generation/test_live_flow2.py` | `QA-007` (`EBA-46`, `F-QG2-09`) | `QA_LIVE=1` (`edubranch_ai` + Gemini) | `2 / 2` (`0` skipped) | **PASS** (`3.78s`) | Deterministic 3-color DFS `Terminal A` cycle rejection + live `gemini-embedding-001` (`768d`) chunk indexing → grounded `generate_case` structured output → full `DRAFT → REVIEWED → APPROVED → PUBLISHED` SQL `INV-01` gate. |
| `ai-service/tests/test_challenge_support/test_live_qa015.py` | `QA-015` (`EBA-80`) | `QA_LIVE=true` (`rcv04_spec027_live` + Gateway `http://backend:8080`) | `2 / 2` (`0` skipped) | **PASS** (`11.54s`) | Direct AI + full public Gateway HTTP dual-mode (`BRANCHING_STUDY` with RAG chunks, `REVIEW_STUDY` with RAG chunks, `REVIEW_STUDY` 0-material manual case): Round 1 → student reply → Round 2 (`isCompleted = true`) → Round 3 `409 Conflict`, plus early-complete on Round 1 → late reply `409 Conflict`; every counter-question validated single-question `?` with **Zero AI Grading**. |

> **Per-Model Quota Note**: Google Gemini Free Tier enforces a `20 requests/day/model` quota (`GenerateRequestsPerDayPerProjectPerModel-FreeTier`). After earlier `Specs 020–026` runs exhausted the daily `20`-request bucket on `gemini-3.5-flash`, `cleanroom.env` used the built-in `Spec 020`/`024` task model overrides (`AI_CASE_GEN_MODEL=gemini-3.5-flash-lite`, `AI_CHALLENGE_MODEL=gemini-3.5-flash-lite`, `AI_FEEDBACK_SUGGEST_MODEL=gemini-3.1-flash-lite`) on the same live Google API key (`gemini-embedding-001` `768d` unchanged).

---

## 4. Evidence Logs (Saved on `D:`)

- `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-027-2026-12-07/qa-live/01-backend-qa-live-43.log`
- `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-027-2026-12-07/qa-live/02-ai-live-flow1-flow2.log`
- `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-027-2026-12-07/qa-live/03-ai-live-qa015.log`
