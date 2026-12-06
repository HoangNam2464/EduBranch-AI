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
| Frontend | React 19 + Vite + TypeScript + TailwindCSS v4 + ReactFlow | Lecturer, Student & Admin UI (`Plus Jakarta Sans` + `Inter` via `@fontsource/*`, Light-only, `ErrorBoundary` `/500`) |
| Backend Gateway | Node.js (NestJS 10 + TypeScript, raw SQL `pg`) | API Gateway, stateful `auth_sessions`, RBAC, business state, persistence (`V1`–`V15`, `24` domain tables) |
| AI Service | FastAPI (Python 3.12) + Pydantic v2 + LangChain | Document parsing, RAG, dual-mode case generation, 2-round challenge & feedback suggest (Internal) |
| Vector DB | PostgreSQL 16 + pgvector | HNSW embeddings (`vector(768)`) + relational business data (`V1`–`V15`) |
| Cache & Health | Redis 7 | Health readiness & transient cache (durable session revocation stored in PG `auth_sessions`) |
| Object Storage | MinIO (`cgr.dev/chainguard/minio:latest`) | PDF/DOCX teaching material storage |
| LLM | Gemini 3.5 Flash (`google-generativeai`; `gemini-embedding-001` 768-dim) / OpenAI GPT-4o-mini (`openai`) | Unified provider abstraction (`providers/factory.py`) |

---

## Documentation Navigation

Use [`docs/README.md`](README.md) as the unified Documentation Hub for the full classified index across Rules, PO Scope Decisions, Architecture, Design (`R01` / `P0`–`P4` / `UX-SCREEN-NOTES.md`), 15 Feature Specs, Baselines, Jira Mapping, and QA Reports.

---

## Feature Status (as of 2026-12-07)

> **Baseline**: `origin/develop` (`31c438b`, integrating **Wave 1–5** `Specs 019–026` through `PR #114`–`#121`) + **`Spec 027`** Live QA Closure, `QA-016` Load Benchmark, `QA-018` WCAG 2.1 AA Audit & `QA-019` Clean-Room/Restore Drill. Sequential PostgreSQL migrations **`V1`–`V15`** (`24` domain tables + `schema_migrations`) apply automatically on clean-room startup.
>
> **Strict Evidence Separation (`AGENTS.md` Rules 8 & 10)**:
> - `Implemented` + `Agent Autonomous Browser QA PASS` **never** substitutes for **Human UAT (`QA-017` / `EBA-82`)**, which remains **`PENDING HUMAN EXECUTION`** by **Ngọc Đức** and real university lecturers/students ([`docs/qa/HUMAN-UAT-READINESS-PACK.md`](qa/HUMAN-UAT-READINESS-PACK.md)).
> - External cloud integrations requiring third-party production credentials (`Google`/`Microsoft` Cloud OAuth consent, `OPENAI_API_KEY` live fallback, Production SMTP relay, Figma Cloud workspace quota) are verified against local wire/OIDC/Mailpit harnesses and kept honestly `BLOCKED_ON_CLOUD_CREDENTIAL` until Pilot credentials are provisioned.

| Feature Area | Status | Verified Evidence & Honest Remaining Boundary |
|---|---|---|
| Authentication, Verification & Recovery | **Implemented** (`Spec 021` `V11`) | Email/password JWT + `auth_sessions` (`8h` / `30d` Remember Me & instant lock revocation), Student Code + 29 bilingual Departments, Lecturer Admin Verification Gate (`/lecturer/pending-verification`), single-use SHA-256 Password Recovery (Mailpit E2E `PASS`), and OAuth/OIDC backend + anti-hijacking email-link flow (Local OIDC `PASS`; Cloud Google/Microsoft consent pending production Client ID/Secret). |
| Course Context, Archive & Restore | **Implemented** (`Spec 022` `V12`) | Mandatory `courseCode` on new/edited courses (legacy `NULL` courses preserved), invite-code enrollment + Student Desk, soft archive (`OPD-014`) + Lecturer/Admin Restore (`PATCH /courses/:id/restore`) + `COURSE_ARCHIVED`/`COURSE_RESTORED` audit logs. |
| Teaching Materials & RAG Inspector | **Implemented** (`Specs 020, 022, 026`) | MinIO S3 upload (`<= 50 MB`, magic-byte header verification), `FAILED` material in-place Re-upload, real `GET /materials/:id/chunks` RAG Source Inspector (`02.7`), and `43/43` Backend `QA_LIVE` tests (`QA-003/004/005`) `PASS`. |
| Document Processing & RAG | **Implemented** (`Specs 019, 020, 027`) | PDF/DOCX parsing → recursive chunking → `gemini-embedding-001` (`vector(768)`) → `pgvector` HNSW cosine retrieval with `<sources>` boundary + `V10` embedding metadata isolation; live Gemini `test_live_flow1.py` `PASS`. |
| AI Case Generation (Dual Mode) | **Implemented** (`Specs 014, 020, 027`) | Grounded `BRANCHING_STUDY` (3-color DFS `Terminal A` DAG) and `REVIEW_STUDY` draft generation (`gemini-3.5-flash`), `DEC-01 → A` fail-closed source requirement, `V10` `case_generation_requests` DB idempotency, and live Gemini `test_live_flow2.py` (`F-QG2-09` real 768d embedding) `PASS`. |
| Decision Tree / Case Editor | **Implemented** (`Specs 023–026`) | ReactFlow canvas + side-by-side node/option editor (`03.4`), `isPivotal` node toggle, `maxAttempts` ceiling, `dueAt`/`latePolicy` configuration, and live cited source excerpt preview (`UI-CR-01`) linking to `02.7`. |
| Case Lifecycle & Immutable Versioning | **Implemented** (`Spec 023` `V13`) | `DRAFT → REVIEWED → APPROVED → PUBLISHED` + `REVIEWED → DRAFT` return, `INV-01` SQL-level student gate, and immutable `v1 → v2` lineage (`case_group_id`, `parent_case_id`) preserving historical attempts on `v1`. |
| Branching Case Player & Attempts | **Implemented** (`Specs 019, 024, 026`) | 3-phase flow (Experience with option confirmation & zero mid-flow consequence leak → Journey Review with `isPivotal` reasoning gate → Reflection & Retry with `maxAttempts` cap) + `50`-student concurrent load benchmark (`QA-016` `PASS`). |
| Review Study | **Implemented** (`Specs 020, 023–026`) | Student analysis/solution/reasoning workspace (`06.1–06.3`), direct routing from Student Desk (`UI-SD-02`), case-family single-submission lock (`F-QG2-01` deadlock-free), deadline enforcement, and reflection lifecycle. |
| AI Challenge Support | **Implemented** (`Specs 020, 024, 027`) | Dual-mode (`BRANCHING_STUDY` & `REVIEW_STUDY`) Socratic counter-questions (`<= 2` rounds hard cap, Zero AI Grading), verified end-to-end with live Gemini in `test_live_qa015.py` (`PASS`). |
| Lecturer Feedback & AI Draft Suggest | **Implemented** (`Spec 024`) | Qualitative faculty feedback queue & detail (`04.1/04.2`), non-persisted Zero-Grading AI Draft Suggest (`POST /lecturer-feedback/suggest`), and student feedback display (`lecturerName` + `feedbackText`) across `05.4, 05.8, 05.9, 06.3`. |
| Lecturer Dashboard & Statistics | **Implemented** | Upcoming deadlines & course overview (`07.1`) + anonymized cohort & branch selection statistics (`07.7`). |
| Student Desk & Profile | **Implemented** (`Specs 021, 026`) | Responsive `EN/VI` KPI grid at `1024px–1920px`, single-language attempt badges (`UI-SD-01`), direct `REVIEW_STUDY` links, and self-service profile editing (`/users/me`). |
| Admin Portal & Activity Telemetry | **Implemented** (`Specs 019, 021, 022, 025`) | Dedicated `/admin/login` isolation, real `7d`/`30d` 3-series activity chart (`10.2`, `R01 §2`), Lecturer Verification & instant `lockedUsers` KPI (`10.3`), Course Restore (`10.4`), bilingual System Logs (`10.5`), and `50 MB` Settings (`10.6`). |
| Evaluation & Rubric | **Implemented** | 5-criterion case quality rubric (`07.8` / `10.8`) and anonymized research CSV export (`BE-033`); classroom statistical survey remains an offline post-deployment study. |
| Deadlines & Notifications | **Implemented** (`Spec 025` `V15`) | Case `due_at` + `ALLOW_LATE_WITH_TAG` / `CLOSE_AFTER_DEADLINE`, Header In-App Notification Bell (`/notifications`), and deduplicated `24H`/`2H` email + in-app reminder scheduler (`UNIQUE` delivery ledger). |
| Typography, L10N, Responsive & WCAG | **Implemented** (`Specs 026, 027`) | Self-hosted `Plus Jakarta Sans` + `Inter` (`.woff2` Vietnamese subsets), `2,329/2,329` `APPROVED` EN keys (`--release` `0` errors / `0` warnings), `390px` mobile public/auth overflow-free, and `WCAG 2.1 AA` audit (`QA-018`). |
