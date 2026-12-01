> **HISTORICAL SNAPSHOT (`2026-11-29`) — Preserved verbatim for member contribution attribution**
> - **Original Author**: **Nguyễn Đức Anh** (`DucAnh1906`, git: `Nguyen Duc Anh <EMAIL_GITHUB_CUA_BAN>`)
> - **Original Commits**: `908df48e45daae6ff23349122c15f3ac9d7861bb` (`fix(ai-service): fail closed without RAG evidence [BE-012]`) and `e9dc9a60b54614b11f9e3caad2f2c4eac1e05fac` (`docs(qa): record RAG audit delivery status`) on branch `fix/rag-fail-closed`
> - **Superseding PO Decisions integrated in RCV-01 (`specs/014-grounded-generation`) & RCV-02 (`specs/016-explicit-terminal-consistency`)**:
>   - **Open Decision #1 (`DEC-01`)**: **DECIDED → Option A** by PO (`2026-11-30`, re-confirmed `2026-12-01` G6/G7) — mandatory `>= 1` `COMPLETED` course teaching material with non-blank chunks; fail-closed on empty/error retrieval or unavailable provider; zero external knowledge/Web Grounding/canned fallback.
>   - **Open Decision #3 (`nextNodeId = null`)**: **SUPERSEDED by Terminal A** (`PR #109`, merged `2026-12-01`) — explicit terminal outcome nodes (`is_terminal = TRUE`, `options = []`) with non-null targets on every decision option.
>   - **Open Decisions #2 (`DEC-02`), #4 (`rag_min_similarity` evaluated threshold), and `DEC-03` (`BE-009` chunking unit)**: Remain **OPEN** (`BLOCKED-ON-DEC-03` for `chunker.py`).
> - **Current RCV-01 verification record**: See [`specs/014-grounded-generation/record.md`](../../specs/014-grounded-generation/record.md).

---

# RAG / Gemini Architecture Audit

**Audit baseline:** `origin/develop` at `1c7f735e5bf011b015a34836f75d98c9dafe6aa8`  
**Working branch:** `fix/rag-fail-closed`  
**Scope:** Trace document upload through ingestion, retrieval, Gemini generation, validation, and Backend persistence.  
**Overall conclusion:** **CẦN CẢI THIỆN**. The repository has a real PostgreSQL/pgvector retrieval pipeline and enforces course/material filters, but before this change it could generate an ungrounded canned case when no source chunks or AI key existed. That fail-open behavior is fixed here. Strict evidence sufficiency for non-empty but irrelevant chunks, live Gemini behavior, and durable source citations remain unverified/incomplete.

## Status summary

| Group | Status | Summary |
| --- | --- | --- |
| Document Pipeline & RAG | CẦN CẢI THIỆN | PDF/DOCX flow and pgvector retrieval exist; TXT is unsupported by the established upload contract, page provenance is lost, chunk sizing is character-based although architecture docs say tokens. |
| Strict Grounding | CẦN CẢI THIỆN | No Search/Web Grounding integration found. Empty retrieval, retrieval errors, and missing provider now fail closed. Prompt injection is mitigated with source-boundary neutralization and untrusted-source instructions, but model-only grounding cannot be proven from prompt instructions. Some pre-existing unrelated router error handlers still expose exception details. |
| Threshold & Guardrails | CHƯA ĐẠT | Top-K is implemented, but no evaluated similarity threshold or evidence sufficiency validator exists for non-empty, irrelevant chunks. No threshold was invented in this task. |
| Structured Outputs | ĐẠT CÓ ĐIỀU KIỆN | Gemini JSON response schema, Pydantic output validation, and graph validation exist. Knowledge tree is not the current generated structure: the workflow generates a decision tree. Provenance is returned by AI Service but not persisted by Backend. |
| Tests & Defensibility | CẦN CẢI THIỆN | Offline/unit and DB-isolation tests pass. Live Gemini, real embedding relevance, external-source exclusion at provider runtime, and performance/cost behavior were not exercised. |

## Findings and changes

| Area / location | Actual behavior on `origin/develop` | Status / impact | Action |
| --- | --- | --- | --- |
| Upload: `backend/src/modules/material/material.service.ts`, `MaterialService.uploadMaterial` | MIME allowlist accepts PDF and DOCX; checks course ownership and archives, uploads to MinIO, creates metadata, then calls AI ingestion. | Implemented. TXT is rejected by API contract and was not added. | Keep PDF/DOCX unless PO changes contract. |
| Extraction: `ai-service/app/ingestion/parser.py`, `DocumentParser` | Extracts PDF and DOCX; TXT MIME is unsupported. PDF pages are flattened into one string. | Implemented for current supported types. Page-to-chunk attribution is lost, so `page_number` is generally null. | Track page spans through chunk creation in a separately scoped change if citations require page-level evidence. |
| Ingestion: `ai-service/app/ingestion/service.py`, `ingest_document` | MinIO → parse → chunk → embed → transactional chunk replacement and completion status; failed ingestion is marked failed and stale chunks are removed. | Implemented. | No pipeline rewrite needed. |
| Chunking: `ai-service/app/ingestion/chunker.py`, `DocumentChunker.chunk` | Uses `RecursiveCharacterTextSplitter`; `use_tokens=False`; compose defaults are `RAG_CHUNK_SIZE=512`, `RAG_CHUNK_OVERLAP=64`. Size is characters, while `docs/ai/RAG-PIPELINE.md` describes tokens/64 token overlap. | Documentation/config semantics mismatch; retrieval quality impact not measured. | Correct documentation or explicitly approve token-based chunking after a representative corpus evaluation. No behavior change made. |
| Embeddings/storage: `ai-service/app/ingestion/embedder.py`, `ai-service/app/ingestion/vector_store.py`, Gemini provider | Embedding provider abstraction writes vectors to PostgreSQL/pgvector; Gemini embedding dimension is pinned at 768. Schema/index are configured for vector retrieval. | Implemented; actual Gemini calls were not exercised in this audit. | Verify with a configured test key and representative documents before claiming live integration. |
| Retrieval: `ai-service/app/retrieval/retriever.py`, `VectorRetriever.retrieve` | Embeds query; SQL filters `course_id`, optionally `material_id`, orders by cosine distance, and applies top-K (clamped 1–50). Similarity is returned but never thresholded. | Isolation/top-K implemented. Irrelevant top-K chunks can still reach Gemini. | Build labeled relevant/irrelevant and answerable/unanswerable evaluation queries, then set and justify a threshold with PO/AI owner. |
| Prompt/source boundary: `ai-service/app/retrieval/retriever.py`, `sanitize_sources_boundary` and `wrap_untrusted_sources`; `ai-service/app/generation/case_generator.py`, `_build_system_prompt` | Source tags are neutralized and source text is declared untrusted. Prompt now explicitly constrains factual claims to retrieved sources, disallows unsupported named facts, and distinguishes hypothetical teaching scenarios. | Mitigation implemented; prompt injection resistance is not a formal guarantee. | Keep source as data; add adversarial live-model cases once Gemini test credentials are available. |
| Fail-closed generation: `ai-service/app/generation/case_generator.py`, `_execute_generation`; `ai-service/app/generation/router.py` | Previously retrieval errors became an empty list and could still reach generation; empty retrieval could return a hard-coded mock case when provider key was absent. Now retrieval error raises a typed unavailable error; no nonblank chunks raises an insufficient-context error before provider selection; missing provider raises unavailable. Router maps these three new conditions to sanitized 503/422 responses. | Fixed; prevents fabricated success when there is no database evidence or provider. Existing timeout, validation, provider, and unexpected-error handlers elsewhere in this router can still include exception text in the response; this was not changed because it is outside the narrow fix and should be handled as a separate API/security hardening item. | No schema or database change. |
| Gemini external sources: `ai-service/app/providers/gemini_provider.py`, `generate_text` / `generate_structured` | Uses `GenerativeModel` without `tools` or Google Search grounding configuration. Repository search found no grounding/web-search integration in this flow. | No external grounding integration found in code. Model pretraining remains an inherent source of prior knowledge, constrained only by instructions and evidence validation. | Do not claim mathematical proof of source-only generation. For stronger guarantees, use validated claims/citations or extractive answers under an approved contract. |
| Structured output: `ai-service/app/providers/gemini_provider.py`; `ai-service/app/generation/schemas/`; `ai-service/app/generation/case_generator.py` | Sanitizes Pydantic JSON schema for Gemini response schema; output is Pydantic-validated and decision-tree graph validation is applied. | Implemented for decision tree generation. | Preserve decision-tree contract. A separate knowledge-tree / document-chat feature requires product/API approval. |
| Backend persistence/provenance: `backend/src/modules/case/case.service.ts`, `generateCase`; `backend/src/common/ai-client/ai-client.service.ts` | AI response carries source chunk IDs, but the Backend does not persist/use them when storing generated Case content. | Citation lineage is lost after generation; evidence cannot be reconstructed from Case response. | Needs PO/schema/API decision before adding persistence or response fields; no migration or contract change made. |
| Challenge support: `backend/src/common/ai-client/ai-client.service.ts`; `ai-service/app/challenge_support/assistant/service.py` | AI Service can accept optional `retrieved_context` and wraps it safely, but Backend does not provide it in the current Challenge Support call. Current feature is Socratic challenge support, not general RAG Q&A. | Not a document-grounded Q&A flow. | PO must decide whether this feature should retrieve course material and what response contract/citations it needs. |

## Safe code changes in this branch

- `ai-service/app/core/exceptions.py`: added typed errors for insufficient evidence, retrieval outage, and missing generation provider.
- `ai-service/app/generation/case_generator.py`: retrieval failure and empty evidence now stop generation; missing provider no longer returns a canned case; factual grounding and hypothetical-scenario constraints made explicit in system prompt.
- `ai-service/app/generation/router.py`: maps these states to sanitized API responses (`422 INSUFFICIENT_SOURCE_CONTEXT`, `503` for unavailable retrieval/provider).
- `ai-service/tests/test_case_generator.py`: covers empty retrieval, retrieval failure, and missing provider without calling the model or returning fabricated output.
- `ai-service/tests/test_generation/test_generation_api.py`: covers valid evidence/provider path and sanitized fail-closed responses.

## Tests and evidence

- AI Service full suite, Docker container, Python 3.12: **174 passed, 2 skipped, 1 warning**.
- Targeted generator/API suite: **25 passed**.
- Retrieval boundary, parser, chunker, embedder, vector-store, and pgvector isolation tests were included in the full suite; database isolation tests use deterministic synthetic embeddings, not live Gemini semantic quality.
- Live Gemini generation/embedding was **not tested**: `GEMINI_API_KEY` is not configured in this environment.
- No performance, token-cost, or external-provider behavior claim is made.
- Test command:

```powershell
docker compose run --rm --no-deps -e DEBUG=false -v 'D:/Capstone1/NDA/EduBranch-AI-rag-audit:/workspace/EduBranch-AI' -w /workspace/EduBranch-AI/ai-service --entrypoint python ai-service -m pytest -q -o log_cli=false --disable-warnings
```

## Open product / architecture decisions

1. **DEC-01:** Whether creating a Case must select at least one material. Preserved; no behavior change.
2. **DEC-02:** Whether idempotency is in-process or durable in the database. Preserved; no behavior change.
3. **`nextNodeId = null`:** Preserve current terminal-node semantics and all related decision-tree behavior.
4. No similarity/relevance threshold was selected without a labeled evaluation set and an agreed evidence sufficiency rule.
5. Whether to add TXT upload, page-level citation lineage persistence, material-grounded Challenge Support, or a knowledge-tree / general document-Q&A flow requires PO/API/schema decisions.

## Repository / delivery state

- Audit was based on freshly fetched `origin/develop`; local `develop` in the user's primary checkout was stale and was not modified.
- PR #102 was open during audit and concerns Backend case generation; it was not modified. Repo Jira mapping associates it with BE-015/EBA-311. No live Jira session was available; the repository Jira key-map snapshot was checked instead.
- This report and code changes are on `fix/rag-fail-closed`, isolated from the user's other checkout changes.
- Commit `908df48e45daae6ff23349122c15f3ac9d7861bb` was pushed to `origin/fix/rag-fail-closed`.
- No PR has been created, so CI status is not available. Open the PR creation page targeting `develop`: <https://github.com/HoangNam2464/EduBranch-AI/compare/develop...fix/rag-fail-closed?expand=1>.
- No Jira issue was created or marked Done.
