# EduBranch AI maintenance

React calls NestJS at `/api/v1`. NestJS owns authorization, transactions and business data. FastAPI is internal and handles ingestion, retrieval and AI requests. PostgreSQL uses pgvector, MinIO stores uploads.

## Making a change

- Trace the affected code and tests. Check the relevant contract in `specs/*/contracts/` or [feature documentation](docs/features/) when behavior is involved. Verify old comments, reports and agent conclusions against current evidence.
- Use Proposal V1.2 (held offline by the PO), [approved decisions](docs/mvp-scope/PO-SCOPE-DECISIONS.md) and the [Figma register](docs/mvp-scope/MVP-FIGMA-REGISTER.md) for product intent. Resolve technical details independently. Ask about unresolved business decisions or material risks.
- Keep authorization and ownership checks on the server. Students only see published cases. Lecturers approve content and evaluate students. AI creates drafts and never grades.
- Preserve unrelated edits, secrets, data and applied migrations. Add a migration for schema changes. Use isolated fixtures for tests that write data.

## Running and verifying

Follow [local setup](README.md) for environment variables. Run `docker compose up -d` and check `docker compose ps`. Use `npm test` in the affected Node service or `pytest` in `ai-service/`. Check changed UI in a browser. Report skipped and live checks separately.

Use a PR into `develop` with CI and Code Owner approval. Spec Kit is optional. Production requires separate approval for the exact SHA and a verified recovery plan. See [deployment and rollback](deploy/README.md).
