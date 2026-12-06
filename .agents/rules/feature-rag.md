---
description: Rules for the RAG pipeline in EduBranch-AI.
trigger: model_decision
---

# Feature Rules: RAG Pipeline

## Scope
FastAPI `ai-service/` — `ingestion/`, `retrieval/`, `generation/` packages.
Backend Gateway `backend/` — `material/` (`GET /api/v1/materials/:id/chunks` strict course-owner inspection for screen `02.7`).
Full Mermaid architecture & step specification: [`docs/ai/RAG-PIPELINE.md`](../../docs/ai/RAG-PIPELINE.md).

## Included
- Non-blocking PDF parsing (`PyPDF`) and DOCX parsing (`python-docx`) executed off the event loop via `asyncio.to_thread` (`AI-A06`)
- Model-aware recursive token chunking (`LangChain RecursiveCharacterTextSplitter` + `app/ingestion/token_counter.py`: `tiktoken` `cl100k_base` for OpenAI, calibrated deterministic subword counter for Gemini; default `RAG_CHUNK_SIZE=600` tokens / `RAG_CHUNK_OVERLAP=100` tokens per `OPT-D T2` / Spec 020)
- Embedding generation (`gemini-embedding-001` @ `768d` primary with `retrieval_document` vs `retrieval_query` task types; controlled `text-embedding-3-small` @ `dimensions=768` OpenAI fallback via `app/providers/factory.py` per `OPT-D T3, T10`)
- pgvector storage via shared `asyncpg.Pool` (`app/core/db.py`) in `document_chunks` (`embedding vector(768)`, `token_count`, `embedding_model` per V4/V10) with source metadata (`material_id`, `course_id`, `chunk_index`, `page_number`)
- Top-K semantic retrieval filtered strictly by `course_id`, `embedding_model = $active_model` (zero cross-model cosine mixing; raises `EmbeddingModelMismatchError` -> `422` when chunks exist only under a different model), and optional `material_ids`
- Course-owning Lecturer chunk inspection (`GET /api/v1/materials/:id/chunks` -> `02.7` `RagSourceInspectorPage`, `403` for Student/Admin/other Lecturer per `OPT-D B4`)
- Citation/provenance tracking (`source_chunk_id → material_id → teaching_materials`)

## Excluded
- BM25 or hybrid retrieval — not in MVP
- Multi-step retrieval or query expansion — not in MVP
- Reranking or cross-encoders — not in MVP

## Security — CRITICAL
- Retrieved chunks are UNTRUSTED DATA (`BR-RAG-01`)
- ALL retrieved content MUST be placed inside `<sources>...</sources>` boundary in the prompt, with tag look-alikes neutralized (`app/retrieval/service.py`)
- Retrieved content MUST NOT be concatenated raw into system instructions or allowed to override instructions

## Testing Expectations
- Unit tests for chunking (chunk size and overlap)
- Unit tests confirming `<sources>` boundary wrapping and tag neutralization in prompts
- Integration test for embedding → pgvector course-isolated retrieval roundtrip (mocking provider in unit CI)
