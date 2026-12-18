# EduBranch AI — System Architecture

> - **Document Class**: `[LIVING ARCHITECTURE / OPS SPEC]` · **Diagram SSOT**: Canonical 3-Tier Topology Diagram
> - **Implementation Status**: Full 3-Tier Architecture Active on `develop` (`Migrations V1..V29`, `28` domain tables + `schema_migrations`; see [`docs/PROJECT_OVERVIEW.md`](../PROJECT_OVERVIEW.md) for live per-feature verification status and external cloud credential boundaries)

---

## High-Level 3-Tier Architecture (Canonical Diagram)

```mermaid
flowchart TD
    subgraph Client ["Client Tier (Browser)"]
        FE["React 19 SPA + TypeScript + TailwindCSS v4\n• Local Typography: Plus Jakarta Sans + Inter (@fontsource/*)\n• Light-Only Academic Theme (#2A4E7F / #00A5F5) + VI/EN i18next\n• React + SVG Decision Tree Editor & Dual-Mode Learning Players\n• Global ErrorBoundary (/500) · Calls ONLY /api/v1/* via apiClient"]
    end

    subgraph Gateway ["Backend Gateway (Node.js 20 LTS + NestJS 11)"]
        BG["NestJS REST API Gateway (/api/v1/*)\n• Auth, JWT + Stateful Sessions (auth_sessions 8h/30d), OAuth/OIDC & Password Recovery\n• RBAC (LECTURER / STUDENT / ADMIN) + Verified Lecturer Gate (V11)\n• Courses (Archive/Restore), Invite Codes, Materials & RAG Chunk Proxy\n• Case Lifecycle, Immutable Versioning (v1->v2) & Deadlines / Late Policies\n• Branching Study (Pivotal Nodes, Retry Cap), Review Study, Feedback & Stats\n• 2-Round Challenge Orchestrator + 24H/2H Deduplicated Reminder Scheduler"]
    end

    subgraph Storage ["Persistence, Cache & Object Storage"]
        PG[("PostgreSQL 16 + pgvector\nSequential Migrations V1..V29 (28 Domain Tables)\n& HNSW vector(768) Index")]
        REDIS[("Redis 7\nHealth Probe & Transient Cache\n(Session Revocation Persisted in PG auth_sessions)")]
        MINIO[("MinIO S3 Object Storage\n(cgr.dev/chainguard/minio)\nPDF / DOCX Teaching Materials")]
    end

    subgraph InternalAI ["AI Service (Python 3.12 + FastAPI — Internal Network Only)"]
        AI["FastAPI AI / RAG Service (/internal/v1/*)\n• PDF (pypdf + OCR) / DOCX Parsing & LangChain RecursiveCharacterTextSplitter\n• Embeddings: local E5 on VPS, 768 dimensions\n• Course-Scoped pgvector Cosine Retrieval + <sources> Untrusted Wrapper\n• Grounded Case Generation (Branching DAG + Review Study) + 3-Color DFS\n• 2-Round Socratic Challenge Support & Zero-Grading Feedback Draft Suggest"]
    end

    subgraph Providers ["External LLM Providers & SMTP"]
        LLM["Google Gemini 3.5 Flash (google-generativeai SDK)\n/ OpenAI GPT-4o-mini Fallback (openai SDK)\nvia app/providers/factory.py"]
        SMTP["SMTP / Mailpit Relay\nPassword Recovery, OAuth Link & 24H/2H Reminders"]
    end

    FE -->|"HTTPS REST + Bearer JWT"| BG
    BG -->|"Parameterized Raw SQL (pg Pool)"| PG
    BG -->|"Cache / Health Ping"| REDIS
    BG -->|"S3 Object Stream"| MINIO
    BG -->|"Nodemailer SMTP"| SMTP
    BG -->|"Internal HTTP + X-Internal-API-Key"| AI
    AI -->|"asyncpg pgvector Cosine Query"| PG
    AI -->|"MinIO Object Read"| MINIO
    AI -->|"Structured JSON Schema + <sources>"| LLM
```

## Architecture & SDK Accuracy Notes (`JQA-11`)

1. **Frontend → Backend Gateway Only (`FND §3`)**: The React 19 SPA communicates exclusively with `/api/v1/*` on the NestJS Gateway. FastAPI (`ai-service`) is bound strictly to the internal Docker network (`expose: ["8000"]`, zero host port mapping in `docker-compose.yml`) and protected by constant-time `X-Internal-API-Key` verification.
2. **Deployment**. The VPS uses local E5 for embedding and Gemini for text generation. Changing embedding space requires re-indexing. OpenAI generation is subject to data approval.

   **Exact AI SDK & Provider Abstraction**: `ai-service` uses `google-generativeai` (`genai.GenerativeModel` with `gemini-3.5-flash` and `genai.embed_content_async` with `gemini-embedding-001` at `output_dimensionality=768`) as primary provider, plus `openai` (`AsyncOpenAI` with `gpt-4o-mini` and `text-embedding-3-small` at `dimensions=768`) behind `app/providers/factory.py`, paired with `V10` `embedding_model` and `token_count` metadata isolation (`idx_document_chunks_course_model (course_id, embedding_model)`) on `document_chunks`.
3. **Stateful Session & Cache Split**: Durable `Remember Me` (`8h` vs `30d`), immediate account-lock revocation, OAuth link tickets, and SHA-256 password-reset tokens are enforced transactionally in PostgreSQL (`auth_sessions`, `oauth_link_verifications`, `password_reset_tokens` — `V11`), while Redis 7 serves operational cache and readiness health checks (`/api/v1/health`).
4. **Untrusted Data & Pedagogical Guardrails**: Retrieved course chunks are wrapped inside `<sources>...</sources>` tags (`INV-05`), AI-generated cases always start in `DRAFT` (`INV-01` `WHERE status = 'PUBLISHED'` enforced in SQL for students), AI Challenge Support is hard-capped at `2` Socratic counter-question rounds, and AI Feedback Suggest produces non-persisted qualitative drafts with **Zero AI Grading**.

## See Also

- [ADR-001-TECHNOLOGY-STACK.md](ADR-001-TECHNOLOGY-STACK.md)
- [ADR-002-FRAMER-MOTION.md](ADR-002-FRAMER-MOTION.md)
- [ADR-003-FULL-COMPLETION-EXTENSIONS.md](ADR-003-FULL-COMPLETION-EXTENSIONS.md)
- [SERVICE-BOUNDARIES.md](SERVICE-BOUNDARIES.md)
- [DATA-FLOW.md](DATA-FLOW.md)
