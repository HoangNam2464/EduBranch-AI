# EduBranch AI — Proposal Requirement Traceability Matrix

> - **Document Class**: `[PO SCOPE / DECISION]` (Proposal V1.2 Requirement Traceability Matrix)
> - **Authoritative Source**: `C1SE_65-EduBranch-AI-Proposal_V1.2.docx` (September 28, 2026 — kept offline by PO, not tracked in Git)
> - **Snapshot Synced**: 2026-12-07 (`develop` `31c438b` — Option D Waves 1–5 `Specs 019–026` merged + `Spec 027` Live QA, Load, WCAG & Clean-Room verification)
> - **Status States** *(note: `Implemented` indicates running code + tests on `develop`, NOT PO acceptance or Jira Done — `AGENTS.md` rule 10)*:
> - **`Documented`**: Specification authored in `docs/` according to standard; no business implementation yet.
> - **`Structurally Scaffolded` / `Partial`**: Architectural boundary or partial UI/API exists; full workflow or classroom trial pending (e.g. Phase 2 Notifications or offline research trial).
> - **`Implemented`**: Business logic, endpoints, and tests active across the implemented tiers on `develop`.

---

## 1. Traceability Matrix: Core Traceability Items Extracted from Proposal V1.2

| # | Traceability Item | Proposal Source Reference | Authoritative Documentation | Target Implementation Area | Status |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **1** | **Authentication & Roles** | Section 4 & Section 6 | [`docs/features/FEATURE-AUTH-AND-ROLES.md`](../features/FEATURE-AUTH-AND-ROLES.md) | Backend `auth/`, `user/` + Frontend `pages/auth/` | **Implemented** *(`Spec 021` `V11`: email/JWT + `auth_sessions` `8h/30d`, Lecturer Verification Gate, SHA-256 Password Recovery, Local OIDC; Cloud Google/Microsoft consent pending production Client ID/Secret)* |
| **2** | **Lecturer Role** | Section 2 & Section 4 | [`docs/features/FEATURE-AUTH-AND-ROLES.md`](../features/FEATURE-AUTH-AND-ROLES.md) | Backend `user/`, Frontend `layouts/LecturerLayout.tsx` | **Implemented** *(Dashboard `07.1` `/lecturer/dashboard` default `ROLE_HOME.LECTURER` + Admin Verification Gate `V11`)* |
| **3** | **Student Role** | Section 2 & Section 4 | [`docs/features/FEATURE-AUTH-AND-ROLES.md`](../features/FEATURE-AUTH-AND-ROLES.md) | Backend `user/`, Frontend `layouts/StudentLayout.tsx` | **Implemented** *(Student Desk `07.2`, Invite-Code Enrollment & Direct-Link `OPD-001 → A`)* |
| **4** | **Course Context** | Section 4 & Table 1 | [`docs/features/FEATURE-COURSE-AND-MATERIALS.md`](../features/FEATURE-COURSE-AND-MATERIALS.md) | Backend `course/` + Frontend `pages/courses/CoursesPage.tsx`, `StudentCoursesPage.tsx` | **Implemented** *(`V5` enrollments + `Spec 022` `V12` mandatory `courseCode`, soft archive & restore)* |
| **5** | **Teaching Materials (PDF/DOCX)** | Section 2 & Section 4 | [`docs/features/FEATURE-COURSE-AND-MATERIALS.md`](../features/FEATURE-COURSE-AND-MATERIALS.md) | Backend `material/` + MinIO Object Storage + `pages/materials/` | **Implemented** *(incl. `Spec 020` `02.7` RAG Chunk Inspector & `Spec 022` `FAILED` re-upload; `QA-003/004` live `PASS`)* |
| **6** | **Document Processing & Chunking** | Section 4 & Section 6 | [`docs/features/FEATURE-DOCUMENT-PROCESSING-AND-RAG.md`](../features/FEATURE-DOCUMENT-PROCESSING-AND-RAG.md) | AI Service `ingestion/` (parser + chunker) | **Implemented** *(`QA-005` & `test_live_flow1.py` live `PASS`)* |
| **7** | **RAG Retrieval (pgvector)** | Section 4 & Section 7 | [`docs/features/FEATURE-DOCUMENT-PROCESSING-AND-RAG.md`](../features/FEATURE-DOCUMENT-PROCESSING-AND-RAG.md) | AI Service `retrieval/` + pgvector HNSW (`vector(768)`) | **Implemented** *(`V10` embedding metadata isolation + `<sources>` boundary + live Gemini retrieval `PASS`)* |
| **8** | **AI Case Draft Generation** | Section 4 & Section 6 | [`docs/features/FEATURE-CASE-GENERATION.md`](../features/FEATURE-CASE-GENERATION.md) | AI Service `generation/` (Structured Output) + `pages/cases/AiStudioPage.tsx` | **Implemented** *(`Spec 020` dual-mode Branching & Review Study + `V10` DB idempotency + `test_live_flow2.py` live `PASS`)* |
| **9** | **Two Learning Modes** | Proposal line 34, 75 | [`docs/architecture/DATA-FLOW.md`](../architecture/DATA-FLOW.md) | Backend `cases.learning_mode`, Frontend types | **Implemented** |
| **10** | **Branching Decision Tree** | Section 2 & Section 4 | [`docs/features/FEATURE-DECISION-TREE.md`](../features/FEATURE-DECISION-TREE.md) | Backend `case/`, Frontend ReactFlow (`pages/cases/`) | **Implemented** |
| **11** | **Situation Node & Options** | Section 4 & Section 9 | [`docs/features/FEATURE-DECISION-TREE.md`](../features/FEATURE-DECISION-TREE.md) | Backend DB `case_nodes`, `case_options` | **Implemented** |
| **12** | **Consequences (Author/Approved)** | Section 4 & Section 9 | [`docs/features/FEATURE-DECISION-TREE.md`](../features/FEATURE-DECISION-TREE.md) | Backend `case_options.consequence` field | **Implemented** |
| **13** | **Lecturer Review & Edit** | Section 2 & Section 4 | [`docs/features/FEATURE-CASE-REVIEW.md`](../features/FEATURE-CASE-REVIEW.md) | Frontend `pages/cases/CaseReviewPage.tsx` | **Implemented** |
| **14** | **Lecturer Approval & Publishing** | Section 7 & Section 10 | [`docs/features/FEATURE-CASE-REVIEW.md`](../features/FEATURE-CASE-REVIEW.md) | Backend `CaseStatus` (`APPROVED`, `PUBLISHED`) | **Implemented** |
| **15** | **Branching Case Player** | Proposal line 35, 76 | [`docs/features/FEATURE-BRANCHING-STUDY.md`](../features/FEATURE-BRANCHING-STUDY.md) | Frontend `pages/branching/BranchingCasePlayerPage.tsx` | **Implemented** |
| **16** | **Attempt & Retry Model** | Proposal line 35, 59, 76 | [`docs/features/FEATURE-BRANCHING-ATTEMPT.md`](../features/FEATURE-BRANCHING-ATTEMPT.md) | Backend `branching-attempt/` + DB `branching_attempts` | **Implemented** |
| **17** | **Reasoning per Attempt** | Proposal line 35, 59, 76 | [`docs/features/FEATURE-BRANCHING-STUDY.md`](../features/FEATURE-BRANCHING-STUDY.md) | Backend `reasoning/` + DB `student_reasoning` | **Implemented** |
| **18** | **Outcome & Student Reflection** | Proposal line 35, 60, 76 | [`docs/features/FEATURE-REFLECTION.md`](../features/FEATURE-REFLECTION.md) | Frontend `pages/branching/ReflectionPage.tsx` | **Implemented** |
| **19** | **Review Study Mode** | Proposal line 37, 61, 77 | [`docs/features/FEATURE-REVIEW-STUDY.md`](../features/FEATURE-REVIEW-STUDY.md) | Backend `review-study/`, Frontend `pages/review-study/ReviewStudyPage.tsx` | **Implemented** *(incl. `Spec 020` AI Review Study generation, `Spec 023` version-family lock & `Spec 025` deadlines)* |
| **20** | **Review Submissions (1 per case)** | Proposal line 37, 77 | [`docs/features/FEATURE-REVIEW-STUDY.md`](../features/FEATURE-REVIEW-STUDY.md) | Backend DB `review_study_submissions` (`UNIQUE`) | **Implemented** |
| **21** | **Lecturer Review & Feedback** | Proposal line 37, 61, 77 | [`docs/features/FEATURE-LECTURER-FEEDBACK.md`](../features/FEATURE-LECTURER-FEEDBACK.md) | Backend `lecturer-feedback/`, `pages/feedback/` | **Implemented** *(incl. `Spec 024` Zero-Grading AI Feedback Draft Suggest & `04.1/04.2` case filter)* |
| **22** | **Reflection on Review Feedback** | Proposal line 37, 61, 77 | [`docs/features/FEATURE-REFLECTION.md`](../features/FEATURE-REFLECTION.md) | Frontend `pages/feedback/ReviewFeedbackPage.tsx` | **Implemented** |
| **23** | **AI Reasoning/Challenge Support** | Proposal line 40, 63, 78 | [`docs/features/FEATURE-CHALLENGE-SUPPORT.md`](../features/FEATURE-CHALLENGE-SUPPORT.md) | AI Service `challenge_support/`, Backend `challenge-support/`, `pages/challenge/` | **Implemented** *(`test_live_qa015.py` dual-mode live Gemini `PASS`)* |
| **24** | **1–2 Challenge Rounds Max** | Proposal line 40, 63, 78 | [`docs/features/FEATURE-CHALLENGE-SUPPORT.md`](../features/FEATURE-CHALLENGE-SUPPORT.md) | Backend DB check constraint + AI Service schema | **Implemented** |
| **25** | **No AI Grading / No Pass-Fail** | Proposal line 40, 63, 78 | [`docs/features/FEATURE-CHALLENGE-SUPPORT.md`](../features/FEATURE-CHALLENGE-SUPPORT.md) | System Invariant INV-10 | **Implemented** |
| **26** | **Basic Learning-Flow Statistics** | Proposal line 65, 87 | [`docs/features/FEATURE-BASIC-STATISTICS.md`](../features/FEATURE-BASIC-STATISTICS.md) | Backend `statistics/`, Frontend `pages/statistics/StatisticsPage.tsx` | **Implemented** *(anonymized cohort & branch selection analytics + `2,329/2,329` `APPROVED` EN copy)* |
| **27** | **Notification & Deadline Reminders** | Section 4 (p. 7) + `ADR-003 §2.4` | [`docs/features/FEATURE-NOTIFICATIONS.md`](../features/FEATURE-NOTIFICATIONS.md) | Backend `notification/` + `V15` (`notifications`, `notification_deliveries`) + `HeaderActions.tsx` | **Implemented** *(`Spec 025` `V15`: In-App Notification Bell + deduplicated `24H`/`2H` email & in-app deadline reminders)* |
| **28** | **Quantitative Evaluation (Case Quality)**| Section 4 & Section 6 | [`docs/features/FEATURE-EVALUATION.md`](../features/FEATURE-EVALUATION.md) | AI/Backend `evaluation/` + Frontend `pages/rubric/CaseRubricPage.tsx` | **Implemented** *(`BE-033` + `FE-029` `07.8` / `10.8` with `APPROVED` EN copy)* |
| **29** | **Research Data Collection** | Section 6 & Section 10 | [`docs/features/FEATURE-EVALUATION.md`](../features/FEATURE-EVALUATION.md) | `evaluation/` export + Offline trial boundary | **Implemented (with conditions) / Offline Trial** *(`BE-033` PR `#80` merged with 5 PO-accepted MVP risks; classroom survey offline)* |
| **30** | **Research Dataset / Evaluation** | Section 6 & Section 10 | [`docs/features/FEATURE-EVALUATION.md`](../features/FEATURE-EVALUATION.md) | Offline / Research report boundary | **Offline Trial / Partial** *(in-platform CSV merged PR `#80`; statistical study conducted post-trial)* |

---

## 2. Summary of Implementation Status

- **`Implemented` (`28` core Proposal items + Option D extensions `Specs 019–026`: OAuth/OIDC & Password Recovery `V11`, Course Restore & `FAILED` Re-upload `V12`, Immutable Case Versioning `V13`, Pivotal Reasoning & AI Feedback Draft Suggest `V14`, Deadlines/Notifications & Admin `7d/30d` Chart `V15`, Typography/L10N/Responsive `Spec 026`)**: active and verified across tiers on `develop` (`31c438b`) + `Spec 027` live QA suites.
- **`Partial / Offline Classroom Trial` (`2` research items #29–#30)**: in-platform rubric storage & anonymized CSV export (`BE-033`) are implemented; classroom student survey & statistical hypothesis analysis run offline after Pilot deployment, and **Human UAT (`QA-017` / `EBA-82`)** remains `PENDING HUMAN EXECUTION` ([`docs/qa/HUMAN-UAT-READINESS-PACK.md`](../qa/HUMAN-UAT-READINESS-PACK.md)).


## RCV-03 recovery overlay — 2026-11-30

OPD-001→A/FND §1 → spec015 FR001/002 → enrollment-only course detail/list, unchanged direct PUBLISHED-case access. FR003/004 → explicit isolated target/sentinel, status/shape/content assertions, fail exits and exact-ID cleanup. FR005/006/007 → original candidate provenance and separate current API/browser evidence. Worktree code is not develop verification; no whole QA021/022/UI/time-expiry or current QA016 load Done.
