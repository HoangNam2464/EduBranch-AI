---
trigger: manual
---

# Engineering reference

## Backend

Use NestJS modules and validated DTOs. Preserve the public response and error contracts in `specs/*/contracts/`. Check session revocation, role, lecturer verification, ownership and student publication access on the server. Use parameterized SQL and scoped queries. Test denied access as well as success. Keep credentials, raw prompts, personal data and internal errors out of logs and responses.

The MinIO service re-exports the implementation in `common/storage/`. Check imports, re-exports and test entry points before deleting files. Production starts `dist/main.js`.

## Database

Use a single checked-out client for a transaction. Roll back failures and release the client. Preserve lock ordering, uniqueness, idempotency and audit consistency. Add a numbered SQL migration and update the [data model](../../docs/database/DATA-MODEL.md). Applied migration checksums must remain stable. Keep non-transactional DDL out of the migration runner. Test upgrades on isolated data with a recovery plan. See [database operations](../../docs/database/OPERATIONAL-BASELINE-GUIDE.md).

## AI service

Use the provider factory. Scope retrieval by course, ready material and embedding model. Escape source boundaries and wrap untrusted excerpts in `<sources>`. Validate structured output, citations and tree integrity before persistence. Preserve timeout budgets and distinguish provider failures from rejected output. See [retrieval](../../docs/ai/RAG-PIPELINE.md).

## Frontend

Use the shared API client, route builders, typed mappers and [UI conventions](01-ui-design-standards.md). Register new tests in the package test command where discovery is explicit. Check the applicable [CI workflow](../../.github/workflows/) for build and integration dependencies.
