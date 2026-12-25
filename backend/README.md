# EduBranch AI — Backend Gateway

> **Document Class**: `[SUPPORTING GUIDE]` · **Authoritative Backend/DB Rules**: [`.agents/rules/03-engineering-and-task-standards.md`](../.agents/rules/03-engineering-and-task-standards.md), [`docs/architecture/SERVICE-BOUNDARIES.md`](../docs/architecture/SERVICE-BOUNDARIES.md), [`docs/database/DATA-MODEL.md`](../docs/database/DATA-MODEL.md)

Node.js 20 LTS (NestJS 10 + TypeScript) REST API Gateway for **EduBranch AI**. Serves as the sole public HTTP interface (`/api/v1/*`) and owns all authentication, RBAC, course/enrollment ownership, case lifecycle state machines, and relational persistence.

---

## Responsibilities

- Authentication & stateless JWT issuance (`LECTURER`, `STUDENT`, `ADMIN` roles; auth rate limiting)
- Course management, soft archiving (`PATCH /courses/:courseId/archive`), and invite-code student enrollments (`V5`)
- Teaching material uploads to MinIO (`common/minio/`) and async ingestion dispatch to internal AI Service
- Case lifecycle state machine (`DRAFT → REVIEWED → APPROVED → PUBLISHED`) & SQL-level `status = 'PUBLISHED'` student access gate (`INV-01`)
- Branching Study attempt traversal, retrospective reasoning capture, and immutable retry tracking (`attempt_number + 1`)
- Review Study single-submission lifecycle (`SUBMITTED → REVIEWED → REFLECTED`) and Lecturer qualitative feedback
- AI Challenge Support orchestration (`1–2` round hard cap, non-grading) & basic Learning-Flow statistics
- Internal HTTP integration to FastAPI AI Service (`common/ai-client/`, `X-Internal-API-Key`)

---

## Technology

- **Runtime & Framework**: Node.js 20+ · NestJS 10 · TypeScript (strict)
- **Database**: PostgreSQL 16 + pgvector using **raw parameterized SQL via `pg` Pool** (`src/common/database/database.service.ts`) — no ORM, no TypeORM
- **Migrations**: Sequential SQL (`backend/migrations/V1`–`V8`) applied by `MigrationRunner` under a PostgreSQL advisory lock (`infrastructure/postgres/migrations/` is an unexecuted stale copy)
- **Cache & Storage**: Redis 7 · MinIO S3 SDK · `@nestjs/axios` · `class-validator` / `class-transformer`

---

## Module Structure

> See [service boundaries](../docs/architecture/SERVICE-BOUNDARIES.md) for module responsibilities.

```text
backend/
├── migrations/                  ← Versioned SQL migrations checked by MigrationRunner
└── src/
    ├── app.module.ts            ← Root NestJS module
    ├── main.ts                  ← Bootstrap (Port 8080, prefix /api/v1, ValidationPipe, JwtAuthGuard, RolesGuard)
    ├── common/
    │   ├── ai-client/           ← Internal FastAPI AI Service client
    │   ├── config/              ← Startup environment validation
    │   ├── database/            ← pg Pool DatabaseService & advisory-locked MigrationRunner
    │   ├── health/              ← Health probe (/api/v1/health)
    │   ├── minio/               ← MinIO module and service re-export
    │   └── storage/             ← MinIO service implementation
    └── modules/                 ← admin, auth, user, course, material, case, branching-attempt, reasoning,
                                    challenge-support, review-study, lecturer-feedback, statistics, evaluation, notification
```

---

## Local Setup & Verification

1. Start PostgreSQL + pgvector, Redis, MinIO (from repo root)

```bash
docker compose up -d
```

2. Configure and run Backend Gateway

```bash
cd backend
cp .env.example .env
npm install
npm run start:dev
```

The gateway serves requests at http://localhost:8080/api/v1.

3. Build and run the tests

```bash
npm run build
npm test
npm run test:e2e
```

End-to-end tests require PostgreSQL and Redis. The live MinIO and AI suites skip when those services are unavailable.
