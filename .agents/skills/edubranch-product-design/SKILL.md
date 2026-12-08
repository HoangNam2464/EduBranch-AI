---
name: edubranch-product-design
description: >-
  Guides Design-First UI/UX architecture, content-weighted layout selection,
  table-first operational data views, interactive analytics, notification
  lifecycle UX, academic UX writing, and independent Chrome visual review for
  EduBranch-AI. Activate whenever designing, creating, refactoring, reviewing,
  or verifying any Frontend screen, layout, chart, component, stylesheet, or
  user-facing VI/EN copy in EduBranch-AI. Not for backend-only SQL/NestJS or
  internal FastAPI tasks with zero UI surface.
---

# EduBranch-AI Product Design & Design-First UI Skill

Use this skill as the single design-engineering runbook for EduBranch-AI (`frontend/`). Passing unit tests, CI builds, or `overflowX === 0` assertions **never** proves visual quality. Every screen must look and behave like a cohesive, purpose-built university and enterprise software platform (drawing structural discipline from Instructure / Canvas LMS, Ant Design Layout, GOV.UK Design System, Nielsen's 10 Heuristics, Anthropic `frontend-design`, and Lucian UX/UI Prompt) inside EduBranch-AI's ratified stack and PO-approved Light Navy/Sky identity (`R01` + `docs/05_FIGMA.md`).

---

## 1. Design-First Operating Methodology (Mandatory Sequence)

Never jump straight into patching CSS classes or isolated cards. Execute every UI change in this order:

1. **Understand Business Purpose & Real Data**: Identify what decisions the Lecturer, Student, or Administrator makes on this screen and inspect the real PostgreSQL/API data shapes (never invent fake numbers or hide genuine operational errors).
2. **Study Whole-Page Reference Patterns**: Select the right information density for the job—executive analytics centers for system monitoring, dense tables or master-detail rows for operational management, calm `65–75ch` workspaces for academic reading/writing, and narrative sections only on the public landing page.
3. **Analyze Whole-Page Content Weight**: Evaluate top-to-bottom alignment axes, column proportions, and natural content heights. **Never force two blocks with different purposes and content volumes to share equal height** when doing so creates dead blank space in the shorter block.
4. **Establish Target Design Blueprint**: Define the target full-page layout (in approved Figma or a rendered `1440px` target blueprint) before modifying runtime components.
5. **Pre-Code Visual Critique**: Inspect the target layout visually for wrapped headers, cramped badges, left-skewed empty states, redundant cards, or ambiguous button labels.
6. **Shared-First Implementation**: Fix root causes in shared layouts/primitives (`components/ds/`, `components/feedback/`, `layouts/shell/`), and delete superseded components in the same change.
7. **Role-Separated Verification**:
   - **Visual Reviewer** opens the live site in real Google Chrome (`http://localhost:5173`), scrolls top-to-bottom, switches between sibling screens, interacts with charts/menus/notifications, and judges visual quality independently of unit tests.
   - **Business QA & Independent Code Reviewer (QG2)** verify data truthfulness, RBAC, pedagogical invariants, persistence across `F5`/navigation/re-login, and clean code hygiene.

---

## 2. Non-Negotiable Identity, Language & Pedagogical Boundaries

1. **Ratified Stack & Tokens (`R01 §0` & `frontend/src/index.css`)**:
   - React 19 + TypeScript + TailwindCSS v4 + Zustand + React Router + `i18next` + `lucide-react` + `framer-motion`. Never add competing UI/chart frameworks without PO approval, never add dark mode, and never duplicate raw `#hex` color literals across docs (`AGENTS.md` Rule 9).
   - Surfaces follow one clean ladder: `bg-page` (shell) → `bg-canvas` (`rounded-eb-xl`) → `bg-surface` (`rounded-eb-xl` / `rounded-eb-lg`, `shadow-eb-card`) → at most **one** flat inset (`bg-canvas` or `bg-surface-muted`, no heavy border, no second shadow). Never combine `border border-line` with `shadow-eb-card`.
   - Typography: `Plus Jakarta Sans` (`--font-display`) for headings; `Inter` (`--font-sans`) for UI controls, tables, forms, and Vietnamese/English prose; `tabular-nums` on all metrics, counts, timestamps, and numeric table columns. Never use `text-ink-muted` for information the user must read (`12px+` `text-ink-secondary`).
2. **Bilingual Placement Rule (PO Decision 2026-12-08)**:
   - Vietnamese (`vi`) is the default language; persisted user choice (`localStorage["edubranch-lang"]`) and full English (`en`) support are preserved across the entire product.
   - **Authentication screens (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/callback`, `/auth/pending-verification`, `/admin/login`) do NOT render `LanguageSwitcher`**. Language selection lives cleanly inside the application (`AppShell` `HeaderActions`, `ProfileEditPage`) and public `PublicNav`.
3. **Pedagogical & Security Invariants (`FND §4–§6`)**:
   - Students see `PUBLISHED` cases only (`INV-01`).
   - Branching Study Experience phase shows **zero** consequences, reasoning forms, or tree graphs mid-flow; consequences and alternatives appear only in `Journey Review`.
   - Zero AI grading (`Điểm`, `Đạt`, `Trượt`, `Đúng`, `Sai`, `Score`, `Grade` are forbidden on student work; `Rubric` rates case quality for academic research only).
   - Socratic AI Challenge Support is capped at 2 rounds (`Vòng N/2`).
   - Underlying Case Versioning (`case_group_id`, `version`, immutability when student activity exists) stays 100% intact even when technical version tags are hidden from summary views.

---

## 3. Adaptive Page Archetypes (Guidelines, Not Mechanical Formulas)

Token scales, grid columns, and badge counts are defaults—adapt proportions to real content weight:

1. **Executive Observability Dashboard (`AdminDashboardPage`)**:
   - Built for monitoring, anomaly detection, and triage—never a sparse 2-widget summary.
   - Organize clearly across 8 operational dimensions using real database metrics: (1) Key KPIs, (2) Interactive time-series trend (`7d`/`30d`, series isolation so high-volume logins never flatten learning completions, hover crosshair & tooltip, `prefers-reduced-motion`-safe transitions), (3) User role structure & weekly signup sparkline, (4) Case distribution by learning mode & lifecycle status, (5) AI generation health & failure causes, (6) Document processing pipeline status, (7) Compact recent system events table, and (8) Actionable unresolved issues with explicit triage state.
2. **Operational Data Management (`AdminCourses`, `AdminUsers`, `AdminCases`, `AdminLogs`, `AdminAiConfig`, `LecturerCourses`, `CasesPage`, `MaterialsPage`, `FeedbackQueue`)**:
   - **Management screens are NOT Landing Pages.** Prefer dense Data Tables, compact hairline row lists (`divide-y divide-line-soft`), compact summary strips, and Master-Detail panels over oversized multi-tier cards or decorative `160px` pastel icon thumbnails.
   - Display only essential decision columns per row; group secondary actions into a compact row menu (`⋯`) when appropriate; enforce `whitespace-nowrap` on table headers (`<th>`), codes, status pills, dates, and action cells so short labels never break awkwardly across lines.
3. **Notification & System Alert Lifecycle (`HeaderActions` & Dashboard Triage)**:
   - Distinguish **Unread notifications (`Chưa đọc`)**, **Read / History (`Đã đọc · Lịch sử`)**, and **Unresolved system alerts (`Vấn đề cần xử lý`)**.
   - Viewing or marking a notification updates PostgreSQL `read_at` and decrements unread counts immediately, persisting across `F5`, navigation, and re-login; read items never reappear styled as new.
   - System alerts remain tracked until the underlying database issue actually resolves (`count === 0`). Clicking `Xem chi tiết` navigates to inspect the problem and **never** falsely marks an error resolved; explicit admin acknowledgement transitions the alert to a persisted tracking state (`Đã ghi nhận · Đang theo dõi`) that automatically re-escalates if new failures occur.
4. **Editor, Learning, Public & Auth Workspaces**:
   - **Editor (`AiStudio`, `CaseReview`, `RubricWorkspace`)**: Sticky governance bar, progressive disclosure (`Lịch sử chỉnh sửa` shown only when `versions > 1`), direct case selection without redundant/misnamed status-label buttons, and symmetrically centered empty states (`mx-auto` on shared `StateCard`).
   - **Learning (`Branching`, `Challenge`, `Reflection`, `ReviewStudy`)**: Distraction-free `max-w-[72ch]` reading/writing flow with clear phase progression.
   - **Public & Auth**: Narrative single-scroll `LandingPage` (zero `opacity: 0` scroll traps, zero narrow horizontal pill collisions that crush Vietnamese labels into 3-line stacks) and clean 50/50 `AuthSplitLayout` without floating language toggles.

---

## 4. Academic UX Writing & Clean Code Hygiene

1. **Zero Technical Jargon on User Screens**:
   - Hide `v1/v2/v3` badges on cards/tables/filters; replace `chunk` → `Đoạn nội dung nguồn`, `RAG Source Inspector` → `Nội dung tài liệu đã đọc`, `Attempt #2` → `Lần làm thứ 2`; never expose `~token` counts, `embeddingModel` IDs, raw `HTTP_502`/`500` codes, or JSON error payloads (`{"detail":...}`).
   - Keep identical keys in `vi.json` and `en.json` and ensure `node scripts/l10n-approval-check.mjs --release` exits `0` (never self-approve `PROPOSED` English registry rows per `AGENTS.md` Rule 6).
2. **Clean Runtime Code**:
   - Never place `Spec 0xx`, `OPT-D`, `PX-*`, `QG`, or `"do not modify"` tombstones in runtime `.ts`/`.tsx`/`.css` files.
   - Delete replaced components/helpers and unused imports in the same PR—never leave dead parallel UI implementations behind.

---

## 5. Whole-Page Visual Inspection Checklist (Before Presenting to PO)

Open `http://localhost:5173` in real Google Chrome and verify with human visual judgment top-to-bottom:
- Do headings, toolbars, table columns, and cards share clean vertical alignment axes?
- Are row/column proportions weighted to actual content, with zero giant blank boxes beside short charts and zero oversized cards for 3-field records?
- Are all badges, status pills, table headers, course codes, and buttons single-line (`whitespace-nowrap`) with zero awkward mid-phrase wrapping?
- Is every `EmptyState` / `NoResultsState` / `ErrorState` centered symmetrically inside its container?
- Does every button label match its true business verb and disabled/active state?
- Do interactive charts show accurate real-DB tooltips, hover highlights, and period/series transitions while honoring `prefers-reduced-motion`?
- Do notification read states and system-alert acknowledgements persist across `F5`, route changes, and logout/re-login?
