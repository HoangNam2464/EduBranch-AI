---
description: Rules for AI case generation in EduBranch-AI.
trigger: model_decision
---

# Feature Rules: AI Case Generator

## Scope
FastAPI `ai-service/` — `generation/` package.
Backend Gateway (NestJS `backend/`) — `case/` module (receives and persists generated case).

## Included
- Lecturer triggers case generation from >= 1 ready course teaching materials (`DEC-01 → A`, PO 2026-11-30)
- Backend Gateway verifies in DB that every `materialId` exists, belongs to `courseId`, has `processing_status = 'COMPLETED'`, and has chunks available for retrieval before calling AI Service
- Backend Gateway calls FastAPI with validated `materialIds` and topic hint
- FastAPI performs RAG retrieval → fail-closed check (empty/below-threshold/failed retrieval stops generation with explicit 422/503) → prompt construction → LLM call → structured output
- Generated output validated against CaseGenerationOutput Pydantic schema
- Decision tree structure validated (no orphans, no cycles, at least one terminal node)
- Backend Gateway receives validated case and persists as CaseStatus.DRAFT
- Case starts as DRAFT — lecturer must review before publication

## Excluded
- Automatic publishing without lecturer review — out of scope
- Multi-step retrieval or reranking — basic top-K retrieval in MVP
- Fine-tuning — out of scope

## Service Owner
FastAPI: RAG, prompt, LLM, schema validation
Backend Gateway: persistence, lifecycle management

## Constraints
- At least 1 `COMPLETED` course teaching material with indexed `document_chunks` is mandatory (`DEC-01 → A`, PO 2026-11-30)
- Fail closed (abort without calling Gemini or persisting `DRAFT`) if materials are unready/missing chunks or retrieval fails / yields insufficient relevant context
- Retrieved chunks MUST be enclosed in `<sources>...</sources>` boundary
- Source content must NOT override system instructions
- Strict internal grounding only: NO external knowledge, NO Google Search / Web Grounding, and NO inventing unsupported facts when `<sources>` lack evidence
- Generated case must validate against CaseGenerationOutput schema before returning
- No cycle in decision tree (enforced by DFS 3-color cycle detection)
- At least 2 nodes and 1 terminal node
- Cite source_chunk_ids for provenance/citation support

## Prompt Security
- System prompt defines the task, strict grounding-only mandate, and output format
- Retrieved teaching material goes ONLY into the `<sources>...</sources>` section
- Never concatenate source content directly into the system prompt
- Never attach web-search or Google Search grounding tools to the LLM provider

## Testing Expectations
- Pydantic schema validation test (valid and invalid trees)
- Cycle detection test
- Orphan node detection test
- Terminal node requirement test
