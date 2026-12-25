# `QG4` Dossier — `BLOCK 05–06 / Spec 027` (`027-qa-governance-release-consolidation`)

- **Branch**: `chore/qa-governance-release-consolidation` (based on `origin/develop` @ `31c438b15eb756b5a65e6ca239ba455ad5a4d9cc`)
- **PO Authorization**: Consolidated Authorization & Continuous Delivery Directive (`2026-12-07` §4–§5).
- **Non-Spec Allowlist SHA-256 (`QG2-R2`, `32/32` paths)**: `bed026d83d6f7a62499096d2bd3bf4c827e5ef401142fea44ed454da7b51d28c`

## 1. Empirical Evidence Across All `Spec 027` Gates
1. **`QA_LIVE` Full Closure (`43/43` Backend + `3/3` AI Files [`5/5` Tests], `0` Skipped — `EBA-29, EBA-46`)**:
   - Fixed `F-QG2-09` in `ai-service/tests/test_generation/test_live_flow2.py` (real `gemini-embedding-001` `768d` embedding, `top_similarity = 0.716`) and `V11` verified-lecturer compatibility in `backend/test/helpers/qa-live.ts`, `reasoning-access.live.spec.ts`, and `feedback-stats.live.spec.ts`.
   - Executed `43/43` Backend `QA_LIVE` tests (`PASS`) and `5/5` AI `QA_LIVE` tests (`test_live_flow1.py`, `test_live_flow2.py`, `test_live_qa015.py` on isolated `rcv04_spec027_live` + real Gateway HTTP, `PASS`, `0` skips).
2. **`QA-016` Concurrent Load + RBAC + Controlled Live Gemini AI Telemetry (`EBA-81`)**:
   - Selective-ported `QA-016` from `13a99f9` (`Co-authored-by: Nguyen Duc Anh <EMAIL_GITHUB_CUA_BAN>`) onto `V1..V15`: **`10,498` requests, `0.00%` error rate, `161.89 req/s`, `p50 = 117.78 ms`, `p95 = 341.25 ms`**, `22/22` RBAC/ownership negative probes `PASS`, and `3/3` concurrent live Gemini AI feedback suggestions `HTTP 200` (`p50 = 5,645.82 ms`, `~1,816` tokens).
3. **`QA-018` WCAG 2.1 AA + Cross-Browser (`Chrome`, `Microsoft Edge Edg/158.0.0.0`, `390px` Mobile — `EBA-83`)**:
   - `84/84` Chrome sweeps (`42` screens × `VI/EN`) = `0px` horizontal overflow, `100.0%` explicit form-control & interactive button/link ARIA labeling, Lighthouse Accessibility `100/100` on `/` & `96/100` on `/login`, and `17/17` headed Microsoft Edge (`Edg/158.0.0.0`) + `390px` mobile checks `PASS` (`0` console errors, `0` unexpected HTTP `4xx`/`5xx`).
4. **`QA-019` Clean-Room Docker Install + `pg_dump` / `pg_restore` HNSW Drill (`EBA-84`)**:
   - Hardened `docker-compose.yml` (`cgr.dev/chainguard/minio:latest` + `user: "0:0"` + `/usr/bin/minio --version`), booted 6-service clean-room stack (`V1..V15`, `25` tables, `45` FKs), and verified `pg_dump -Fc` → `pg_restore` parity (`SNAPSHOT_DIFF_COUNT=0`, HNSW cosine `1.000000`) with `0` touch on PO volumes (`casetree-ai_postgres_data`, `eba_spec019_qg3_pgdata`).
5. **Living Docs, L10N, `QG2-R2` & Honest Remaining Boundaries**:
   - `check-doc-links.mjs`: `65` living docs, `328` links, `0` broken (`EXIT=0`).
   - `l10n-approval-check.mjs --release`: `2,329/2,329 APPROVED, 0 errors, 0 warnings` (`EXIT=0`).
   - `QG2-R2`: `3/3 [x]` `CHK001–CHK003`, `0` findings (`D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-027-2026-12-07\qg2\qg2-r2-review.md`).
   - Honest Open Gates Kept Separate (`4/105` Jira issues): `EBA-82` (`Human UAT` pending real human participants), `EBA-101` & `EBA-105` (Cloud Google/Microsoft OAuth credentials), and `EBA-106` (Workstream B academic docs paused per Final Directive §1), plus OpenAI Cloud key, Production SMTP, Figma Cloud quota, GitHub Ruleset `25134486` admin toggle, and PO release approval before `develop → main`.
