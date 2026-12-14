---
paths:
  - "backend/**"
---
# Backend Gateway Notes — Claude Code

Authoritative backend standards and recurring-defect rules live in **`.agents/rules/03-engineering-and-task-standards.md` §2 & §7** (`Rule B1`–`B4`), **FND §3–§6**, `.agents/rules/feature-<domain>.md`, and active API contracts under `specs/*/contracts/`. Do not duplicate them here.

Use the isolated PostgreSQL and pgvector configuration in [Backend CI](../../.github/workflows/backend-ci.yml) for database tests. Keep local credentials and existing data separate from fixtures.
