> - **Document Class**: `[SUPPORTING GUIDE]` (Repository Overview & Quickstart)
> - **Master Documentation Hub**: [`docs/README.md`](docs/README.md)

<p align="center">
  <h1 align="center">🌿 EduBranch-AI</h1>
  <p align="center">
    <strong>AI Platform for Experiential Case-Based Learning in University Teaching</strong>
  </p>
  <p align="center">
    AI-Assisted Case Authoring · Branching Study (Experiential Decision-Making) · Review Study (Open Analysis) · Lecturer-Controlled Publishing
  </p>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT License">
  <img src="https://img.shields.io/badge/status-Active%20Development%20(MVP)-2A4E7F" alt="Status">
  <img src="https://img.shields.io/badge/Node.js-20%20LTS-339933?logo=node.js&logoColor=white" alt="Node.js 20">
  <img src="https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white" alt="NestJS 11">
  <img src="https://img.shields.io/badge/Python-3.12-blue?logo=python&logoColor=white" alt="Python 3.12">
  <img src="https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/TailwindCSS-4-38B2AC?logo=tailwind-css&logoColor=white" alt="TailwindCSS 4">
  <img src="https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-336791?logo=postgresql&logoColor=white" alt="PostgreSQL 16">
  <img src="https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white" alt="Redis 7">
</p>

<p align="center">
  <a href="#-overview">Overview</a> ·
    <a href="#-current-status">Project Status</a> ·
  <a href="#️-architecture">Architecture</a> ·
  <a href="#-tech-stack">Tech Stack</a> ·
  <a href="#-repository-structure">Repository</a> ·
  <a href="#-local-development">Local Dev</a> ·
  <a href="#-git-safety--secret-protection">Git Safety</a> ·
  <a href="#-testing--verification">Testing</a> ·
  <a href="#-git-workflow">Git Workflow</a>
</p>

---

## 📖 Overview

**EduBranch-AI** is a university-focused AI platform that helps lecturers design and facilitate experiential case-based learning directly from their teaching materials (PDF / DOCX). It supports two distinct learning modes:

1. **Branching Study** — Students experience a realistic situation, make a series of consecutive decisions, and complete the full journey before entering a structured REVIEW phase. In Review, students look back at every decision they made, understand how each choice shaped the outcome, write their reasoning in retrospect, and reflect. They may then retry with a new attempt to explore a different path.

2. **Review Study** — Students receive real-world case context and data, analyze the situation, propose a solution with reasoning, receive qualitative lecturer feedback, and complete a reflection.

### Why EduBranch-AI, not just reading a textbook or doing a quiz?

Because students see the direct consequences of **their own** decisions — not generic outcomes from a textbook — and they revisit every choice in the REVIEW phase to understand *why* it led to that result. This turns passive knowledge into active decision-making experience.

The platform includes embedded **AI Reasoning & Challenge Support** (1–2 rounds maximum, Socratic counter-questions only, strictly no grading). Every case follows the mandatory Human-in-the-Loop gate: `DRAFT → REVIEWED → APPROVED → PUBLISHED`.

---

## 📌 Current Status

> **Release-Ready MVP Baseline on `develop` (`V1`–`V29`)** — All 14 Backend modules, Internal FastAPI AI/RAG pipelines, and Bilingual (`VI`/`EN`) React 19 UI screens are integrated end-to-end:
> - ✅ **Frontend (`frontend/`)**: React 19 + TypeScript 6 + TailwindCSS v4 SPA with local `@fontsource/plus-jakarta-sans` + `@fontsource/inter` typography (`Spec 026`), Light-only academic palette (`#2A4E7F` / `#00A5F5`), reviewed `VI/EN` localization keys, responsive `390px–1920px` layouts, global `ErrorBoundary` (`/500`), and React + SVG tree editor.
> - ✅ **Backend Gateway (`backend/`)**: Sequential SQL migrations `V1`–`V29` (`28` domain tables + `schema_migrations`), stateful JWT + `auth_sessions` (`8h`/`30d` Remember Me & instant lock revocation), Lecturer Admin Verification Gate (`V11`), OIDC OAuth & SHA-256 Password Recovery, Course Archive/Restore (`V12`), Immutable Case Versioning `v1 → v2` (`V13`), Pivotal Decision Nodes & Attempt Caps (`V14`), and Case Deadlines + `24H`/`2H` Deduplicated In-App/Email Reminders (`V15`) across all **14/14** domain modules.
> - ✅ **AI Service (`ai-service/`)**: Internal FastAPI microservice (`X-Internal-API-Key`) using `google-generativeai` (`gemini-3.5-flash` + `gemini-embedding-001` `768d`) and `openai` fallback via `providers/factory.py`, supporting PDF/DOCX ingestion, course-scoped `pgvector` HNSW retrieval with `<sources>` isolation, grounded `BRANCHING_STUDY` & `REVIEW_STUDY` generation (`V10` DB idempotency), 2-round Socratic Challenge Support, and Zero-Grading Lecturer Feedback Draft Suggest.
> - ⏳ **Honest External & Human Gates**: Verify OAuth providers and transactional email in the target environment. **Human UAT (`QA-017` / `EBA-82`)** remains `PENDING HUMAN EXECUTION` by **Ngọc Đức** and real university lecturers/students ([`docs/qa/HUMAN-UAT-READINESS-PACK.md`](docs/qa/HUMAN-UAT-READINESS-PACK.md)).
>
> See [`docs/PROJECT_OVERVIEW.md`](docs/PROJECT_OVERVIEW.md) for full implementation details, and [`docs/README.md`](docs/README.md) as the single master entry point for all rules, architecture, design specs, and QA verification reports.

---

## 🎓 Core Workflows

```mermaid
flowchart LR
    subgraph Authoring ["Lecturer & AI Authoring (Human-in-the-Loop)"]
        M["Upload PDF / DOCX Material"] --> RAG["AI Parse, Chunk & pgvector Index"]
        RAG --> Draft["AI Draft Case (DRAFT)"]
        Draft --> Edit["Lecturer Review & Edit (REVIEWED)"]
        Edit --> Pub["Approve & Publish (PUBLISHED)"]
    end

    subgraph Branching ["Mode 1: Branching Study (Experience-First)"]
        BP1["Phase 1: Experience\nConsecutive choices, NO consequences mid-flow"] --> BP2["Phase 2: Journey Review\nReplay path, reveal consequences, retrospective reasoning"]
        BP2 --> BP3["Phase 3: Reflection & Retry\nOptional 1-2 round AI Challenge + New Attempt"]
    end

    subgraph Review ["Mode 2: Review Study (Open Analysis)"]
        RS1["Read Context & Problem"] --> RS2["Submit Solution & Reasoning\n(1 submission per case)"]
        RS2 --> RS3["Lecturer Feedback & Student Reflection"]
    end

    Pub -->|BRANCHING_STUDY| BP1
    Pub -->|REVIEW_STUDY| RS1
```

> Detailed end-to-end sequence diagrams for all 7 flows live in [`docs/architecture/DATA-FLOW.md`](docs/architecture/DATA-FLOW.md).

---

## 🏗️ Architecture

The system strictly enforces a three-tier architecture:
- **Client (Frontend)**: React 19 SPA running in the browser.
- **Backend Gateway**: Node.js 20 LTS + NestJS 11 acting as the single public REST API entry point.
- **AI Service**: Python 3.12 + FastAPI operating strictly as an **internal** microservice on the private container network.

> Canonical component topology diagram & service contracts: [`docs/architecture/SYSTEM-ARCHITECTURE.md`](docs/architecture/SYSTEM-ARCHITECTURE.md) and [`docs/architecture/SERVICE-BOUNDARIES.md`](docs/architecture/SERVICE-BOUNDARIES.md).

### Architectural Principles

1. **Frontend → Backend Gateway Only**: The React client communicates exclusively with the NestJS gateway. The AI Service is completely hidden from the browser.
2. **AI Service is Internal**: FastAPI requires the `X-Internal-API-Key` header and does not expose Swagger documentation or endpoints to the public internet.
3. **Untrusted Data Boundary**: Teaching materials and RAG chunks are treated as untrusted data. Content passed to the LLM must be wrapped in `<sources>...</sources>` to prevent prompt injection.
4. **Mandatory Human-in-the-Loop**: Cases automatically generate in `DRAFT` status. Students can never view or access unapproved cases (`PUBLISHED` status enforced at the query level).
5. **AI Challenge Support Does Not Grade**: AI Challenge Support provides Socratic counter-questions capped at 2 rounds. It does not grade, assign scores, or evaluate pass/fail criteria.
6. **No Fixed Decision Count**: Each case has a unique structure determined by the teaching material and learning objective. The branching depth and breadth are authored by the lecturer, not prescribed by the system.

---

## 🛠 Tech Stack

| Layer | Technology | Details / Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript 6.x, Vite 8 | Client SPA |
| **Styling & Typography**| TailwindCSS v4 (`@theme`), `Plus Jakarta Sans` + `Inter` (`@fontsource/*`) | Light-only theme (`#2A4E7F` Navy / `#00A5F5` Sky); self-hosted Vietnamese-complete fonts (`Spec 026`) |
| **Tree Visualizer** | React + SVG | Decision tree canvas in Lecturer's Case Review editor |
| **State Management**| Zustand | Lightweight client stores (Auth, UI state) |
| **HTTP Client** | Axios | Centralized client with JWT auth interceptors |
| **Backend Gateway** | Node.js 20 LTS, NestJS 11, TypeScript, raw SQL (`pg`) | REST API Gateway, Auth (`auth_sessions`), RBAC (`LECTURER`, `STUDENT`, `ADMIN`), Business State |
| **AI / RAG Service** | Python 3.12, FastAPI, Pydantic v2, LangChain | Internal AI microservice, PDF/DOCX parsing, recursive chunking, RAG |
| **LLM Providers** | Gemini 3.5 Flash (`google-generativeai`) / OpenAI GPT-4o-mini (`openai`) | Unified via Provider Abstraction (`providers/factory.py`) |
| **Relational & Vector**| PostgreSQL 16 + pgvector | `28` domain tables (`V1..V29`) & HNSW `vector(768)` embeddings (`local_e5` on VPS) |
| **Cache & Health** | Redis 7 | Health readiness & transient cache (durable session revocation stored in PG `auth_sessions`) |
| **Object Storage** | MinIO (`cgr.dev/chainguard/minio:latest`) | S3-compatible PDF / DOCX teaching material storage |
| **Infrastructure** | Docker, Docker Compose | Zero-friction 6-service clean-room stack (`docker compose up -d --build`) |
| **Database Migrations**| Plain SQL + built-in runner (`MigrationRunner`) | `backend/migrations/V1__*.sql .. V29__*.sql`, applied on backend start under PostgreSQL advisory lock |

---

## 📁 Repository Structure

```
EduBranch-AI/
├── backend/                         ← NestJS 11 Backend Gateway (Node.js 20, raw SQL pg)
│   ├── migrations/                  ← Active SQL migrations (V1__init_schema.sql .. V29__subject_programs.sql)
│   ├── src/
│   │   ├── app.module.ts            ← Main application module
│   │   ├── main.ts                  ← Bootstrap entry point (Port 8080, /api/v1)
│   │   ├── common/                  ← ai-client, audit, config, database, health, mail, minio
│   │   └── modules/                 ← 14 active domain modules
│   │       ├── admin/               ← Admin users, lecturer verification, courses, cases, 7d/30d chart, logs & settings
│   │       ├── auth/                ← JWT + auth_sessions (8h/30d), OAuth/OIDC, SHA-256 password recovery, rate limiter
│   │       ├── user/                ← User profile & language preference (BE-031)
│   │       ├── course/              ← Course metadata, mandatory courseCode, invite code, enrollment, archive & restore
│   │       ├── material/            ← Teaching material files, FAILED re-upload, RAG chunk proxy & ingestion dispatch
│   │       ├── case/                ← Case lifecycle, immutable v1->v2 versioning, deadlines & decision tree graphs
│   │       ├── branching-attempt/   ← Branching Study student attempts, retry cap & navigation
│   │       ├── reasoning/           ← Student reasoning (pivotal gate & retrospective REVIEW capture)
│   │       ├── challenge-support/   ← AI Reasoning/Challenge Support session state (max 2 rounds)
│   │       ├── review-study/        ← Review Study submissions, version-family uniqueness & reflection workflow
│   │       ├── lecturer-feedback/   ← Lecturer qualitative feedback & Zero-Grading AI draft suggest
│   │       ├── statistics/          ← Cohort & branch selection statistics + lecturer dashboard
│   │       ├── evaluation/          ← Case-quality rubric & anonymized CSV export (BE-033)
│   │       └── notification/        ← In-app notification bell & deduplicated 24H/2H deadline reminder scheduler (V15)
│   └── package.json
│
├── ai-service/                      ← FastAPI AI Service (Python 3.12 — Internal)
│   ├── app/
│   │   ├── main.py                  ← FastAPI entry point (/health, /internal/v1/*)
│   │   ├── core/                    ← Settings, security, logging, exceptions
│   │   ├── providers/               ← Provider abstraction (Gemini / OpenAI)
│   │   ├── ingestion/               ← Document parser (PDF/DOCX) & chunker
│   │   ├── retrieval/               ← pgvector similarity search & <sources> wrapping
│   │   ├── generation/              ← Structured case generation & 3-color DFS tree validation
│   │   ├── challenge_support/       ← AI challenge support prompts & 2-round cap
│   │   └── evaluation/              ← Research evaluation helper boundary
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/                        ← React 19 + TypeScript + Vite Client
│   ├── src/
│   │   ├── routes/                  ← paths.ts (route SSOT), AppRoutes.tsx, PrivateRoute.tsx
│   │   ├── layouts/                 ← Public, Lecturer, Student, Admin layouts + shell/
│   │   ├── pages/<domain>/          ← Screens by domain (auth, courses, materials, cases, branching, review-study, feedback, challenge, statistics, rubric, dashboard, profile, admin, landing, errors)
│   │   ├── features/<domain>/       ← Domain UI sub-components (target 1A; currently under pages/<domain>/components/)
│   │   ├── components/              ← ui/ (currently ds/) + feedback/ states + brand/, cases/, stats/
│   │   ├── styles/                  ← Layered Tailwind v4 CSS modules (target 1A; currently index.css)
│   │   ├── hooks/ · utils/          ← Reusable React hooks · pure formatting & validation helpers
│   │   ├── services/                ← apiClient.ts + domain services & mappers/
│   │   ├── stores/                  ← Zustand state (authStore)
│   │   ├── config/ · providers/     ← API/devTools config · AppProviders
│   │   ├── lib/i18n.ts · locales/   ← i18n setup · vi.json / en.json (Vietnamese default)
│   │   └── types/index.ts           ← Shared domain TypeScript declarations
│   └── package.json
│
├── infrastructure/                  ← Docker & Database Infrastructure
│   ├── docker/                      ← Dockerfiles for backend, ai-service, frontend
│   ├── minio/                       ← MinIO bucket initialization scripts
│   └── postgres/
│       ├── init/                    ← Initial pgvector & database setup
│       └── migrations/              ← Deprecated V1–V4 copy (unexecuted; active source is backend/migrations/)
│
├── docs/                            ← Project Documentation (start at docs/README.md)
│   ├── README.md                    ← Unified Documentation Hub & Classified Catalog
│   ├── architecture/                ← System architecture, service contracts, ADRs, data flows
│   ├── database/                    ← Schema SSOT (DATA-MODEL.md) & baseline ops guide
│   ├── features/                    ← 15 per-feature specifications (FEATURE-*.md)
│   ├── design/                      ← UI/UX site map, UX screen notes & P0–P4 specs
│   └── mvp-scope/ · qa/ · ai/       ← PO decisions, QA strategy/reports & AI specs
│
├── .githooks/                       ← Zero-dependency pre-commit, commit-msg & pre-push hooks
├── scripts/                         ← Infrastructure, l10n & verification scripts
├── AGENTS.md · CLAUDE.md            ← Maintenance guide and Claude entry point
├── .agents/ · .claude/              ← Domain references and optional tools
├── docker-compose.yml               ← Full local infrastructure stack
└── .env.example                     ← Master configuration template
```

---

## 🚀 Local Development

### Local API documentation

Run the development Compose overlay with `NODE_ENV=development`, `SWAGGER_ENABLED=true`, `SERVER_PORT=127.0.0.1:8080` and `DEBUG=true`. Rebuild the application images after dependencies change. Keep these flags off in production.

- [NestJS gateway](http://127.0.0.1:8080/api/v1/docs) lists application endpoints. Its [OpenAPI document](http://127.0.0.1:8080/api/v1/docs-json) describes the routes and DTOs. The viewer disables interactive requests. Guards on the underlying routes still enforce authentication and role checks.
- [Internal FastAPI](http://127.0.0.1:8000/docs) describes ingestion, retrieval and generation. Its [schema](http://127.0.0.1:8000/openapi.json) is available only in debug mode. Keep the internal key out of screenshots and client applications.


### Prerequisites

| Dependency | Minimum Version | Note |
| :--- | :--- | :--- |
| **Node.js** | 20 LTS (`v20.x`) | For Backend Gateway & Frontend |
| **Python** | 3.12+ | For FastAPI AI Service |
| **Docker & Compose** | Latest | For PostgreSQL, Redis, and MinIO |

### Local Docker Compose

For the containerized stack, install Docker with Compose and use one root [.env.example](.env.example). Copy it to `.env` once (`Copy-Item .env.example .env` in PowerShell or `cp .env.example .env` on Linux/macOS). Preserve existing local settings on upgrades. Replace sample passwords and generate separate random values for `JWT_SECRET` and `AI_SERVICE_API_KEY`. Set `GEMINI_API_KEY` for real AI calls. OAuth can stay blank.

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml config --quiet
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
docker compose -f docker-compose.yml -f docker-compose.dev.yml ps
```

Open [the app](http://localhost:5173), [gateway health](http://localhost:8080/api/v1/health) and [Mailpit](http://localhost:8025). The gateway calls `http://ai-service:8000` and delivers test mail to `mailpit:1025`. Keep this stack on a private development machine. Compose interpolates only mapped variables. Restarting a container alone does not load new environment values.

### Running services directly

Start only dependencies with `docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d postgres redis minio mailpit`. Use each service's existing template for a direct run. Match database, storage, Redis and internal AI credentials across services. Set the backend's `AI_SERVICE_BASE_URL=http://localhost:8000` and `SMTP_HOST=localhost`. For Vite use `VITE_API_BASE_URL=http://localhost:8080/api/v1`. All Vite variables are public.

#### Backend Gateway

```bash
cd backend
npm install
npm run build
npm run start:dev
```

Backend Gateway runs at http://localhost:8080

Health check `GET http://localhost:8080/api/v1/health`.

#### AI Service

```bash
cd ai-service
python -m venv .venv
```

On Linux/macOS, run `source .venv/bin/activate`.

On Windows, run `.venv\Scripts\activate`.

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

AI Service runs at http://localhost:8000 (Internal Only)

Health check `GET http://localhost:8000/health`.

#### Frontend

```bash
cd frontend
npm install
npm run build
npm run dev
```

Frontend runs at http://localhost:5173

---

## Production configuration and release

1. Edit `/opt/edubranch-ai/.env` on the VPS as an administrator (root owner, mode `0600`). Preserve the existing database and storage settings. Set `NODE_ENV` and `APP_ENV` to `production`, disable debug, and set both `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` to `https://edubranchai.id.vn`. Serve HTTPS via Caddy. Keep the internal AI URL and relative API path from the Compose template.
2. Use the Gmail example in section 4 of the template. Map the former `MAIL_USERNAME` to `SMTP_USER` and the App Password to `SMTP_PASS`. Set `MAIL_FROM` to `"EduBranch AI <sender@example.com>"` with the verified address. Use `smtp.gmail.com`, port `465` and `SMTP_SECURE=true`. Omit the dev overlay. Check receipt and one-time links with a controlled account after release.
3. Configure Gemini in the VPS environment only. Keep both provider settings on `gemini`, use a project without billing and leave the alternative provider key blank. Check quota before a live request. Keep application secrets out of GitHub and container build arguments.
4. Follow the [deployment runbook](deploy/README.md). In GitHub Environment `production`, use variables `DEPLOY_HOST` and `DEPLOY_USER` (restricted account `edubranch-deploy`) and secrets `DEPLOY_PRIVATE_KEY` and `DEPLOY_KNOWN_HOSTS`. Verify the default branch has the manual workflow entry. Before release verify backups of PostgreSQL, object storage and configuration, migration compatibility and rollback images. The first release may require manual recovery.
5. After approval set `PRODUCTION_APPROVED_SHA` to the full reviewed commit, dispatch **Deploy production** on `develop` with that same SHA, obtain environment review and clear the approval variable after the run even on failure. Verify HTTPS, gateway health and sign-in. If readiness fails, check migration compatibility before reverting. Never reset production volumes.

### Optional OAuth providers

Register the exact Web redirect URI `https://edubranchai.id.vn/auth/oauth/callback` for each provider and set its corresponding redirect variable. Use the local callback in the template for a separate development client. The backend exchanges authorization codes. Keep each ID and secret pair empty until configured.

- **Google** — In [Google Auth Platform](https://console.cloud.google.com/auth/clients) check the project's branding, audience and authorized domains. Create a dedicated **Web application** client if the project fits EduBranch AI. Add the redirect URI and save `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the VPS. Existing clients for other apps can remain unchanged. See [Google's Web flow](https://developers.google.com/identity/protocols/oauth2/web-server).
- **Microsoft** — In [Microsoft Entra](https://entra.microsoft.com/) open **App registrations → New registration**. Choose work/school and personal accounts for `MICROSOFT_TENANT_ID=common`, or the directory ID for single-tenant access. Select **Web** and add the redirect URI. Save the Application (client) ID as `MICROSOFT_CLIENT_ID`. Under **Certificates & secrets → Client secrets**, create a secret and copy its **Value** into `MICROSOFT_CLIENT_SECRET`. Record its expiration for rotation. See [registration](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app) and [credentials](https://learn.microsoft.com/en-us/entra/identity-platform/how-to-add-credentials).

## 🔒 Git Safety & Secret Protection

EduBranch-AI enforces strict repository rules to prevent the accidental leakage of secrets, keys, and environment files.

### 1. Pre-commit Hook Safeguard
A zero-dependency pre-commit hook is provided in `.githooks/pre-commit`. It scans staged files and rejects commits containing:
- `.env`, `.env.*` files
- Private keys (`*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa`)
- Cloud service credentials (`credentials.json`, `service-account*.json`)
- Raw private key blocks in commit diffs

To enable the pre-commit hook locally:
```bash
git config core.hooksPath .githooks
```

### 2. Tracked File Integrity
The root `.gitignore` ignores all local environment files, caches, build artifacts (`dist/`, `build/`, `node_modules/`, `__pycache__/`), and logs, while explicitly preserving all essential project files, configurations, and documentation.

---

## 🧪 Testing & Verification

Each tier includes independent verification commands:

Backend Gateway (NestJS, Jest)

```bash
cd backend && npm run build && npm test && npm run test:e2e
```

The end-to-end tests require PostgreSQL.

AI Service (FastAPI & Pydantic Schemas)

```bash
cd ai-service && pytest
```

Frontend (React 19; Node test runner via tsx, oxlint)

```bash
cd frontend && npm run lint && npm test && npm run build
```

---

## 🌳 Git Workflow & Branch Conventions

Use a feature branch and a reviewed PR into `develop`. See [contributing](CONTRIBUTING.md) for local setup and checks.

```mermaid
flowchart LR
   Dev["develop"] -->|branch| Feat["feature/domain\n(or feature/domain-backend)"]
   Feat -->|conventional commit| Commit["feat(scope): summary [GROUP-ID]"]
   Commit -->|CI and Code Owner approval| Dev
```

Never put a task ID in a branch name; put `[GROUP-ID]` in commit messages (`feat(course): enrollment by invite code [BE-029]`).

### Branch Naming Standard

| Category | Pattern | Example |
| :--- | :--- | :--- |
| **Feature** | `feature/<feature>` (`-backend` for backend-only) | `feature/material`, `feature/material-backend` |
| **Bug Fix** | `fix/<description>` | `fix/reasoning-access` |
| **Hotfix** | `hotfix/<description>` | `hotfix/cors-origin-fix` |
| **Refactor** | `refactor/<module>` | `refactor/tree-dfs-validation` |
| **Docs** | `docs/<topic>` | `docs/system-architecture` |

### Commit Format (Conventional Commits)

```
<type>(<scope>): <short description> [<TASK-ID>]
```
- **Types**: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`
- **Scopes**: `backend`, `ai-service`, `frontend`, `infra`, `docs`, `design`, `qa` or a feature domain (`auth`, `course`, `case`, `material`, …)
- **Example**: `feat(ai-service): add pydantic tree validation schema`

---

## 📄 License & Policies

- **License**: MIT License — see [LICENSE](LICENSE).
- **Contributing**: Contribution standards — see [CONTRIBUTING.md](CONTRIBUTING.md).
- **Security**: Vulnerability reporting & AI governance policy — see [SECURITY.md](SECURITY.md).
