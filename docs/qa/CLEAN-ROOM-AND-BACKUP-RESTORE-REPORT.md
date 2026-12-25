# QA-019 — Clean-Room Docker Install & PostgreSQL `pg_dump` / `pg_restore` Verification Report

> **Master Task**: `QA-019` (`EBA-84`) · **Spec**: `BLOCK 05–06 / Spec 027` (`T003`)
> **Execution Date**: `2026-12-07` · **Branch**: `chore/qa-governance-release-consolidation`
> **Verdict**: **PASS** (`6/6` containers healthy out-of-the-box from `docker-compose.yml`, `15/15` sequential SQL migrations applied automatically, `0` schema/row/FK/HNSW vector differences after custom-format `pg_dump` → `pg_restore`)

---

## 1. Objective & Scope

1. **Zero-Friction Clean-Room Install (`FR-003`)**: Verify that a fresh Docker Compose project (`eba-cleanroom-027`, empty volumes, zero override files) boots all 6 EduBranch-AI services cleanly on the first command after migrating `minio` in [`docker-compose.yml`](../../docker-compose.yml) to the maintained public distroless image `cgr.dev/chainguard/minio:latest` (`user: "0:0"`, healthcheck `["CMD", "/usr/bin/minio", "--version"]`).
2. **PostgreSQL 16 + `pgvector` HNSW Backup & Restore Drill (`QA-019`)**: Verify that `pg_dump -Fc` and `pg_restore` preserve `100%` of relational tables (`25` tables = `24` domain tables + `schema_migrations`), foreign keys (`45` FKs), row counts, 768-dimensional `gemini-embedding-001` vectors, and `pgvector` HNSW cosine similarity index plans without touching existing developer/PO Docker volumes.

---

## 2. Clean-Room Boot Verification (`6/6` Services `(healthy)`)

### 2.1 Command Executed
```powershell
docker compose --env-file D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-027-2026-12-07\cleanroom.env `
  -p eba-cleanroom-027 -f docker-compose.yml up -d --build
```

Exit code: 0

### 2.2 Container Health Matrix

| Service | Container | Image | Port Mapping (Isolated Clean-Room) | Health Status |
|---|---|---|---|---|
| PostgreSQL 16 + `pgvector` | `cr027_postgres` | `pgvector/pgvector:pg16` | `55434 -> 5432/tcp` | `Up (healthy)` |
| Redis 7 | `cr027_redis` | `redis:7-alpine` | `56381 -> 6379/tcp` | `Up (healthy)` |
| MinIO S3 Storage | `cr027_minio` | `cgr.dev/chainguard/minio:latest` | `59004 -> 9000/tcp`, `59005 -> 9001/tcp` | `Up (healthy)` |
| Internal AI / RAG Service | `cr027_ai_service` | `eba-cleanroom-027-ai-service` | Internal `8000/tcp` only (`FND §3`) | `Up (healthy)` |
| Backend API Gateway | `cr027_backend` | `eba-cleanroom-027-backend` | `58082 -> 8080/tcp` | `Up (healthy)` |
| Frontend Web App (SPA) | `cr027_frontend` | `eba-cleanroom-027-frontend` | `55176 -> 80/tcp` | `Up (healthy)` |

### 2.3 Live Readiness Probes
- **Backend Health (`GET /api/v1/health`)**: `HTTP 200` — `{"status":"UP","services":{"database":"UP","redis":"UP"},"timestamp":"2026-12-06T22:33:34.322Z"}`
- **Frontend SPA (`GET /`)**: `HTTP 200` (`677` bytes `index.html` served via Nginx reverse proxy)
- **Sequential Migrations (`MigrationRunner`)**: `MIGRATION_COUNT=15` (`V1__init_schema.sql` through `V15__case_deadlines_and_notifications.sql`), `TABLE_COUNT=25`, `FK_COUNT=45`.

---

## 3. PostgreSQL `pg_dump` / `pg_restore` & `pgvector` HNSW Drill

### 3.1 Pre-Dump Academic & Vector Dataset
- Applied idempotent university seed dataset (`4` users across `ADMIN`/`LECTURER`/`STUDENT`, `2` courses `BUS302` & `LAW204`, `1` enrollment, `2` published cases across `BRANCHING_STUDY` & `REVIEW_STUDY`, `4` decision/terminal nodes, `4` options).
- Generated and inserted `1` live `768`-dimensional `gemini-embedding-001` chunk (`chunk_id = 88888888-8888-4888-8888-888888888801`) on `teaching_materials` (`77777777-7777-4777-8777-777777777701`).

### 3.2 Backup & Restore Commands
Custom-format compressed backup inside PostgreSQL 16 container (89,973 bytes)

```bash
pg_dump -Fc -U edubranch -d edubranch_ai -f /tmp/edubranch_backup.dump
```

Isolated restore into fresh database edubranch_restored_drill

```bash
psql -v ON_ERROR_STOP=1 -U edubranch -d postgres \
  -c "DROP DATABASE IF EXISTS edubranch_restored_drill;" \
  -c "CREATE DATABASE edubranch_restored_drill;"
pg_restore -U edubranch -d edubranch_restored_drill --no-owner --no-privileges /tmp/edubranch_backup.dump
```

### 3.3 Pre-Dump vs. Post-Restore Parity Verification (`SNAPSHOT_DIFF_COUNT=0`)

| Verification Metric | Pre-Dump (`edubranch_ai`) | Post-Restore (`edubranch_restored_drill`) | Parity |
|---|---|---|---|
| Base tables in `public` | `25` (`24` domain + `schema_migrations`) | `25` (`24` domain + `schema_migrations`) | **100% Match** |
| Foreign key constraints | `45` | `45` | **100% Match** |
| Applied migrations (`schema_migrations`) | `15` (`V1..V15`) | `15` (`V1..V15`) | **100% Match** |
| Seeded domain rows (`users`, `courses`, `course_enrollments`, `cases`, `case_nodes`, `case_options`, `teaching_materials`, `document_chunks`) | `4 / 2 / 1 / 2 / 4 / 4 / 1 / 1` | `4 / 2 / 1 / 2 / 4 / 4 / 1 / 1` | **100% Match** |
| `vector_dims(embedding)` & self-cosine similarity | `768` dims · `1.000000` | `768` dims · `1.000000` | **100% Match** |
| `pgvector` HNSW planner verification (`enable_seqscan = OFF`) | `Index Scan using idx_document_chunks_embedding on document_chunks` | `Index Scan using idx_document_chunks_embedding on document_chunks` | **100% Match** |

---

## 4. Evidence Artifacts

- `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-027-2026-12-07/qa-019/01-cleanroom-up.log`
- `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-027-2026-12-07/qa-019/02-containers-healthy.log`
- `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-027-2026-12-07/qa-019/03-http-probes.log`
- `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-027-2026-12-07/qa-019/04-seed-demo.log`
- `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-027-2026-12-07/qa-019/05-pre-dump-snapshot.log`
- `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-027-2026-12-07/qa-019/06-pg-restore.log`
- `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-027-2026-12-07/qa-019/07-post-restore-snapshot.log`
- `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-027-2026-12-07/qa-019/edubranch_backup.dump` (`89,973` bytes)
