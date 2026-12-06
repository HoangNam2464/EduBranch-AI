# QA-017 — Human UAT Readiness Pack & Participant Sign-Off Dossier

> **Master Task**: `QA-017` (`EBA-82` / Master `EBA-433`) · **Assigned QA Lead**: **Ngọc Đức**
> **Spec**: `BLOCK 05–06 / Spec 027` (`T004` / `T007`) · **Prepared On**: `2026-12-07`
> **MANDATORY GOVERNANCE STATUS (`AGENTS.md Rule 8 & 10`)**:
> **`Human UAT` Status = `PENDING HUMAN EXECUTION` (`NOT DONE`)**.
> Automated suites (`QG1`), independent code reviews (`QG2`), and agent-driven Chrome inspections (`AGENT AUTONOMOUS BROWSER QA`) **NEVER** substitute for real human User Acceptance Testing. `EBA-82` (`QA-017`) MUST NOT be transitioned to `Done` until **Ngọc Đức** and real university participants (lecturers & students) complete live sessions and sign the UAT Acceptance Record in **Section 5**.

---

## 1. Environment & Pre-Seeded Academic Dataset

### 1.1 One-Command Clean-Room Startup
```powershell
# 1. Start all 6 services (PostgreSQL 16 + pgvector, Redis 7, MinIO, FastAPI AI, NestJS Gateway, React 19 SPA)
docker compose up -d --build

# 2. Seed canonical university courses, published cases, and accounts (Password: EduBranch@2026)
Get-Content -Raw "seed-demo-academic-data.sql" |
  docker exec -i edubranch_postgres psql -v ON_ERROR_STOP=1 -U edubranch -d edubranch_ai
```
- **Web Application URL**: `http://localhost:5173` (or Pilot HTTPS URL once provisioned)
- **Backend Health Probe**: `http://localhost:8080/api/v1/health`

### 1.2 Pre-Seeded Participant Accounts (`Password: EduBranch@2026`)

| Role | Email | Entry Route | Pre-Seeded Context |
|---|---|---|---|
| **Admin (`ADMIN`)** | `admin.qtht@vku.udn.vn` | `/admin/login` | System overview (`7d`/`30d` activity chart), Lecturer Verification queue (`10.3`), Courses (`10.4`), System Logs (`10.5`), Settings (`10.6`). |
| **Lecturer (`LECTURER`)** | `gv.tranminhkhoi@vku.udn.vn` | `/login` | Verified lecturer owning **`BUS302`** (*Quản trị Chuỗi cung ứng Chiến lược*, invite code `BUS302VKU`) and **`LAW204`** (`LAW204VKU`), plus `1` published `BRANCHING_STUDY` case and `1` published `REVIEW_STUDY` case. |
| **Student 1 (`STUDENT`)** | `sv.nguyenminhanh@vku.udn.vn` | `/login` | Pre-enrolled in `BUS302` for immediate Branching Study & Review Study walkthroughs. |
| **Student 2 (`STUDENT`)** | `sv.lethaochi@vku.udn.vn` | `/login` | Un-enrolled student account for live Invite-Code Class Join (`BUS302VKU`) and Direct-Link (`OPD-001 → A`) testing. |

---

## 2. Human UAT Scenario Scripts (`UAT-01` through `UAT-08`)

### `UAT-01` — Lecturer Registration & Admin Verification Gate (`Spec 021`)
1. Open `/register`, select **Giảng viên (`Lecturer`)**, enter name, university email, department, and password.
2. Confirm redirect to `/lecturer/pending-verification` and verify course/case creation actions remain locked (`403 LECTURER_NOT_VERIFIED`).
3. Sign in on `/admin/login` as `admin.qtht@vku.udn.vn`, open `/admin/users` (`10.3`), approve the pending lecturer, and confirm immediate lecturer portal access upon refresh.

### `UAT-02` — Course Creation, Material Upload, RAG Chunk Inspection & Grounded AI Case Generation (`Specs 020, 022, 026`)
1. Sign in as Lecturer (`gv.tranminhkhoi@vku.udn.vn`), create or open `BUS302`, upload a course syllabus PDF/DOCX (`<= 50 MB`), and wait for status `COMPLETED`.
2. Open **RAG Source Inspector (`02.7`)** and verify extracted Vietnamese/English chunks render cleanly without mojibake.
3. Open **AI Studio (`07.5–07.7`)**, generate `1` `BRANCHING_STUDY` draft and `1` `REVIEW_STUDY` draft grounded in the uploaded material, and confirm both initialize as `DRAFT`.

### `UAT-03` — Case Review, Pivotal Node / Retry Cap / Deadline Configuration, Publication & `v1 → v2` Versioning (`Specs 023, 024, 025, 026`)
1. Open the `DRAFT` case in **Case Review (`03.4`)**, verify the right-hand **Cited Source Excerpts** card links to `02.7`, mark `1` decision node as **Pivotal (`isPivotal`)**, set `maxAttempts = 2`, and set a `dueAt` deadline (`ALLOW_LATE_WITH_TAG`).
2. Advance `DRAFT → REVIEWED → APPROVED → PUBLISHED`.
3. Click **Create New Version (`v2`)** on the `PUBLISHED` case; confirm `v2` opens in `DRAFT` while students continue to see only `v1 PUBLISHED` (`INV-01`).

### `UAT-04` — Student Class Join & 3-Phase Branching Study Experience (`Specs 019, 024`)
1. Sign in as `sv.lethaochi@vku.udn.vn`, join `BUS302` using invite code `BUS302VKU`.
2. Open the published `BRANCHING_STUDY` case and complete **Phase 1 (Experience)**: verify consecutive option selection with confirmation dialog and **zero** mid-flow consequence cards or reasoning forms.
3. Enter **Phase 2 (Journey Review)**: verify consequences and alternative options are revealed, and confirm progression to Reflection is gated until non-empty retrospective reasoning is saved on every `is_pivotal` node.
4. Complete **Phase 3 (Reflection)**, launch **AI Challenge Support** (`1–2` Socratic counter-question rounds, verify **zero** scores/grades), and test **Retry** (`Attempt #2`).

### `UAT-05` — Student Review Study Open Analysis & Direct Desk Routing (`Specs 020, 026`)
1. From **Student Desk (`/student`)**, click the published `REVIEW_STUDY` case and confirm direct navigation to `/student/cases/:caseId/review-study`.
2. Submit Context Analysis, Proposed Solution, and Reasoning; verify single-submission enforcement per case version.

### `UAT-06` — Lecturer Qualitative Feedback + AI Draft Assist (`Spec 024`)
1. Sign in as Lecturer, open **Feedback Queue (`/lecturer/feedback`)**, select a student Branching Attempt or Review Study submission.
2. Click **AI Suggest Draft Feedback**: verify the generated draft is qualitative only (`Zero AI Grading`, not auto-saved), edit in the lecturer's own words, and submit.
3. Sign back in as the Student and verify both **Lecturer Name** and **Feedback Text** appear on `05.4`, `05.8`, `05.9`, and `06.3`.

### `UAT-07` — Bilingual `VI/EN` Single-Language Purity & Mobile/Laptop Ergonomics (`Spec 026`)
1. Toggle the header `VI` / `EN` switcher across Landing (`390px` phone & desktop), Lecturer Studio, Student Player, and Admin Dashboard.
2. Confirm every visible label, badge, toast, and browser tab title switches cleanly with zero mixed-language strings or horizontal clipping.

### `UAT-08` — Course Soft Archive & Restore (`Spec 022`)
1. As Lecturer, archive a test course (`02.3`), confirm read-only protection (`409` on new uploads/edits) while existing materials/cases stay intact, then restore the course from the **Archived** tab (`02.1`).

---

## 3. Participant Observation & Usability Rating Sheet

*(Rate `1 = Needs Major Rework` to `5 = Clear, Reliable & Ready for Classroom Use`)*

| Scenario | Participant Name & Role | Outcome (`PASS` / `ISSUE`) | Clarity (`1–5`) | Pedagogical Fit (`1–5`) | Notes / Observed Friction |
|---|---|---|:---:|:---:|---|
| `UAT-01` | | | | | |
| `UAT-02` | | | | | |
| `UAT-03` | | | | | |
| `UAT-04` | | | | | |
| `UAT-05` | | | | | |
| `UAT-06` | | | | | |
| `UAT-07` | | | | | |
| `UAT-08` | | | | | |

---

## 4. Defect Triage Log (`QA-017`)

| Defect ID | Scenario & Screen | Viewport & Lang (`VI`/`EN`) | Severity (`Blocker`/`High`/`Medium`/`Low`) | Steps to Reproduce | Owner & Resolution Commit |
|---|---|---|---|---|---|
| *(None recorded yet — awaiting human execution)* | — | — | — | — | — |

---

## 5. Human UAT Sign-Off Record (Required Before Marking `EBA-82` `Done`)

| Role | Full Name | Email / Student-Faculty ID | Date (`YYYY-MM-DD`) | Verdict (`APPROVED` / `CONDITIONAL` / `CHANGES_REQUESTED`) | Signature / Confirmation |
|---|---|---|---|---|---|
| **QA / UAT Coordinator** | Ngọc Đức | | `PENDING` | `PENDING HUMAN EXECUTION` | |
| **Faculty / Lecturer Evaluator** | | | `PENDING` | `PENDING HUMAN EXECUTION` | |
| **Student Evaluator #1** | | | `PENDING` | `PENDING HUMAN EXECUTION` | |
| **Student Evaluator #2** | | | `PENDING` | `PENDING HUMAN EXECUTION` | |
| **Product Owner** | Nguyễn Hoàng Nam | | `PENDING` | `PENDING HUMAN EXECUTION` | |
