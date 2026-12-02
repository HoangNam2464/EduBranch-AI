---
description: Rules for AI case generation in EduBranch-AI.
trigger: model_decision
---

# Feature Rules: AI Case Generator

## Scope
FastAPI `ai-service/` — `generation/` package.
Backend Gateway (NestJS `backend/`) — `case/` module (receives and persists generated case).

## Included
- Lecturer triggers case generation from **at least one** `COMPLETED` course teaching material with indexed non-blank chunks (`DEC-01 → A`, PO 2026-11-30 / 2026-12-01)
- Backend Gateway validates DTO (`400`), course ownership, material membership/readiness (`400` missing/foreign, `409` non-`COMPLETED`, `422` zero chunks) before calling FastAPI
- FastAPI performs scoped RAG retrieval (`course_id`, selected `material_ids`, `tm.processing_status = 'COMPLETED'`) → fail-closed check (non-empty non-blank chunks, optional `rag_min_similarity`) → prompt construction → LLM call → structured output
- Generated output validated against `CaseGenerationOutput` Pydantic schema and **Terminal A** DAG rules (explicit terminal outcome nodes with `options: []`, non-null option targets, no orphans, no cycles)
- Backend Gateway verifies non-empty `source_chunks` belong to the selected course materials in `document_chunks` before `INSERT` (`502` + full `ROLLBACK` on violation) and persists as `CaseStatus.DRAFT`
- Case starts as `DRAFT` — lecturer must review before publication

## Excluded
- Automatic publishing without lecturer review — out of scope
- Generating cases without course source materials, external web/Google Search grounding, or canned/mock fallback in production runtime (`DEC-01 → A`)
- Multi-step retrieval or reranking — basic top-K retrieval in MVP
- Fine-tuning — out of scope

## Service Owner
FastAPI: Scoped RAG retrieval, fail-closed context check, prompt, LLM, schema & DAG validation
Backend Gateway: DTO/readiness gates, provenance verification, transactional persistence, lifecycle management

## Constraints
- Retrieved chunks MUST be enclosed in `<sources>...</sources>` boundary (after neutralizing spoofed tags via `sanitize_sources_boundary`)
- Source content must NOT override system instructions; no external tools/Google Search grounding
- Fail closed (`422 INSUFFICIENT_SOURCE_CONTEXT` / `503 SOURCE_RETRIEVAL_UNAVAILABLE` / `503 AI_PROVIDER_UNAVAILABLE`) when chunks are empty/blank, retrieval errors occur, or provider is unavailable — zero canned fallback
- Generated case must validate against `CaseGenerationOutput` schema and Terminal A graph rules before returning
- No cycle in decision tree (enforced by DFS 3-color cycle detection)
- At least 2 nodes and 1 reachable explicit terminal outcome node (`is_terminal = TRUE`, `options = []`)
- Cite verified `source_chunks` (non-empty UUIDs belonging to selected course materials) for provenance; Gateway rejects empty/foreign `source_chunks` with `502` and rolls back

## Prompt Security
- System prompt defines the task and output format
- Retrieved teaching material goes ONLY into the `<sources>...</sources>` section
- Never concatenate source content directly into the system prompt

## Testing Expectations
- Pydantic schema validation test (valid and invalid trees)
- Cycle detection test
- Orphan node detection test
- Terminal node requirement test
