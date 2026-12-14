---
paths:
  - "ai-service/**"
---
# AI Service Notes — Claude Code

Authoritative AI rules and recurring-defect guardrails live in **`.agents/rules/03-engineering-and-task-standards.md` §4 & §7** (`Rule A1`–`A2`), **FND §3 & §6**, [`docs/ai/RAG-PIPELINE.md`](../../docs/ai/RAG-PIPELINE.md), [`docs/ai/REASONING-CHALLENGE-SUPPORT.md`](../../docs/ai/REASONING-CHALLENGE-SUPPORT.md), and feature rules (`feature-rag.md`, `feature-case-generation.md`, `feature-challenge-support.md`). Do not duplicate them here.

Use [AI Service CI](../../.github/workflows/ai-service-ci.yml) for Python, test dependencies and infrastructure settings. Report provider-backed checks separately from offline tests and skipped cases.
