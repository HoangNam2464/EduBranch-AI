# QA-016 — Cross-Role Integration, Security & Performance Load Test

> **Master Task:** `QA-016` (`EBA-81` / Master `EBA-432`) · **Sprint:** Sprint 4 — Learning & Review · **Release Sync:** `Spec 027` (`T002`)
> **Original Author & Baseline Run (`2026-11-28`):** **Nguyễn Đức Anh** (commit `13a99f9`)
> **Post-Consolidation `V1..V15` + Live Gemini AI Run (`2026-12-07`):** Executed on isolated 6-service Clean-Room stack (`eba-cleanroom-027`) with `QA016_WITH_LIVE_AI=1`.
> **Overall Verdict:** **PASS** for the local `50`-concurrent-student classroom workload, `22/22` RBAC/ownership boundary probes, and `3/3` concurrent Live Gemini AI qualitative draft calls (scoped strictly to local containerized infrastructure; no unsupported production SLA claimed).

---

## Part A — Post-Consolidation `V1..V15` + Live Gemini AI Benchmark (`2026-12-07`, `Spec 027`)

### A.1 Environment & Configuration (`eba-cleanroom-027`)

| Item | Value |
|---|---|
| Host & Engine | Windows 11 · Docker Compose 6-service clean-room project (`eba-cleanroom-027`) |
| Schema Baseline | PostgreSQL 16 + `pgvector` with **`15` sequential migrations (`V1..V15`)** (`24` domain tables + `schema_migrations`) |
| Services Under Test | NestJS 10 Gateway (`cr027_backend` `:58082`), FastAPI AI (`cr027_ai_service`), PostgreSQL 16 (`cr027_postgres`), Redis 7 (`cr027_redis`), Chainguard MinIO (`cr027_minio`), Nginx/React 19 (`cr027_frontend`) |
| Concurrent Users | `50` enrolled `STUDENT` virtual users (`qa016.student.01..50`) + `1` owner `LECTURER` (`5` read sessions) + `1` foreign `LECTURER` (`VERIFIED` under `V11`) |
| Ramp & Soak Profile | Ramp `1 → 10 → 25 → 50` concurrent Student VUs, followed by **`60`-second `50`-VU steady-state soak** |
| Stage 4 Live AI Profile | `3` concurrent `POST /api/v1/lecturer-feedback/suggest` calls against completed student attempts using live Google Gemini (`gemini-3.1-flash-lite`, Zero AI Grading) |

### A.2 Stage-by-Stage Throughput & Latency (`10,498` Functional Requests · `0.00%` Error Rate)

| Stage | Student Concurrency | Duration | Requests | Functional `p50` | Functional `p95` | Throughput | Failed Requests |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ramp 1 | `1` | `0.29 s` | `10` | `10.07 ms` | `230.96 ms` | `34.31 req/s` | `0` |
| Ramp 2 | `10` | `0.90 s` | `72` | `28.80 ms` | `671.66 ms` | `80.20 req/s` | `0` |
| Ramp 3 | `25` | `1.13 s` | `174` | `38.71 ms` | `790.02 ms` | `153.54 req/s` | `0` |
| Ramp 4 (+ `22` Security Probes) | `50` | `2.08 s` | `362` | `139.50 ms` | `815.89 ms` | `173.92 req/s` | `0` |
| **60s Steady-State Soak** | **`50`** | **`61.12 s`** | **`9,894`** | **`117.78 ms`** | **`341.25 ms`** | **`161.89 req/s`** | **`0`** |

During the `61.12 s` soak, the `50` concurrent students completed **`1,579` full end-to-end Branching Study traversals** (start attempt → root choice → terminal choice → `GET /branching-attempts/:id` Journey Review) alongside **`140` concurrent Lecturer read cycles**, with **`0` failed virtual users** and **`0` HTTP 5xx/429 errors**.

### A.3 Per-Endpoint Latency Breakdown (`V1..V15`)

| Endpoint Operation | Requests | `p50` | `p95` | `p99` | `Max` | Errors |
|---|---:|---:|---:|---:|---:|---:|
| Student Course Case list (`GET /courses/:id/cases`) | `1,665` | `69.14 ms` | `166.90 ms` | `249.43 ms` | `789.73 ms` | `0` |
| Student published Case detail (`GET /cases/:id`) | `1,665` | `58.67 ms` | `116.83 ms` | `168.13 ms` | `184.09 ms` | `0` |
| Create Branching Attempt (`POST /cases/:id/branching-attempts`) | `1,665` | `288.95 ms` | `441.70 ms` | `566.82 ms` | `647.09 ms` | `0` |
| Choose root option (`POST /branching-attempts/:id/step`) | `1,665` | `191.60 ms` | `361.70 ms` | `476.50 ms` | `633.45 ms` | `0` |
| Choose terminal option (`POST /branching-attempts/:id/step`) | `1,665` | `207.26 ms` | `317.16 ms` | `369.30 ms` | `563.18 ms` | `0` |
| Journey Review (`GET /branching-attempts/:id`) | `1,665` | `96.75 ms` | `202.28 ms` | `250.87 ms` | `273.15 ms` | `0` |
| Retrospective Reasoning update (`PUT /reasoning/:id`) | `3` | `10.32 ms` | `11.20 ms` | `11.20 ms` | `11.20 ms` | `0` |
| Lecturer owned-Course list (`GET /courses`) | `150` | `45.57 ms` | `110.77 ms` | `114.15 ms` | `114.16 ms` | `0` |
| Lecturer owned-Course Case list (`GET /courses/:id/cases`) | `150` | `52.84 ms` | `156.23 ms` | `637.71 ms` | `651.96 ms` | `0` |
| Lecturer owned Case detail (`GET /cases/:id`) | `150` | `58.22 ms` | `177.46 ms` | `236.56 ms` | `236.80 ms` | `0` |
| Student logins + `auth_sessions` write (`POST /auth/login`) | `50` | `810.22 ms` | `1,834.73 ms` | `1,923.96 ms` | `1,923.96 ms` | `0` |
| **Live Gemini AI Feedback Draft (`POST /lecturer-feedback/suggest`)** | **`3`** | **`5,645.82 ms`** | **`11,898.81 ms`** | **`11,898.81 ms`** | **`11,898.81 ms`** | **`0`** |

### A.4 Authentication, RBAC & Ownership Under `50`-VU Contention (`22 / 22 PASS`)
- `5 / 5` missing-token probes → **`401 Unauthorized`** (`p95 = 9.63 ms`)
- `5 / 5` Student attempts to list Lecturer-only `/courses` → **`403 Forbidden`** (`p95 = 43.12 ms`)
- `5 / 5` Student direct reads of `DRAFT` case (`INV-01`) → **`403 Forbidden`** (`p95 = 46.50 ms`)
- `5 / 5` Student attempts to call `/cases/generate` → **`403 Forbidden`** (`p95 = 19.90 ms`)
- `1 / 1` non-owner `VERIFIED` Lecturer direct Case read → **`403 Forbidden`** (`122.60 ms`)
- `1 / 1` non-owner `VERIFIED` Lecturer Course Case list → **`403 Forbidden`** (`130.89 ms`)

### A.5 Stage 4 Controlled Live Gemini AI Telemetry & Container Resources (`153` Samples/Container)

- **Live AI Latency & Token Telemetry (`3` Concurrent Calls)**:
  - Wall-clock completion for all `3` concurrent calls: **`11,899.08 ms`** (`min = 4,349.46 ms`, `p50 = 5,645.82 ms`, `max = 11,898.81 ms`, `0` errors).
  - Model observed: `gemini-3.1-flash-lite` (qualitative Vietnamese feedback drafts of `1,302`, `1,059`, and `1,299` characters; `0` scores/grades).
  - Estimated token consumption (`~4 chars/token` heuristic over prompt envelope + measured completion text): **`~900` input tokens + `~916` output tokens = `~1,816` total tokens** across `3` drafts (`~605` tokens/request; negligible sub-cent cost on Gemini Flash-Lite tier).
- **Container Resource Summary (`153` `docker stats` samples per container)**:

| Container | Average CPU | `p95` CPU | Peak CPU | Peak Memory |
|---|---:|---:|---:|---:|
| `cr027_backend` | `71.84%` | `240.27%` | `525.31%` | `89.64 MiB` |
| `cr027_postgres` | `37.10%` | `72.17%` | `76.69%` | `161.20 MiB` |
| `cr027_ai_service` | `2.48%` | `7.60%` | `68.40%` | `85.64 MiB` |
| `cr027_minio` | `3.47%` | `32.79%` | `38.15%` | `75.70 MiB` |
| `cr027_redis` | `0.92%` | `4.84%` | `6.19%` | `3.91 MiB` |
| `cr027_frontend` | `0.25%` | `3.68%` | `4.33%` | `10.74 MiB` |

- **Evidence Files**:
  - [`docs/qa/evidence/QA-016/load-summary.json`](evidence/QA-016/load-summary.json) — compact stage, endpoint, security & Live AI telemetry JSON.
  - [`docs/qa/evidence/QA-016/container-resource-summary.json`](evidence/QA-016/container-resource-summary.json) — per-endpoint percentiles & `153`-sample Docker CPU/RAM telemetry.
  - `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-027-2026-12-07/qa-016/load-results.json` — full per-request raw log (`10,529` request records + `918` raw container samples).

---

## Part B — Original Baseline Load Test Record (`2026-11-28`, Author: Nguyễn Đức Anh, `13a99f9`)

> *Preserved below verbatim for attribution and historical comparison against `Part A` above.*

> **Master Task:** EBA-432 · **Sprint:** Sprint 4 — Learning & Review
> **Run date:** 2026-11-28 (Asia/Saigon), 02:50–02:51
> **Branch:** feature/material-backend · **API:** local Docker Compose stack
> **Scope:** HTTP API integration, authentication/RBAC/ownership and a 50-Student load profile. No production systems were used.

### Result (`2026-11-28` Baseline)

**PASS WITH CONDITIONS for the tested local API workload.** The run completed the 50-Student steady-state profile with zero unexpected API errors and all authorization probes returned their expected status. This is an observation about this machine, local configuration and one Branching Study fixture; it is not an SLA or a guarantee for a production classroom.

### Baseline Load Results (`2026-11-28`)

| Student concurrency | Duration | Requests | Successful flow p95 | Errors |
|---:|---:|---:|---:|---:|
| 1 | 0.23 s | 10 | 185.14 ms | 0 |
| 10 | 0.62 s | 72 | 398.48 ms | 0 |
| 25 | 0.91 s | 174 | 607.55 ms | 0 |
| 50 | 1.32 s | 362 | 408.30 ms | 0 |
| 50 steady state | 60.93 s | 11,925 | 177.65 ms | 0 |

Steady-state throughput was **195.73 requests/second** (`1,915` student flows, `145` Lecturer read cycles, `12,523` functional requests with **`0.00%` error rate**, `22/22` RBAC checks `PASS`). The single condition from `2026-11-28` (*no live AI calls measured*) is now closed in **Part A (`2026-12-07`)** above.

### Reproduction Commands (`V1..V15`)

1. Seed disposable identities & fixture: `psql -v ON_ERROR_STOP=1 -U edubranch -d edubranch_ai < scripts/qa-016/seed-load-users.sql`
2. Run load + Live AI benchmark: `QA016_WITH_LIVE_AI=1 node scripts/qa-016/load-test.mjs`
3. Generate resource summary: `node scripts/qa-016/summarize-results.mjs`
4. Clean up disposable load rows: `psql -v ON_ERROR_STOP=1 -U edubranch -d edubranch_ai < scripts/qa-016/cleanup-load-users.sql`
