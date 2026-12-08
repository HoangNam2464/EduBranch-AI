---
name: edubranch-product-design
description: >-
  Guides UI/UX architecture, layout selection, shared Design System component
  reuse, academic UX writing, anti-AI-slop visual refinement, clean code
  hygiene, and live whole-page browser acceptance for EduBranch-AI. Activate
  whenever creating, refactoring, reviewing, or verifying any Frontend screen,
  layout, component, stylesheet, or user-facing VI/EN copy in EduBranch-AI. Not
  for backend-only SQL/NestJS or internal FastAPI tasks with zero UI surface.
---

# EduBranch-AI Product Design & UI Architecture Skill

Use this skill as the single design-engineering runbook for EduBranch-AI (`frontend/`). It synthesizes higher-education LMS architecture (Instructure / Canvas LMS), public-service task clarity (GOV.UK Design System), enterprise workspace structure (Ant Design Layout), usability fundamentals (Nielsen's 10 Heuristics), intentional aesthetic restraint (Anthropic `frontend-design`), and interactive state craft (Lucian UX/UI Prompt) inside EduBranch-AI's ratified stack and PO-approved brand identity (`R01` + `docs/05_FIGMA.md`).

---

## 1. Non-Negotiable Identity & Stack Boundaries

1. **Ratified Stack Only**: React 19 + TypeScript + TailwindCSS v4 (`frontend/src/index.css` `@theme`) + Zustand + React Router + `i18next` (`vi.json` default, `en.json` switch) + `lucide-react` + `framer-motion`. Never install competing UI libraries, dark-mode toggles, or unscoped external widget stylesheets.
2. **Approved Brand & Typography (`R01 §0` & `frontend/src/index.css`)**:
   - **Theme**: Light mode only (`bg-page`, `bg-canvas`, `bg-surface`, `bg-surface-muted`, `bg-selected` tokens defined solely in `frontend/src/index.css`). Never add `.dark` or dark palettes, and never duplicate hex literals across docs (`AGENTS.md` Rule 9).
   - **Color Semantics**: `primary` (Navy) = primary actions, active navigation, focal series; `accent` (Sky) = data/chart highlights (never body text); semantic tokens (`success`, `warning`, `error`, `info`) strictly carry meaning, never decoration.
   - **Typography**: `Plus Jakarta Sans` (`--font-display`) for headings and brand titles; `Inter` (`--font-sans`) for UI controls, tables, forms, and long-form Vietnamese/English academic text.
3. **Pedagogical & Security Invariants (`FND §4–§6`)**:
   - Students see `PUBLISHED` cases only (`INV-01`).
   - Branching Study Experience phase shows **zero** consequence cards, reasoning inputs, or tree graphs mid-flow; consequences and alternative options appear only in `Journey Review`.
   - Zero AI grading (`Điểm`, `Đạt`, `Trượt`, `Đúng`, `Sai`, `Score`, `Grade`, or green/red judgment branches are forbidden on student work; `Rubric` evaluates case quality for research only).
   - Socratic AI Challenge Support is capped at 2 rounds (`Vòng N/2`).
   - Underlying Case Versioning data (`case_group_id`, `version`, immutability when student activity exists) is preserved 100% in services/state even when technical version tags are hidden from default cards.

---

## 2. Five-Layer UI Architecture

Design and refactor top-down through five layers—never patch isolated cards or buttons ad hoc:

`Design Tokens → Shared Components → 8 Layout Templates → Business Screens → User Journeys`

### Layer 1 — Design Tokens (`frontend/src/index.css`)
- **One Surface Ladder (`R01 §3.2`)**:
  `bg-page` (shell) → `bg-canvas` (`rounded-eb-xl`) → `bg-surface` (`rounded-eb-xl`, `shadow-eb-card`) → **at most one** flat inset (`bg-canvas` or `bg-surface-muted`, `rounded-eb-lg` / `rounded-eb-md`, **no shadow, no heavy border**).
  - **Hard Ban**: Never place a `bg-surface border-line shadow-eb-card` card inside another `bg-surface shadow-eb-card` card, and never combine `border border-line` with `shadow-eb-card` (which already carries an inset 1px border). Separate items inside a card using `divide-y divide-line-soft` hairline rows or flat `bg-canvas` rows.
- **Consistent Shape Scale**:
  - `rounded-eb-xl` (`18px`): shell canvas, top-level section cards, `MetricCard`, modal dialogs.
  - `rounded-eb-lg` (`12px`): standalone grid cards (`CourseCard`, `CaseLibraryCard`), inset panels.
  - `rounded-eb-md` (`8px`): form controls, table wrappers, compact tiles, toasts.
  - `rounded-eb-sm` (`6px`): buttons, inline tags, code chips.
  - `rounded-full`: status badges, avatars, numeric count chips only.
  - Avoid arbitrary pixel radii (`rounded-[13px]`, `rounded-[14px]`, `rounded-[16px]`) unless matching an exact measured graphic frame.
- **Typography Scale & Contrast**:
  - Shell Page Title (`h1`): `22px/28px`, `font-semibold` (`--font-display`), `text-ink`, never truncated at `1440px`.
  - Card / Section Title (`h2`): `16px/24px`, `font-semibold` (`--font-display`), `text-ink`.
  - Item / Row Title (`h3`): `14px–15px/20px`, `font-medium` (`--font-sans`), `text-ink`.
  - Body & Controls: `14px/20px`, `font-normal`, `text-ink` / `text-ink-secondary`.
  - Academic Reading & Writing (case context, dilemma, reasoning, reflection, feedback): `15px/24px`, `max-w-[72ch]`.
  - Captions & Metadata: `12px/16px`, `text-ink-secondary`. **Never** use `text-ink-muted` for readable metadata—reserve `ink-muted` for input placeholders, disabled states, and decorative dividers.
  - Metrics & Counts: `28px/36px` (`font-semibold tabular-nums`) in KPI cards; `tabular-nums` on all table numbers, dates, and counters.
- **4/8px Spacing Rhythm**:
  - Page vertical section gap: `gap-5` (`20px`).
  - Standard section card padding: `p-5` (`20px`) or `p-6` (`24px` on spacious reading/forms).
  - Grid gap: `gap-4` (`16px`) or `gap-5` (`20px`).

### Layer 2 — Shared Components (`frontend/src/components/ds` & `components/feedback`)
Always reuse shared primitives; never hand-roll raw `<input type="search">`, `<select>`, tab strips, or custom KPI tiles on feature pages:
- **Actions**: `Button` (`primary`, `secondary`, `tonal`, `danger`, `ghost`). **At most ONE `primary` button per screen toolbar or dialog.** Secondary/row actions use `secondary` or `ghost` (`size="sm"`).
- **Toolbars & Filtering**: `SearchField`, `FilterControl`, `StatusTabs`, `ResultCount`, `Pagination`.
- **Data & Status**: `MetricCard` (`inline` or `kpi`), `CaseStatusBadge`, `LearningModeBadge`, `AiOriginBadge`, `ProcessingBadge`, `SubmissionBadge`, `StatusPill`, `CourseCard`, `SectionHeading`.
- **Feedback & Overlays**: `Dialog`, `ToastRegion` + `Toast` (always inside `ToastRegion`, never inline in document flow), `SkeletonRegion` / `SkeletonLine`, `EmptyState` (one page-level empty state when the whole view is empty), `NoResultsState`, `ErrorState`.

### Layer 3 — The 8 Purpose-Driven Layout Templates

Map every route to one of these eight structural templates so sibling business screens share identical alignment, toolbar placement, and top-to-bottom balance:

| # | Layout Template | Structure & Vertical Rhythm | Assigned EduBranch-AI Screens |
|---|---|---|---|
| **1** | **Public Layout** | `PublicNav` (sticky, `max-w-7xl`) → narrative single-scroll sections (`Hero`, `HowItWorks`, `LearningModes`, `Lifecycle`, `Roles`, `FAQ`, `CTA`) with consistent section padding → `PublicFooter`. | `LandingPage` |
| **2** | **Authentication Layout** | `AuthSplitLayout` (`max-w-7xl`, 50/50 desktop): brand showcase panel left + centered form (`max-w-[440px]` login/recovery, `max-w-[480px]` register) right, single top-right `LanguageSwitcher`, fixed-height field error slots. | `LoginPage`, `RegisterPage`, `ForgotPasswordPage`, `ResetPasswordPage`, `OAuthCallbackPage`, `LecturerPendingVerificationPage`, `AdminLoginPage` |
| **3** | **Dashboard Layout** | Top `MetricCard` KPI row (`3` or `4` equal columns) → balanced primary operational row (`2-col` actionable queues or `2/3` assignments + `1/3` compact schedule/courses rail that aligns cleanly without dead half-columns) → full-width secondary portfolio/calendar section. | `LecturerDashboardPage`, `StudentDeskPage`, `AdminDashboardPage` |
| **4** | **Management List / Table Layout** | Optional compact summary strip → single cohesive `bg-surface rounded-eb-xl p-5 shadow-eb-card` container holding: (a) `Toolbar` (`SectionHeading` left; `SearchField` + `FilterControl` + `StatusTabs` + **1 Primary CTA** right), (b) uniform Table (`bg-surface-muted` header, `divide-y divide-line-soft`, right-aligned `tabular-nums`, equal-width action column) or responsive Card Grid (`2 → 3 → 4` cols), (c) footer `ResultCount` + `Pagination`. | `CoursesPage` (master-detail list), `StudentCoursesPage`, `CasesPage`, `LecturerFeedbackPage` (queue), `AdminUsersPage`, `AdminCoursesPage`, `AdminCasesPage`, `AdminLogsPage` |
| **5** | **Detail Layout** | Contextual back link & breadcrumb in `AppShell` header → top 3–4 `MetricCard` summary row → `2/3 + 1/3` (`lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]`) split: primary list/excerpts/charts on left (`2/3`), structured `<dl>` metadata summary & guidance cards on right (`1/3`). | `MaterialsPage`, `RagSourceInspectorPage` (*Document Content Reader*), `StatisticsPage`, `AdminAiConfigPage` |
| **6** | **Editor Workspace Layout** | Focused authoring workspace: either 3-step progressive wizard with unified bottom step bar (`Step X of 3` left, `Back` + `Primary Next` right) OR `2/3` structured academic editor + `1/3` live decision-tree / source-passage / rubric rail + sticky `CaseGovernanceBar`. | `AiStudioPage`, `CaseReviewPage`, `CaseRubricPage`, `AdminRubricPage` |
| **7** | **Learning Workspace Layout** | Calm academic reading & writing environment (`max-w-[72ch]` prose, zero noisy chrome): `2/3` primary scenario/timeline/analysis workspace + `1/3` compact case context & progress rail; clear single primary transition between Experience → Journey Review → Socratic Challenge → Reflection / Lecturer Feedback. | `BranchingCasePlayerPage`, `StudentAttemptsHistoryPage`, `BranchingReviewPage`, `ChallengeSupportPage`, `ReflectionPage`, `ReviewStudyPage`, `ReviewFeedbackPage`, `StudentSubmissionFeedbackPage` |
| **8** | **Settings Layout** | Clean `2-column` (`lg:grid-cols-12`, `5 + 7` or `4 + 8`) grouped cards with `<dl>` key-value rows separated by `divide-y divide-line-soft`, explicit read-only explanations, and bottom-right primary save CTA. | `ProfileEditPage`, `AdminSettingsPage` |

---

## 3. Eliminating AI-Generated Aesthetics ("Chanel Restraint Rule")

Before finishing any screen, audit and remove these AI-generated tells:
1. **Nested Boxes**: Flatten `Card > bordered box > bordered chip` hierarchies into one card surface with clean whitespace or `1px` `divide-line-soft` dividers.
2. **Badge & Pill Overload**: At most **2 badges** on a summary card (e.g., `CaseStatusBadge` + `LearningModeBadge`). Never stack 4–5 competing pills on one title line.
3. **Decorative Chrome**: Remove redundant ALL-CAPS eyebrows above self-explanatory headings, monospace fonts on normal academic course codes, duplicate "New Cases" lists already shown inches away, and decorative gradients outside the Landing/Auth brand panel.
4. **Top-Heavy / Broken Lower Page Proportions**: Scroll every screen top-to-bottom. Never leave a tall narrow column beside an empty 600px void, never hardcode arbitrary pixel heights (`min-h-[646px]`) that trap whitespace, and never stretch small cards to unnatural heights.

---

## 4. User-Centric Educational UX Writing (Zero Technical Jargon)

Write from a university lecturer's or student's mental model (Heuristic #2 — *Match Between System and the Real World*):

| Forbidden Technical Jargon in UI | Approved Higher-Education Copy (VI / EN concept) |
|---|---|
| `v1`, `v2`, `v3` default badges on case cards or dashboard rows | **Never show version tags on cards/queues.** Show status (`Bản nháp`, `Đang sử dụng` / `Đã xuất bản`) only; place revision history (`Lịch sử chỉnh sửa`) inside the Case Editor via progressive disclosure. |
| `Chunk`, `Chunks`, `Indexed chunks`, `Split into chunks` | `Đoạn nội dung nguồn` / ` Tách đoạn nội dung` (`Source passages`) |
| `RAG`, `RAG Source Inspector`, `RAG indexing` | `Nội dung tài liệu đã đọc` / `Chuẩn bị nguồn trích dẫn` (`Document excerpts` / `Source preparation`) |
| `Vector`, `Embedding`, `Embedding model`, `~420 tokens` | Hide internal model/token counters from academic screens; describe processing simply as `Đọc & lập mục lục nội dung` (`Indexing content for citation`). |
| `case_group_id`, `version lineage`, `idempotency key` | Never expose internal identifiers; translate conflicts into plain action guidance (`Yêu cầu đang được xử lý, vui lòng thử lại`). |
| `Attempt #2`, `Lần làm #2`, `Lượt làm #2` | `Lần làm thứ 2` (natural Vietnamese ordinal phrasing). |
| `HTTP 403`, `Chưa có API...`, raw status codes / JSON | Polite, actionable guidance (`Bạn không có quyền truy cập mục này`, `Tính năng đang tạm gián đoạn, vui lòng thử lại`). |

- **L10N Parity & Release Gate**: Keep identical key sets in `frontend/src/locales/vi.json` and `en.json`. Always verify `node scripts/l10n-approval-check.mjs --release` passes (`EXIT=0`). Note that `en.json` values are hash-checked against `APPROVED` rows in `docs/l10n/shared-copy-review.md` and `specs/*/l10n-copy-review.md`—never self-mark `PROPOSED` English copy as `APPROVED` (`AGENTS.md` Rule 6); reuse approved plain-language English keys or batch-propose `en.json` copy updates in one table for PO sign-off.

---

## 5. Clean Code & Comment Hygiene Policy

1. **No Agent/Spec Tombstones in Runtime Code**: Never write Spec IDs (`Spec 021`, `OPT-D`, `PX-A`, `F-QG2-02`), Recovery history, prompt notes, Quality Gate logs, or `"do not edit this file"` warnings into runtime `.ts` / `.tsx` / `.css` comments. Governance belongs in `AGENTS.md`, `.agents/rules/`, and `docs/`.
2. **Keep High-Value Comments Only**: Retain concise comments explaining genuine pedagogical invariants (`INV-01`, 3-phase Branching rules, 2-round Socratic cap), security defenses (CSRF/OIDC state binding, `<sources>` boundary), migrations, or required license headers.
3. **Single Active Implementation**: When replacing an ad-hoc page helper or duplicate sub-component with a shared Design System component, delete the dead code and update tests/imports in the same change—never leave two parallel implementations.

---

## 6. Whole-Page Visual & Interactive Browser Acceptance

Code compilation and unit tests never prove UI quality. Every UI change MUST be verified on the live Docker stack (`http://localhost:5173`) using **Playwright Headed (`channel: 'chrome'`)** and/or **Chrome DevTools MCP**:

1. **Scroll Top-to-Bottom on Every Screen**: Inspect header → primary blocks → secondary blocks → footer as a real lecturer, student, and administrator.
2. **Cross-Screen Consistency Pairs**:
   - `LandingPage` ↔ `Login / Register / ForgotPassword / AdminLogin`
   - `LecturerDashboard` / `StudentDesk` / `AdminDashboard` ↔ `Management List/Table` screens
   - `CoursesPage` ↔ `MaterialsPage` ↔ `RagSourceInspectorPage` ↔ `AiStudioPage`
   - `CasesPage` ↔ `CaseReviewPage` ↔ `RubricWorkspace`
   - `StudentDeskPage` ↔ `BranchingCasePlayerPage` ↔ `BranchingReviewPage` ↔ `ChallengeSupportPage` ↔ `ReflectionPage` ↔ `ReviewStudyPage`
   - `LecturerFeedbackPage` ↔ `ReviewFeedbackPage` ↔ `StudentSubmissionFeedbackPage` ↔ `StudentAttemptsHistoryPage`
   - `AdminDashboard` ↔ `AdminUsers` ↔ `AdminCourses` ↔ `AdminCases` ↔ `AdminAiConfig` ↔ `AdminLogs` ↔ `AdminSettings`
3. **Viewport & State Matrix**: Check `1440×900`, `1920×1080`, `1280×800`, `1024×768`, and `390×844` (public/auth & responsive drawer) in both **`VI`** and **`EN`**, verifying long Vietnamese titles, rich data, empty states, error states, keyboard focus rings, zero console errors, and `BEFORE` vs `AFTER` visual comparison.
