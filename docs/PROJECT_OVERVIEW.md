# EduBranch AI — Project Overview

> - **Document Class**: `[LIVING ARCHITECTURE / OPS SPEC]` (Executive Summary & Live `develop` Snapshot)
> - **Documentation Hub**: [`docs/README.md`](README.md) · **Live Task Status**: Jira `EBA` + [`docs/04_JIRA/JIRA-KEY-MAP.md`](04_JIRA/JIRA-KEY-MAP.md)
> - **Full Name**: EduBranch AI — AI Platform for Experiential Case-Based Learning in University Teaching · **Repository**: `https://github.com/HoangNam2464/EduBranch-AI`

---

## Problem Statement

University lecturers need engaging, pedagogically rich case studies that challenge students to make decisions under real-world uncertainty. Creating these manually is time-consuming and hard to scale. EduBranch AI automates case generation from existing teaching materials while keeping the lecturer in full control of what students receive and experience.

Students learn not by passively reading outcomes, but by making decisions, completing the full journey, then reviewing *how* each of their choices shaped the result — connecting personal experience to course material.

---

## Core Value Proposition

1. **AI generates case studies from the lecturer's own materials** — not generic content. Both Branching Study (interactive decision journeys) and Review Study (open analysis) cases are grounded in the actual syllabus, teaching materials, and course data uploaded by the lecturer.
2. **Lecturer reviews and controls publication** — mandatory human-in-the-loop (DRAFT → REVIEWED → APPROVED → PUBLISHED). No case reaches students without explicit lecturer approval.
3. **Supports dual learning modes**:
   - **Branching Study**: students experience a situational journey through consecutive decisions (no interruptions mid-flow), then enter a structured REVIEW phase to look back at every choice, understand its effect on the outcome, write retrospective reasoning, reflect, and optionally retry with a new attempt.
   - **Review Study**: students analyze case context and data, propose a solution with reasoning, receive qualitative lecturer feedback, and complete a reflection. No decision tree required.
4. **AI Reasoning / Challenge Support probes reasoning** — Socratic counter-questions (1–2 rounds, NO grading, NO scoring, NO pass/fail).
5. **Lecturer feedback & statistics** — qualitative commentary on student attempts/submissions, plus branch selection frequency and completion statistics for classroom discussion.

---

## Primary Actors

| Actor | Role |
|---|---|
| **Lecturer** | Creates courses; uploads teaching materials; triggers AI case generation; inspects, edits, approves, and publishes cases; shares case link with students; reviews student attempts/submissions; writes qualitative feedback; uses statistics for class discussion. |
| **Student** | Joins a class by invite code and opens published cases from the student desk or "My courses"; a direct link from the lecturer also works. In Branching Study: navigates the experience, makes consecutive decisions, completes the journey, reviews the full path retrospectively, writes reasoning and reflection, and may retry. In Review Study: analyzes context, proposes solution, receives feedback, reflects. |
| **Admin** | System administrator (Proposal V1.2 Context Diagram): manages user accounts and roles, manages courses, monitors API and system health logs. |

> **Students do not create cases.** Students only ever open `PUBLISHED` cases (INV-01); the student desk and My courses list only classes they joined. Update 2026-11-12 (PO decision OPD-001 → A): students join a class with an invite code and browse their courses and assigned cases on the student desk; the direct case link from the lecturer remains available.

---

## Core Workflow Summary

Detailed sequence diagrams for all 7 flows live in [`docs/architecture/DATA-FLOW.md`](architecture/DATA-FLOW.md); full mode rules live in [`FEATURE-BRANCHING-STUDY.md`](features/FEATURE-BRANCHING-STUDY.md) and [`FEATURE-REVIEW-STUDY.md`](features/FEATURE-REVIEW-STUDY.md).

```mermaid
flowchart TD
    Mat["Lecturer Uploads Materials (PDF/DOCX)"] --> RAG["AI RAG Draft Case (DRAFT)"]
    RAG --> Rev["Lecturer Review, Edit & Publish (PUBLISHED)"]
    Rev -->|BRANCHING_STUDY| Exp["Phase 1: Experience (Consecutive Decisions, NO Consequences Mid-Flow)"]
    Exp --> JRev["Phase 2: Journey Review (Reveal Consequences + Retrospective Reasoning)"]
    JRev --> Ref["Phase 3: Reflection + Optional AI Challenge (<=2 rounds, No Grading) + Retry"]
    Rev -->|REVIEW_STUDY| OpenSub["Student Analyzes Context/Problem & Submits (1 per Case)"]
    OpenSub --> FB["Lecturer Qualitative Feedback -> Student Reflection"]
```

---

## Architecture Summary

> Full 3-tier Mermaid architecture & service boundaries: [`SYSTEM-ARCHITECTURE.md`](architecture/SYSTEM-ARCHITECTURE.md) and [`SERVICE-BOUNDARIES.md`](architecture/SERVICE-BOUNDARIES.md).

| Layer | Technology | Role |
|---|---|---|
| Frontend | React 19 + Vite + TypeScript + TailwindCSS v4 + ReactFlow | Lecturer, Student & Admin UI (`Plus Jakarta Sans` + `Inter` target, Light-only) |
| Backend Gateway | Node.js (NestJS 10 + TypeScript, raw SQL `pg`) | API Gateway, business state, persistence (`V1`–`V8`) |
| AI Service | FastAPI (Python 3.12) + Pydantic v2 | Document parsing, RAG, case generation, challenge support (Internal) |
| Vector DB | PostgreSQL 16 + pgvector | Embeddings (`vector(768)`) + relational business data |
| Cache & Session | Redis 7 | Caching, session store |
| Object Storage | MinIO | PDF/DOCX teaching material storage |
| LLM | Gemini 3.5 Flash (`gemini-3.5-flash`; embeddings `gemini-embedding-001` 768-dim) / OpenAI GPT-4o-mini | Provider abstraction (`providers/factory.py`) |

---

## Documentation Navigation

Use [`docs/README.md`](README.md) as the unified Documentation Hub for the full classified index across Rules, PO Scope Decisions, Architecture, Design (`R01` / `P0`–`P4` / `UX-SCREEN-NOTES.md`), 15 Feature Specs, Baselines, Jira Mapping, and QA Reports.

---

## Feature Status (as of 2026-11-29)

> **Baseline**: `origin/develop` HEAD `d03e369` (post-Wave 1 merges: PR `#99` `d03e369`, PR `#100` `62821c4`, PR `#101` `832daba` **MERGED** after the earlier `cf3a6a5` MVP baseline). Active open PRs on `develop`: `#102` (`BE-015`), `#103` (`OPS-001` / `BE-017` / `BE-032`), `#104` (`FE-006/014/015/017` responsive), `#105` (this docs/specs sync). Live Jira reconciled across `105` canonical issues (`EBA-1`–`EBA-106`, skipping `EBA-13`; `EBA-107`–`EBA-121` consolidated into canonical QA tasks). Historical `cf3a6a5` baseline: [`docs/qa/MVP-BASELINE-QG7-REPORT.md`](qa/MVP-BASELINE-QG7-REPORT.md).
>
> Status words:
> - **Implemented**: code on `develop` with automated tests.
> - **Partial**: some flows or backend endpoints are missing.
> - **Documented / Skeleton**: boundary only.
>
> Implemented never means PO-accepted or Done in Jira (`AGENTS.md` rule 10).
>
> Live verified baseline on `develop` `d03e369`:
> - backend unit `430/430` pass; `statistics-aggregation.integration` `3/3` pass (PG16); `migration.integration` `4/4` pass (PG16); `ai-service` ingestion PG16 `14/14` pass;
> - frontend `npm run lint` 0 errors, `npm run build` exit 0 (`335/335` unit tests verified in PR `#101`);
> - `Backend CI #46184406481` success on `develop` (`d03e369`). Historical full QG7 run at `cf3a6a5`: [`MVP-BASELINE-QG7-REPORT.md`](qa/MVP-BASELINE-QG7-REPORT.md).

| Feature Area | Status | Evidence / gap |
|---|---|---|
| Authentication & Roles | Implemented (email/password, JWT, RBAC, rate limit) | Google/Microsoft sign-in (`BE-034`, `EBA-101` `In Progress`) not on `develop`; forgot/reset password UI is MVP (PO 2026-11-25), backend reset API and `rememberMe` TTL not on `develop` (rule B4); Landing/Auth Wave 2 fixes open (`EBA-87`) |
| Course Context & Enrollment | Implemented | Soft archive (`OPD-014`), invite code + student desk (`BE-029`, `V5`); course read ownership in SQL (H3, PR #88); `QA-021` (`EBA-103`) `In Progress` |
| Teaching Materials & Upload | Implemented | MinIO storage, PDF/DOCX validation, RAG source inspector UI; `FE-003/004/005/026` **MERGED** via PR `#101` (`832daba`), awaiting `test:visual`, EN `APPROVED` (`QA-024`), `C1–C3` PO confirmation; `FE-006` `1024px` fix **OPEN** in PR `#104` + `BE-PROP-1` (`GET /materials/:id/chunks`) `WAITING PO` |
| Document Processing & RAG | Implemented | parse → chunk → embed (768) → pgvector; `<sources>` boundary tests pass (F-07 fixed in PR #92); `QA-005` atomic failed cleanup (`chunk_count = 0`) **MERGED** via PR `#100` (`62821c4`, `69/69` ingestion PG16); live Gemini QA (`QA_LIVE=1` / `test_live_flow2`) still `NOT VERIFIED`; `BE-009` (`DEC-03`) chunk unit `WAITING PO` |
| AI Case Generation | Implemented | 3-color DFS DAG validation, grounded prompting (`gemini-3.5-flash`); `DEC-01 → A` (mandatory `>= 1` `COMPLETED` course material with chunks, fail-closed AI/BE/FE, zero canned fallback, Gateway `source_chunks` verification) implemented in `specs/014-grounded-generation` (`RCV-01`, branch `fix/grounded-generation-rebased` pending QG2–QG7 — not yet merged on `develop`); `DEC-02` (`V9` idempotency) & `DEC-03` (`BE-009` chunking) remain `OPEN` |
| Decision Tree / Case Editor | Implemented | node save with topology checks (`BE-017`), editor (`FE-009/010`); `findTreeViolation` null-target edge alignment (consolidated into `QA-008` `EBA-47`) **OPEN** in PR `#103` |
| Lecturer Review & Publishing | Implemented | lifecycle state machine; published-only student gate (`INV-01`) for case reads/listings (H1–H2, PR #88) and existing attempts (`specs/013`, PR #95): `PUBLISHED` case with an attempt cannot return to `DRAFT` (D5, PO 2026-11-27); `REVIEW_STUDY` D5 parity `WAITING PO` (`DEC-06`); `OPD-007` Post-MVP |
| Branching Case Player & Attempts | Implemented | play → review → reflect → retry; attempt creation transactional (PR #88); in-progress attempts continue to terminal (`OPD-003`, PO 2026-11-27); `FE-014/015/017` `1024px` fixes **OPEN** in PR `#104`; `FE-012/013/016` `1024px` fixes queued for Wave 2; retry limit `OPD-004` open |
| Review Study | Implemented (core) | `BE-025` + FE `ReviewStudyPage` & `ReviewFeedbackPage` (`PR #69`); `FE-020` **MERGED** via PR `#101` (`832daba`); MVP scope confirmed (`P4` `(LATER)` removed per PO `2026-11-25`); `D4-13` remains `OPEN PO DECISION`; `test:visual` & EN `APPROVED` pending |
| AI Challenge Support | Implemented | 2-round cap in gateway and AI service (`BE-027`, `FE-021`); real seeded `/challenge/:sid` UI flow `NOT VERIFIED` + Wave 2 responsive fixes pending (`EBA-65`) |
| Lecturer Feedback & Statistics | Implemented (core) | `BE-026/028` (`PR #76` & stats E2E **PR `#99` `d03e369` MERGED**) + `FE-019`/`FE-022` (**PR `#101` `832daba` MERGED**); route convention `/lecturer/feedback` vs `/lecturer/cases/:caseId/feedback`, `D-04`, `OPD-010` remain `OPEN PO DECISION`; `test:visual` & EN `APPROVED` pending |
| Lecturer Dashboard | Implemented | FE (`PR #73`) + aggregation API `BE-030` (`GET /lecturer/dashboard`, PR #80); default lecturer route after login still an open PO item (`ROLE_HOME.LECTURER`); `FE-027` Wave 2 `1024px` & VQA pending |
| Profile | Implemented | view + update (`GET`/`PATCH /users/me`, `BE-031`, PR #80); `FE-030` (`EBA-94`) `1024px` horizontal overflow queued for Wave 2 |
| Admin Portal | Implemented | admin screens for Figma frames 10.1–10.10 (`FE-031`/`FE-032` **MERGED** via PR `#101` `832daba`, real data only) on admin APIs `BE-032` (PR #80); `10.9` log label search **OPEN** in PR `#103`; `10.2` weekly series (`DEC-06`) `WAITING PO`; `10.9` date-cell wrap (N1) & `/admin/403` queued for Wave 2 |
| Evaluation & Rubric | Implemented | rubric storage + anonymized CSV `BE-033` (PR #80); rubric UI `FE-029` (07.8 / 10.8) on that API (PR #89); `EBA-93` pending EN `APPROVED` & VQA |
| Notifications | Documented / Skeleton | `backend/src/modules/notification/` has no endpoints (Phase 2; `PSD-03` open) |
