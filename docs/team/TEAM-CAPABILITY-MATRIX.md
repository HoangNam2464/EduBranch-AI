# EduBranch-AI — Team Capability Matrix

> **RCV-02 update 2026-11-30:** Terminal A implementation and verification are in [spec016](../../specs/016-explicit-terminal-consistency/record.md), isolated worktree baseline1c7f735. Original candidates/authors and historical statuses below are preserved; recovery work is separate. No merged/release/JiraDone claim. Scope remains18approvedtasks, no migration/automaticrepair/unrelatedPR103hunks.

> - **Document Class**: `[LIVING RECONCILIATION RECORD]` (Reconciled `2026-11-29` against `origin/develop` `d03e369`, PRs `#1`–`#105`, `origin/feature/material-backend` `13a99f9`, and live Jira `EBA` `105` canonical issues after consolidating/deleting `EBA-107`–`EBA-121`; Jira `EBA` assignments preserved verbatim)

> **Status**: Living reconciliation record (`2026-11-29`; replaces `2026-11-21/22` historical snapshot) · **Owner**: PO · **Used by**: `CLAUDE.md`, `AGENTS.md`, Wave 2 planning.
> **Sources**: Live Jira `EBA` assignees (105 canonical issues `EBA-1`–`EBA-106`, `docs/04_JIRA/JIRA-KEY-MAP.md`), `git log` on `origin/develop` (`d03e369`) and `origin/feature/material-backend` (`13a99f9`), GitHub PRs `#1`–`#105` (`#100`, `#101`, `#99` merged; `#102`–`#105` open), `docs/02_SPRINT-TASKS.md`.
> **Rules**: Assignments are facts from Jira; git authorship is a fact from git; proposed Wave 2 ownership in §3 is `[PROPOSED — WAITING PO]` and never alters Jira Assignee or `.github/CODEOWNERS`. Never attribute `THT154` (`thangth.23ns@…`) or assign new work to `Ngoc Duc` without PO confirmation.
> **GitHub & test evidence per member and task**: [`docs/team/MEMBER-CONTRIBUTION-EVIDENCE.md`](MEMBER-CONTRIBUTION-EVIDENCE.md).

## 1. Members and evidence

| Member (Jira) | GitHub / git identity | Jira scope (count · SP) | Reconciled code & test evidence (`2026-11-29`) | Open / superseded work |
|---|---|---|---|---|
| **Nam Hoàng** | `HoangNam2464` (git: `HoangNam2464` / `Nguyễn Hoàng Nam`) — PO, sole Code Owner (`.github/CODEOWNERS`) | DES-001…015, QA-001…016, QA-018, QA-020…023, BE-007…010, BE-012, BE-014, BE-015, BE-027, BE-033 (45 · 176 SP) | Baseline architecture, governance/docs, RAG pipeline, case generation, FE rebuild (`FE-025`), Sprint 3–4 BE (`BE-017`, `BE-025/026/028`, `BE-027`, `BE-029`), QA suites, and recovery Wave 1 (`#99`, `#100`, `#101` **MERGED**; `#102`–`#105` **OPEN**) | PRs `#102`–`#105` **OPEN** (awaiting Code Owner review & PO decision/merge order; `#77`, `#79`–`#81`, `#99`–`#101` already merged into `develop`) |
| **Đức Anh Nguyễn** | `DucAnh1906` (git on `feature/material-backend`: `Nguyen Duc Anh <EMAIL_GITHUB_CUA_BAN>` — identity not configured) | BE-001…003, BE-005, BE-013, BE-016…026, BE-028…032, BE-034, OPS-001…003 (25 · 106 SP) | `QA-016` commit `13a99f9` (2026-11-28) on `origin/feature/material-backend`: 7 non-overlapping files (load test `50` concurrent students / `12,523` functional requests / `0.00%` unexpected error rate + `22/22` auth/RBAC/ownership probes; `AI calls = 0`, `LLM token/cost = NOT MEASURED` → `PASS WITH CONDITIONS`). Earlier commits on `origin/feature/material-backend` (`8c2a131` `BE-024`, `c1e64d3` `BE-025`) are `SUPERSEDED` on `develop` | PR `#59` CLOSED without merge; `origin/feature/material-backend` (`13a99f9`) has no PR (`SUPERSEDED` overall — DO NOT merge whole branch; cherry-pick only the 7 `QA-016` files after Wave 1 merges) |
| **Baohy Nguyenduc** | `Baohy-14` (git: `nguyenducbaohy22`) | FE-001, FE-008, FE-010, FE-012…017, FE-021, FE-023, FE-025, FE-028, FE-030, FE-031 (15 · 65 SP) | `FE-001` (`#7`), `FE-021` (`#64`), `FE-030` (`#66`), `FE-031` (`#67`) merged on `develop` (plus `FE-025` rebuilt & recovered in PR `#101`/`#104`) | PRs `#33`–`#37`, `#41`–`#47`, `#56`, `#57` CLOSED without merge (`SUPERSEDED`) |
| **Hướng Nguyễn** | `Myth28-De` (git: `Nguyen Duc Huong`) | FE-002…007, FE-009, FE-011, FE-018…020, FE-022, FE-024, FE-026, FE-027, FE-029, FE-032 (17 · 65 SP) | `FE-002` (`#20`), `FE-018` (`#63`), `FE-024` (`#71`), `FE-019` (`#68`), `FE-020` (`#69`), `FE-022` (`#70`), `FE-026` (`#72`), `FE-027` (`#73`), `FE-032` (`#75`), `FE-029` (`#89`), và VQA Round 4 (`#101`) đã merged trên `develop`; `FE-006` responsive ở PR `#104` | PR `#74` CLOSED/SUPERSEDED by `#89`; `FE-029`/`FE-019`/`FE-020`/`FE-024`/`FE-032` `test:visual`, EN `APPROVED` & Wave 2 `1024px` remain open |
| **Ngoc Duc** | `UNKNOWN` (no GitHub/git identity matched) | QA-017 UAT, QA-019 release readiness, QA-024 test-case docs & user guide (3 · 11 SP) | No verified commit or PR found on `develop` or remote branches (`2026-11-29`) | No Wave 2 code/QA implementation assigned without PO confirmation |

Also seen: git identity `THT154` (`thangth.23ns@…`) authored one merged commit (`f6436a8`, material CRUD ownership gates, `BE-005` scope). Which Jira member it belongs to remains `UNKNOWN`; do not attribute or assign tasks to it without explicit PO confirmation.

**INFERENCE (needs PO confirmation)**: the active delivery roles remain Product/Design + Architecture/AI/QA lead (Nam), Backend/Load QA (Đức Anh — `QA-016` verified, proposed Wave 2 BE/OPS owner once unlocked), Frontend A — app shell, student flows, admin (Baohy), Frontend B — public/auth, lecturer screens, feedback/statistics (Hướng). Jira assignment and git authorship differ for many Sprint 3–4 BE tasks; this file reports both and changes neither.

## 2. Role playbooks (what Claude does when a task needs the role)

Each playbook lists scope, task groups, tools, domain knowledge, workflow, files, output standard, tests, handoff and common mistakes. Global rules (FND, policy, workflow, CLAUDE.md) always apply.

### 2.1 Product / Business Analyst (Nam's planning work; any task with unclear AC)
- **Scope**: requirements, AC, scope boundaries, traceability Proposal V1.2 → feature doc → Jira → spec.
- **Tasks**: Jira AC rewrites, Spec Kit Specify/Clarify, gap analysis spec ↔ code, backlog audits.
- **Knowledge**: FND §1, §4–§6; `docs/features/`; `docs/mvp-scope/` (PSD, OPD); `.agents/rules/feature-*.md`.
- **Workflow**: read source → list AC by ID → mark `[ĐỀ-XUẤT]` for new AC → one question per open decision (AGENTS.md rule 5) → record in `specs/NNN/record.md`.
- **Output standard**: every statement has a source ID or tag (`[DỮ-KIỆN]`, `[ĐỀ-XUẤT]`, `[CHƯA-QUYẾT]`, `[PO-ĐÃ-XÁC-NHẬN]`); no invented route, field or rule.
- **Mistakes to avoid**: treating code as requirement; closing an OPD; confusing Master Task ID with Jira key.

### 2.2 UI/UX Designer (DES-001…015 owner: Nam)
- **Scope**: Figma page `EduBranch AI – Screens`, R01 tokens, screen states, UX copy (Vietnamese source).
- **Tasks**: frame review, design direction, UI audit (KEEP/IMPROVE/REDESIGN), state coverage, UX writing.
- **Tools**: Figma MCP read-only (edit only with PO approval), Playwright screenshots, `docs/design/`.
- **Knowledge**: R01 (single design source), `docs/05_FIGMA.md`, `docs/design/DESIGN-DIRECTION.md`, pedagogy guardrails (no grading UI, consequences only in review).
- **Output**: annotated audit with screenshots, measurable deltas (px, %), token-level proposals marked PROPOSED.
- **Mistakes**: changing brand colours; dark mode; sparkle/chat AI imagery; one layout for every screen; redesign without a real problem.

### 2.3 Frontend Developer (Baohy, Hướng)
- **Scope**: `frontend/` React 19 + TS + Tailwind v4; screens per Figma; API integration.
- **Tasks**: FE-0xx screen tasks, shared components in `src/components/ds` and `feedback`, services/mappers, i18n.
- **Files**: `src/pages/<domain>/`, `src/layouts/shell/`, `src/services/`, `src/locales/{vi,en}.json`, `src/routes/paths.ts`.
- **Workflow**: Spec Kit for screens (workflow §1) → reuse DS → real API only → all states → i18n + l10n registry → lint/test/build → Visual QA at 1440px.
- **Tests**: `npm run lint`, `npm test` (register new spec in `package.json`), `npm run build`, `npm run test:visual`.
- **Handoff**: PR with Figma/app comparison images, l10n check output, known gaps.
- **Mistakes seen in this repo**: hard-coded fallback data (Admin Dashboard), strings outside i18n, commit tagged with the wrong task ID (`[BE-033]` on FE-029, `[D-05]`), fixed widths that break at 1440px.

### 2.4 Backend Developer (Đức Anh)
- **Scope**: `backend/` NestJS gateway, raw SQL, migrations, auth/RBAC, ownership, business invariants.
- **Tasks**: BE-0xx APIs, migrations, e2e role matrices, OPS-001…003 infrastructure.
- **Workflow**: contract first (`specs/*/contracts/`) → DTO validation → ownership in SQL → transaction for multi-table writes → unit + e2e + role-matrix + live SQL where constraints matter.
- **Tests**: `npm run build`, `npm test`, `npm run test:e2e`, `test:matrix`, `test:regression`, `QA_LIVE=1` live suites.
- **Mistakes**: unconfigured git identity; task IDs as Master IDs (`[EBA-418]`); long-lived branches that diverge from `develop` (PR #59).

### 2.5 AI Engineer (BE-007…015, BE-027 owner: Nam)
- **Scope**: `ai-service/` FastAPI, providers, ingestion, retrieval, generation, challenge support.
- **Workflow**: Pydantic schema first → provider via `factory.py` → `<sources>` boundary → validation and bounded retries → tests with mocked providers.
- **Guardrails**: AI never grades; max 2 rounds; DAG validation before returning a case; course isolation in retrieval.
- **Tests**: `pytest` on Python 3.12; live tests only with keys; keep tests pointing at real call sites after refactors (QA-006 AC3 test broke after BE-015).

### 2.6 QA / DevOps (QA-001…023: Nam; QA-017, 019, 024: Ngoc Duc; OPS: Đức Anh)
- **Scope**: test strategy, API/integration/security tests, Visual QA, CI, environments, UAT, release.
- **Workflow**: matrix per AC (positive, negative, boundary, ownership, role) → run on a clean DB → record command, exit code, SHA → QG7 after merge → evidence in Jira.
- **Tools**: Jest/supertest, pytest, Playwright (visual + e2e), local Postgres/Redis (cloud sessions) or Docker compose.
- **Mistakes**: counting skipped live suites as passed; Visual QA budgets measured on one OS only; Done without QG7.

## 3. Dependencies & Proposed Wave 2 Ownership (`PROPOSED — WAITING PO`)

- **Wave 1 Gate (`#102–#105` remaining)**: `#100`, `#101`, `#99` are merged (`d03e369`); `#102`–`#105` await `@HoangNam2464` Code Owner resolution (`OPS-DEC-01`) under Ruleset `#25134486`.
- **FE dependencies**: `FE-006` chunk viewer → `BE-PROP-1` (`DEC-06`); `FE-031` weekly activity chart → `BE-032` weekly series (`DEC-06`); `FE-007` empty-materials choice → `DEC-01`; Wave 2 FE responsive fixes (`BranchingCasePlayerPage`, `StudentAttemptsHistoryPage`, `ProfileEditPage`, `LecturerDashboardPage`, `HeroSection`, `AuthLayout`, `AdminLogsPage`, `/admin/403`) & l10n merge (`QA-024`) → after **PR #104** / **PR #105**.
- **QA dependencies**: `QA-016` cherry-pick (`13a99f9`, 7 files only) + AI-flow re-run → Wave 1 integration + `DEC-04`; `QA-018` / `FE-021` real-session test → Wave 2; `QA-017`, `QA-019`, `QA-024` → Wave 2 completion + `--release` l10n `APPROVED`.

### Proposed Ownership Adjustment for Wave 2 & Phase 3 (`PROPOSED`, does NOT change Jira until PO approves)

| Workstream / Task | Current Jira Assignee | Actual Recent Implementer / Observed Evidence | Proposed Owner (`PROPOSED — WAITING PO`) | Independent Reviewer |
|---|---|---|---|---|
| **FE Wave 2 — Lecturer, Review, Admin `/admin/403`, Auth/Landing** (`FE-024`, `FE-027`, `FE-032`/`QA-022` UI, `FE-007` post-`DEC-01`) | `Hướng Nguyễn` | `Hướng Nguyễn` + PO/Claude (`PR #101`, `#104`) | **`Hướng Nguyễn`** *(Antigravity-assisted execution, single-writer per file)* | `Claude` / `Nam Hoàng` |
| **FE Wave 2 — Student Flows & Profiles** (`FE-012/013/016`, `FE-030`, `FE-021` seeded verification) | `Baohy Nguyenduc` | `Baohy Nguyenduc` + PO/Claude (`PR #104`) | **`Baohy Nguyenduc`** *(Antigravity-assisted execution)* | `Claude` / `Nam Hoàng` |
| **`QA-016` (`EBA-81`) Cherry-pick, Integrated Load Re-run & AI Telemetry** | `Nam Hoàng` *(In Progress)* | `Đức Anh Nguyễn` (`13a99f9`, load PASS WITH CONDITIONS) | **`Đức Anh Nguyễn`** *(cherry-pick 7 files post-Wave 1 after configuring real git email)* | `Nam Hoàng` / `Claude` |
| **BE Wave 2 APIs & Fixes** (`BE-PROP-1`, `BE-032` weekly series, `D5 REVIEW_STUDY`, `DEC-02 V9` if approved) | `Đức Anh Nguyễn` (`BE-032` / `BE-018`) | `PO` / `Claude` (`PR #95`, `#102`, `#103`) | **`Đức Anh Nguyễn`** + `Claude` review *(blocked on `DEC-02`/`DEC-06`)* | `Nam Hoàng` / `Claude` |
| **AI/RAG `BE-009` (`DEC-03`), Live Gemini (`DEC-04`), `QA-020` CI `itDb` & L10n (`QA-024`)** | `Nam Hoàng` | `Nam Hoàng` / `Claude` (`PR #100`, `#102`, `#105`) | **`Nam Hoàng`** / `Claude` | Cross-check `Đức Anh Nguyễn` |
| **Phase 3 UAT & Final Release Docs** (`QA-017`, `QA-019`, `QA-024`) | `Ngoc Duc` (`To Do`) | No GitHub activity observed | Retain **`Ngoc Duc`** pending evidence check; PO decides reassignment only if unavailable at Phase 3 | `Nam Hoàng` |
| **GitHub Ruleset Code Owner Bottleneck** | `@HoangNam2464` (sole) | `#100/#101/#99` admin-merged; `#102–#105` blocked on self-PR | PO evaluates adding second reviewer in `CODEOWNERS` or issuing per-PR `admin-merge` | PO Decision `OPS-DEC-01` |


## RCV-03 recovery overlay — 2026-11-30

Nguyen Duc Anh contributions13a99f9/d0ab9ff/2403aaf are preserved; Nam Hoàng Jira assignment is not authorship. RCV-03 does not infer capability or task Done from historical counts. Codex fallback owns harness/docs changes; independent current API/browser verification is separate.

## RCV-01 recovery overlay — 2026-12-01

Nguyễn Đức Anh contributions `908df48` (RAG fail-closed exceptions, generator & router hardening) and `e9dc9a6` (`docs/qa/RAG-GEMINI-ARCHITECTURE-AUDIT.md`) are selective-ported and preserved with original attribution (`Co-authored-by: Nguyen Duc Anh <EMAIL_GITHUB_CUA_BAN>`) inside `specs/014-grounded-generation` (`fix/grounded-generation-rebased` on `6b007685`). Historical Jira assignees (`FE-007`, `BE-012`, `BE-015`, `QA-007`) and capability records remain untouched; independent QG2/QG3 review and PO QG5–QG7 gates remain separate.
