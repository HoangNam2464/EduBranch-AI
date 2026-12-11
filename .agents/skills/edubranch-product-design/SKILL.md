---
name: edubranch-product-design
description: >-
  Guides Reference-Driven & Design-First UI/UX architecture, 60fps micro-interaction
  choreography, operation-flow clarity, table-first operational data views,
  interactive analytics, notification lifecycle UX, academic UX writing, and
  independent Chrome visual comparison against modern SaaS references for
  EduBranch-AI. Activate whenever designing, creating, refactoring, reviewing,
  or verifying any Frontend screen, layout, chart, motion, component, stylesheet,
  or user-facing VI/EN copy in EduBranch-AI. Not for backend-only SQL/NestJS or
  internal FastAPI tasks with zero UI surface.
---

# EduBranch-AI Product Design — Reference-Driven & Design-First UI Skill

Use this skill as the single design-engineering runbook for EduBranch-AI (`frontend/`). Passing unit tests, CI builds, or `overflowX === 0` assertions **never** proves visual quality. Every screen must look, read, and feel like a **Premium Educational SaaS** product designed by a real Product Design team—grounded in measured DOM/CSS/motion patterns from official modern SaaS references rather than outdated admin templates or ungrounded AI guesswork—inside EduBranch-AI's ratified stack and PO-approved Light Navy/Sky identity (`R01` + `docs/05_FIGMA.md`).

---

## 1. Reference-Driven Design Methodology (Mandatory 6-Stage Loop)

Never design from imagination alone and never patch isolated cards on top of broken operational flows. Execute every UI/UX task through this exact cycle:

`Reference → Structure Analysis → Design → Implementation → Visual Comparison → Interaction Testing`

1. **Reference Selection (Official Modern SaaS Sources)**:
   - **Layout, SaaS/AI/App Framing & Visual Rhythm**: `https://motionsites.ai`, `https://studio.motionsites.ai`, & `https://github.com/HoangNam2464/ai-teacher-copilot` (`frontend/src/styles/variables.css`, `landing.css`, `HeroSection.jsx`, `FeaturesSection.jsx`, `CTASection.jsx`, `Header.jsx`, `Footer.jsx`: soft brand-tinted overall backdrop, crisp white/`surface-soft` reading cards, light product-window hero preview with subtle brand halo, rounded showcase bands—adapted strictly to EduBranch-AI's Light Navy/Sky academic tokens; never switch to Academic Teal or import K-12 domain logic).
   - **Action Hierarchy, Forms, Modals & Navigation CTAs**: `https://cta.gallery` (1 unmistakable primary action per region, tactile specular primary surface, quiet bordered secondary controls, focused modals, zero decorative dead buttons, zero commercial pricing bloat).
   - **Typography & Vietnamese Diacritic Rigor**: `https://fontshare.com` (evaluate display/UI pairings empirically via WOFF2 glyph coverage for all 14 Vietnamese base vowels/consonants + 45 combined tones, OpenType `tnum`, and SIL OFL self-hosting license; never auto-replace `Plus Jakarta Sans` + `Inter` without visual comparison and PO approval—note ITF FFL fonts such as `Satoshi`, `General Sans`, `Switzer`, and `Cabinet Grotesk` omit `ơ/ư` hooks and forbid derivative glyph patching).
   - **Anchored Institutional Footer**: `https://footer.design` (balanced multi-column modern SaaS footer card so the bottom of public pages matches the craft of the hero, with 100% real navigable links).
   - **Micro-Interactions & 60fps Motion Choreography**: `https://60fps.design` (spring tabs/menus/search overlays, `tabular-nums` counter rolls, magnetic chart crosshairs/tooltips, deterministic pipeline step choreography, toast drop-in, and smooth reveal/hide—translated cleanly to React + `framer-motion` + CSS, never raw SwiftUI).
   - **Structural & Anti-AI-Slop Discipline**: `https://lucianlabs.dev/en/uxui-prompt/` (surface restraint, progressive disclosure, traceable RAG sources, content-weighted proportions).
2. **Structure & DOM/Motion Analysis**:
   - Inspect live reference exemplars in Chrome DevTools / Playwright (`getComputedStyle`, container widths, grid ratios, padding/gap tokens, typography scale/line-height, border/shadow recipes, and spring/duration curves) alongside real EduBranch PostgreSQL/API data shapes.
3. **Operation-Flow & Whole-Page Design**:
   - Map the end-to-end user goal first: `What the user wants → Where they find it → What input is required → How they execute → Immediate system feedback → Clear next step`. Eliminate circular navigation, duplicate toolbars, redundant modals, and database-shaped forms across `Course ↔ Teaching Materials ↔ Case Study ↔ Attempt/Submission ↔ Lecturer Feedback ↔ Learning History`.
   - Weight column and row proportions to real content volume—**never force unequal blocks to share equal height** when doing so creates empty placeholder whitespace.
4. **Shared-First Implementation**:
   - Implement tokens, motion presets (`components/ds/motion.ts`), and shared primitives (`components/ds/`, `components/feedback/`, `layouts/shell/`) first so every role screen inherits the upgrade cohesively; delete superseded components/assets in the same change.
5. **Independent Visual Comparison (Chrome Reference-vs-Live)**:
   - A separate **Visual Reviewer** opens both the live reference exemplars and `http://localhost:5173` in real Google Chrome at matching viewports (`1440×900`, `1024×768`, and `390×844` on public/auth), scrolls top-to-bottom, and critiques visual balance, spacing, Vietnamese diacritic clearance, footer craft, and density honestly.
6. **Live 60fps Interaction & Business QA**:
   - Test hover/focus/active states, `Ctrl+K` command search, animated KPIs & interactive charts, tab/drawer transitions, form validation, notification & alert persistence across `F5`/re-login, `VI ↔ EN` parity, and `prefers-reduced-motion: reduce`.

---

## 2. Universal 60fps Motion System (`60fps.design` → React + Framer Motion + CSS)

Motion exists solely to communicate spatial hierarchy, state change, and tactile responsiveness—never decorative loops or scroll-blocking `opacity: 0` traps:

| Motion Preset | Physics / Curve | Canonical Use | Reduced-Motion Fallback |
|---|---|---|---|
| `SPRING_PILL` | `type: "spring", stiffness: 520, damping: 38, mass: 0.8` | Sliding active indicator (`layoutId`) on `Sidebar`, `StatusTabs`, chart range/series pills, Bell tabs, and course filter chips | Instant state switch (`duration: 0`) |
| `SPRING_OVERLAY` | `type: "spring", stiffness: 480, damping: 36, mass: 0.9` (`scale: 0.97 → 1, opacity: 0 → 1`) | `Dialog` modals, `Ctrl+K` Command Search palette, dropdown popovers, master-detail drawers | `120ms` opacity fade only |
| `SPRING_TOAST` | `type: "spring", stiffness: 440, damping: 32` (`y: 12 → 0, opacity: 0 → 1`) | `ToastRegion` action confirmations and inline validation feedback | Instant appear/dismiss |
| `TAP_TACTILE` | `120ms` CSS / `whileTap={{ scale: 0.985 }}` | Primary/secondary buttons, clickable decision option cards (`A/B/C/D`), filter pills | Transform disabled (`motion-reduce:transform-none`) |
| `TWEEN_DATA` | `duration: 0.42, ease: [0.22, 1, 0.36, 1]` | `AnimatedCount` (`tabular-nums`) on KPI metrics, progress bar width sweeps, interactive SVG chart transitions | Jump directly to real DB value |
| `TWEEN_REVEAL` | `duration: 0.24, ease: [0.22, 1, 0.36, 1]` (`y: 8 → 0, opacity: 0 → 1`) | Accordion expand/collapse, Branching node-to-node advance, tab panel swap | Instant swap |

- **AI Pipeline Honesty**: Long AI operations (`Document Ingestion`, `Branching/Review Case Generation`, `Socratic Challenge`, `AI Feedback Suggest`) show deterministic pipeline steps + a real elapsed-seconds counter (`tabular-nums`). **Never** render fake percentage progress bars.

---

## 3. Non-Negotiable Identity, Typography, CTA & Pedagogical Boundaries

1. **Ratified Stack & Surface Ladder (`R01 §0–§3` & `frontend/src/index.css`)**:
   - React 19 + TypeScript + TailwindCSS v4 + Zustand + React Router + `i18next` + `lucide-react` + `framer-motion`. Light-only Navy (`primary`) & Sky (`accent`) surfaces—zero dark mode, zero purple/violet/neon AI gradients, zero raw hex literals duplicated across docs (`AGENTS.md` Rule 9).
   - Surface ladder: `bg-page` (shell) → `bg-canvas` (`rounded-eb-xl`) → `bg-surface` (`rounded-eb-xl` / `rounded-eb-lg`, `shadow-eb-card`) → at most **one** flat inset (`bg-canvas` or `bg-surface-muted`). Never stack `border border-line` on top of `shadow-eb-card`.
2. **Vietnamese-Safe Academic SaaS Typography**:
   - `Plus Jakarta Sans` (`--font-display`) for headings with generous diacritic headroom (`H1` `line-height: 1.16, tracking: -0.03em`; `H2` `1.25, -0.022em`; `H3` `1.35, -0.015em` so stacked Vietnamese marks like `ệ, ử, ẫ` never clip).
   - `Inter` (`--font-sans`) for UI controls, sentence-case table headers (avoid cramped ALL-CAPS Vietnamese headers), forms (`13.5–14px, line-height: 1.45`), numeric `tabular-nums` columns, and long academic case prose (`15.5–16px, line-height: 1.72, max-w-[68ch]`).
3. **CTA Gallery, Option Cards & 5-Tier Semantic Notices**:
   - At most **one** `primary` CTA per toolbar, card footer, or dialog (subtle top specular inner highlight + crisp brand fill); supporting actions use quiet `secondary`/`tonal`/`ghost`; destructive confirmations name the target object and use `danger`. Every visible control must execute a real route or mutation.
   - **Standardized Choice Bars (`OptionCard`)**: Across `Branching Study`, `Landing Decision Studio`, `Case Editor`, `AI Studio`, and `BranchStatsChart`, options render `A, B, C, D` in a uniform centered square key box at the start of the bar with natural multi-line text wrapping on the right (`cleanOptionContent` prevents `"A."` or leading-dash duplication). Selected/confirmed states use **`primary` Navy** exclusively—never red or green right/wrong colors.
   - **5-Tier Notice Hierarchy (`NoticeBanner`)**: Distinguish `important` (**Lưu ý quan trọng** — high-contrast red DS callout reserved for irrevocable constraints, never used to judge student choices), `warning` (amber operational caution), `error` (system/validation failure), `info` (calm guidance), and `success` (completed action).
4. **Bilingual Placement, Canonical Terminology & Natural UX Copy (PO Decision 2026-12-08)**:
   - Vietnamese (`vi`) default; persisted `localStorage["edubranch-lang"]` and full English (`en`) support across the product (`node scripts/l10n-approval-check.mjs --release` must exit `0`; never self-approve `PROPOSED` English keys per `AGENTS.md` Rule 6—batch English registry approvals explicitly with the PO).
   - **Preserve Canonical Product & Academic Terms**: Keep `Case Study`, `Branching Study`, `Review Study`, `AI Studio`, `Rubric`, `Dashboard`, `Socratic Challenge`, and `Journey Review` consistent across navigation, headers, and explanations; write explanations and actions in natural Vietnamese without mechanical em-dashes (`—`), `-- Chọn ... --` wrappers, decorative `...` ellipses, or premature heading truncation (`SectionHeading` wraps naturally).
   - **Authentication screens (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/callback`, `/auth/pending-verification`, `/admin/login`) do NOT render `LanguageSwitcher`**; keep it in `AppShell` (`HeaderActions`), `ProfileEditPage`, and `PublicNav`.
5. **Pedagogical & Security Invariants (`FND §4–§6`)**:
   - Students see `PUBLISHED` cases only (`INV-01`).
   - Branching Study Phase 1 (`Experience`) displays **zero** consequences, reasoning forms, or tree graphs mid-flow; consequences and alternative branches appear only in Phase 2 (`Journey Review`).
   - Zero AI grading (`Điểm`, `Đạt`, `Trượt`, `Đúng`, `Sai`, `Score`, `Grade` forbidden on student work; `Rubric` evaluates case quality for research only); Socratic Challenge Support capped at 2 rounds (`Vòng N/2`); Case Versioning (`case_group_id`, `version`, immutability when student attempts exist) preserved intact in data while technical `v1/v2` tags stay hidden from summary cards/tables.

---

## 4. Flagship Screen Architecture & Operational Flow Standards

1. **Public Landing & Anchored Institutional Footer (`/`)**:
   - Gentle blue-tinted overall backdrop (`landing-bg` / `landing-band`) with crisp white and `surface-soft` cards; frosted sticky `PublicNav` (`backdrop-blur-xl`); asymmetric Hero pairing clear value proposition + tactile primary/secondary CTAs + **light-surface Navy/Sky Decision Studio window** (`A/B/C` option bars, calm brand halo, zero dark-terminal or off-brand traffic-light/emerald colors); rounded Navy/Sky `LifecycleSection` showcase; smooth FAQ disclosure; soft-blue `CtaSection` transitioning into an **anchored multi-column `PublicFooter` card** (`100%` real navigable links).
2. **Authentication Split Shell (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/admin/login`)**:
   - Approved 3-role Figma split layout (`AuthSplitLayout` with `101deg` brand showcase gradient + `showcase-*.webp` device mockups on the left and clean borderless white form column on the right, tactile `44px` inputs, zero `LanguageSwitcher` per PO 2026-12-08).
   - **Zero-Shift Top-Anchored Registration (`/register`)**: Anchor `/register` from a fixed top baseline (`topAligned`, unified `48px` `RoleSelector` tiles, stabilized subtitle height, and `html { scrollbar-gutter: stable }`) so switching `Sinh viên ↔ Giảng viên` keeps the heading, role selector, and upper inputs at **`0.0px` `(x, y, width)` delta** and extends downward at the bottom only.
3. **Unified `AppShell`, `Ctrl+K` Command Search & Notification Lifecycle**:
   - Sliding `layoutId` active pill in `Sidebar`; real interactive **`Ctrl+K` / `⌘K` Command Search Palette** in `HeaderActions` for 1-keystroke keyboard/mouse navigation across role workspaces, courses, and cases; stabilized right-hand profile geometry (`min-w-[88px] max-w-[160px]` + compact `"Admin"` role subtitle across `VI/EN` per PO 2026-12-08) so switching `VI ↔ EN` produces **`0.0px` horizontal shift** in `HeaderActions`; Bell Notification & Alert Center separating `Chưa đọc`, `Đã đọc · Lịch sử`, and `Vấn đề cần xử lý` with PostgreSQL-persisted `read_at` and `V16` admin alert acknowledgements.
4. **Executive Observability Dashboard (`AdminDashboardPage`)**:
   - 8 real-DB functional groups with `AnimatedCount` KPIs, interactive `7d`/`30d` SVG trend chart (sliding range/series pills + spring-gliding hover crosshair/tooltip), role distribution donut + 8-week signup bars, animated distribution sweeps, compact recent events table, and persisted alert triage.
5. **Streamlined Course, Material, AI Studio & Case Management**:
   - Direct 1-click contextual progression across `Course ↔ Materials ↔ Read Content ↔ AI Studio ↔ Case Review & 4-Step Publish ↔ Feedback / Statistics` via contextual course workflow links (zero circular return-to-list detours).
   - `0px`-overflow `table-fixed` operational tables (`whitespace-nowrap` on headers, codes, status pills, dates, actions), animated master-detail drawers, cohesive `AiStudioPage` composer with live readiness rail, and centered `StateCard` empty/error states.
6. **Student Learning Desk & 3-Phase Case Workspaces**:
   - Focus-first `StudentDeskPage` with sliding course filter pills, active/upcoming work prioritized above completed history, segmented 3-phase Branching indicator (`1. Trải nghiệm → 2. Hồi cứu hành trình → 3. Phản tư`), calm `68ch` reading sheet, tactile `A/B/C/D` option cards, and smooth `240ms` node transitions.
7. **Clean Runtime Hygiene**:
   - Zero technical jargon (`v1/v2`, `chunk`, `~token`, `embeddingModel`, `HTTP_502`, raw JSON errors) on user screens; zero `Spec`/`OPT-D`/`PX`/`QG`/`"do not modify"` comments in `.ts`/`.tsx`/`.css` files.

---

## 5. Reference-vs-Live Visual & Interaction Verification Checklist

Before presenting any UI work to the PO, verify in real Google Chrome at `http://localhost:5173`:
- **Reference Craft Parity**: Side-by-side against the chosen `motionsites.ai`, `cta.gallery`, `footer.design`, and `60fps.design` exemplars at `1440×900`, does the screen exhibit crisp alignment axes, balanced top-to-bottom density, refined card/footer proportions, and unmistakable primary CTA focus?
- **Vietnamese Typography & Single-Line Discipline**: Are stacked Vietnamese diacritics (`ệ, ử, ẫ`) completely unclipped, table headers clean sentence-case, and all badges, pills, codes, and buttons single-line (`whitespace-nowrap`)?
- **60fps Feel & Accessibility**: Do `Ctrl+K` keyboard navigation, sliding `layoutId` pills, animated KPI numbers, chart crosshair/tooltips, modal spring transitions, and `prefers-reduced-motion` fallbacks run smoothly without layout shift or console errors?
- **Data & Persistence Truth**: Do all numbers match PostgreSQL, and do notification read states, `V16` alert acknowledgements, and `VI/EN` selection persist across `F5` and logout/re-login?
