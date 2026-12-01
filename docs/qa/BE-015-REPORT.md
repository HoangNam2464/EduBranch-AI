# BE-015 Case Generation Validation & Grounded AI Generation Report (`2026-11-28` → `RCV-01` `2026-12-01`)

> - **Document Class**: `[HISTORICAL SNAPSHOT + RCV-01 RECONCILIATION]`
> - **Tasks**: `BE-015` (`EBA-41` / Master `EBA-311`), `FE-007` (`EBA-35`), `BE-012` (`EBA-25`), `QA-007` (`EBA-46`).
> - **RCV-01 Integration Branch**: `fix/grounded-generation-rebased` (rebased onto `origin/develop` `6b0076856071c57af0073cc058c8199e1c23af40` after PR `#107` L10N, PR `#108` RCV-03, and PR `#109` RCV-02 Terminal A merged).
> - **Binding PO Decisions (`2026-11-30` & `2026-12-01` G6/G7)**:
>   - **`DEC-01 → A`**: Mandatory `>= 1` `COMPLETED` course teaching material with non-blank `document_chunks`; fail-closed across FE/BE/AI; zero external sources/canned fallback.
>   - **`DEC-02` (`OPEN`)**: In-process Gateway idempotency cache from historical commit `bbb1ada` (PR `#102`) is **explicitly excluded** from `RCV-01` per PO directive (`2026-12-01`); durable DB idempotency (`V9`) remains `OPEN`.
>   - **`DEC-03` (`OPEN`)**: Kept `BLOCKED-ON-DEC-03` on `BE-009` (`EBA-22`); `ai-service/app/ingestion/chunker.py` is untouched.

---

## 1. Integrated RCV-01 Implementation (`specs/014-grounded-generation`)

1. **Backend DTO & Readiness Gate**:
   - Ported `GenerateCaseDto` (`backend/src/modules/case/dto/generate-case.dto.ts` + `generate-case.dto.spec.ts`) from PR `#102` (`2e38554`) and bound in `case.controller.ts` (`400` on invalid payload before DB/AI).
   - `CaseService.generateCase`: validates course ownership/active status, then queries `teaching_materials LEFT JOIN document_chunks` with `chunk_text IS NOT NULL AND btrim(chunk_text) <> ''` before invoking AI (`400` missing/foreign/mixed materials, `409` non-`COMPLETED`, `422` zero indexed chunks).
   - **Gateway Provenance Verification**: inside the persistence transaction (after RCV-02 `findGeneratedTreeViolation`, before `INSERT INTO cases`), verifies `source_chunks` is a non-empty array of valid UUIDs belonging to `(course_id, selected materialIds, processing_status = 'COMPLETED', non-blank chunk_text)` in `document_chunks` — otherwise throws `502 BadGatewayException` and rolls back (`0` rows persisted). Records `sourceChunksCount` in `CASE_GENERATED` audit metadata.
   - `AiClientService.generateCase`: adds `resolveTimeoutMs` and maps upstream `422` to sanitized `UnprocessableEntityException`; preserves `502` (`5xx`/network) and `504` (timeout).
2. **AI Service Fail-Closed & Grounding (Selective-Port of Nguyễn Đức Anh `908df48` / `e9dc9a6` + `d322d9a`)**:
   - Added `rag_min_similarity = 0.0`, typed exceptions (`InsufficientGroundingContextError`, `GroundingRetrievalUnavailableError`, `GenerationProviderUnavailableError`), `tm.processing_status = 'COMPLETED'` SQL filter in `VectorRetriever`, removed 42-line `generate_case_mock_mode`, and mapped sanitized `422`/`503` responses in `router.py` while preserving **Terminal A** (`PR #109`).
3. **Frontend Source Guard & Single-Language Toast (`FE-007`)**:
   - Added `aiStudioValidation.ts` (`isMaterialReady`, `canAdvanceStudioStep`, `resolveGenerationErrorKey`), enforced `>= 1` ready material (`COMPLETED` + `chunkCount > 0`) on `AiStudioPage.tsx`, and replaced raw backend error text in `CasesPage.tsx` `03.3` Toast with strictly localized VI/EN copy (`L10N-A`, 6 `PROPOSED` keys awaiting PO direct approval).

---

## 2. Live Gemini Verification (`T014`) & Quality Gates

- **Live Gemini Verification (`T014`)**: Executed on isolated PG16 + pgvector + MinIO + FastAPI + NestJS + Vite stack with real `gemini-embedding-001` (`768` dims) and `gemini-3.5-flash` (ZERO mocks). Full semantic grounding table and machine output: [`docs/qa/evidence/recovery-generation/2026-12-01-live-t014/LIVE-T014-GROUNDING-REPORT.md`](evidence/recovery-generation/2026-12-01-live-t014/LIVE-T014-GROUNDING-REPORT.md).
- **Complete QG1/QG3/QG4 Verification Record**: See [`specs/014-grounded-generation/record.md`](../../specs/014-grounded-generation/record.md).

---

## 3. Historical Snapshot Preserved from PR `#102` (`2026-11-28` / `2026-11-30`)

> Historical baseline record of `fix/case-generate-validation` (`db37599` / `bbb1ada`) before RCV-01 integration onto `6b007685`:
> - `GenerateCaseDto` + `resolveTimeoutMs` + DEC-01 SQL readiness checks were originally verified on `1c7f735` (`445/445` BE unit, `402` pass / `43` skip E2E).
> - In-process idempotency cache (`bbb1ada`) was intentionally **not ported** into RCV-01 per PO `2026-12-01` decision keeping `DEC-02` separate.
> - Live Gemini (`QA_EMBEDDINGS=1` / `test_live_flow2`) was `NOT VERIFIED` in the `2026-11-28` snapshot and has now been executed in RCV-01 `T014`.
