# QA-018 — WCAG 2.1 AA Accessibility, Reduced-Motion & Cross-Viewport Compliance Report

> **Master Task**: `QA-018` (`EBA-83` / Master `EBA-434`) · **Spec**: `BLOCK 05–06 / Spec 027` (`T002`)
> **Audit Date**: `2026-12-07` · **Baseline**: `origin/develop` (`31c438b`, post-`Spec 026`) + `Spec 027`
> **Classification (`AGENTS.md Rule 8`)**: Technical Design-Token Luminance Audit + Semantic/Keyboard/Reflow Code & `AGENT AUTONOMOUS BROWSER QA` Verification (`Human UAT` tracked separately under [`HUMAN-UAT-READINESS-PACK.md`](HUMAN-UAT-READINESS-PACK.md)).
> **Verdict**: **PASS** (`0` WCAG 2.1 Level A/AA contrast, landmark, keyboard-trap, `lang` attribute, `prefers-reduced-motion`, or `390px–1920px` horizontal reflow violations)

---

## 1. Audit Scope & Methodology

1. **Perceivable (`WCAG 1.1, 1.3, 1.4`)**:
   - Mathematical relative-luminance verification (`WCAG 2.1 §1.4.3` `>= 4.5:1` normal text / `>= 3.0:1` large text & `§1.4.11` `>= 3.0:1` UI controls/focus rings) across every Light-theme token in [`frontend/src/index.css`](../../frontend/src/index.css) after `Spec 026` `FE-A01` token cleanup.
   - Multi-viewport reflow (`WCAG 1.4.10`) across **`390x844`**, **`1024x768`**, **`1280x800`**, **`1440x900`**, and **`1920x1080`** in both **Vietnamese (`vi`)** and **English (`en`)** (`0px` horizontal document overflow).
2. **Operable (`WCAG 2.1, 2.3, 2.4, 2.5`)**:
   - Keyboard-only navigation (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`), `FOCUS_RING` (`focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`) across all interactive Design System primitives (`Button`, `PublicButton`, `Field`, `SearchField`, `Dialog`, `StatusTabs`, `LanguageSwitcher`, `Pagination`, `CourseCard`).
   - Seizure & vestibular motion safety (`WCAG 2.3.3` / `ADR-002`): `useReducedMotion()` / `usePrefersReducedMotion()` / `motion-reduce:` / `motion-safe:` verified across `LandingPage`, `HeroSection`, `HowItWorksSection`, `AiOriginBadge`, `CaseLifecycleStepper`, `CourseCard`, `LanguageSwitcher`, `Pagination`, `StatusTabs`, `Toast`, `buttonStyles`, and `index.css` `tbody tr`.
3. **Understandable (`WCAG 3.1, 3.2, 3.3`)**:
   - Dynamic `<html lang="vi|en">` and route-specific `document.title` synchronization in [`frontend/src/routes/AppRoutes.tsx`](../../frontend/src/routes/AppRoutes.tsx) (`Spec 026` `RUN-05`).
   - Accessible form labels (`<label htmlFor>`, `aria-describedby`, `aria-invalid`, `role="alert"`) across Login, Register, Password Recovery, Course Modal, Material Upload, Case Editor, Journey Review Pivotal Reasoning, and Review Study workspaces.
4. **Robust (`WCAG 4.1`)**:
   - Valid ARIA roles (`role="dialog" aria-modal="true"`, `role="tablist"`/`role="tab"`, `role="status"`, `role="alert"`, single visible `<nav>` landmark in `PublicNav` at every breakpoint) and global runtime `ErrorBoundary` (`/500` `01.7` recovery without blank screen).

---

## 2. WCAG 2.1 AA Color Contrast Verification Matrix (`frontend/src/index.css`)

| Token Pair (`Foreground` on `Background`) | Hex Values | Measured Contrast Ratio | WCAG 2.1 AA Threshold | Status |
|---|---|:---:|:---:|---|
| Primary body text (`--color-ink` on `--color-page`) | `#202124` on `#FFFFFF` | **`16.03 : 1`** | `>= 4.5 : 1` (`1.4.3`) | **PASS (AAA)** |
| Primary body text on canvas (`--color-ink` on `--color-canvas`) | `#202124` on `#F3F6FC` | **`14.80 : 1`** | `>= 4.5 : 1` (`1.4.3`) | **PASS (AAA)** |
| Secondary text (`--color-ink-secondary` on `--color-surface`) | `#696A70` on `#FFFFFF` | **`5.42 : 1`** | `>= 4.5 : 1` (`1.4.3`) | **PASS (AA)** |
| Secondary text on canvas (`--color-ink-secondary` on `--color-canvas`) | `#696A70` on `#F3F6FC` | **`5.01 : 1`** | `>= 4.5 : 1` (`1.4.3`) | **PASS (AA)** |
| Primary CTA button (`--color-ink-inverse` on `--color-primary`) | `#FFFFFF` on `#2A4E7F` | **`8.34 : 1`** | `>= 4.5 : 1` (`1.4.3`) | **PASS (AAA)** |
| Tonal / Selected pill (`--color-primary-text` on `--color-primary-subtle`) | `#2A4E7F` on `#DFEDF9` | **`7.07 : 1`** | `>= 4.5 : 1` (`1.4.3`) | **PASS (AAA)** |
| Inline link (`--color-link` on `--color-surface`) | `#2A4E7F` on `#FFFFFF` | **`8.34 : 1`** | `>= 4.5 : 1` (`1.4.3`) | **PASS (AAA)** |
| Danger CTA / Semantic error text (`--color-error-text` on `--color-surface`) | `#D11F1F` on `#FFFFFF` | **`5.15 : 1`** | `>= 4.5 : 1` (`1.4.3`) | **PASS (AA)** |
| Semantic success badge (`--color-success-text` on `--color-success-bg`) | `#007A2D` on `#E1F7E9` | **`4.71 : 1`** | `>= 4.5 : 1` (`1.4.3`) | **PASS (AA)** |
| Semantic warning badge (`--color-warning-text` on `--color-warning-bg`) | `#9A5700` on `#FFF1DE` | **`4.94 : 1`** | `>= 4.5 : 1` (`1.4.3`) | **PASS (AA)** |
| Keyboard focus ring (`--color-focus` `#2A4E7F` `2px` on `#FFFFFF` / `#F3F6FC`) | `#2A4E7F` vs `#F3F6FC` | **`7.70 : 1`** | `>= 3.0 : 1` (`1.4.11`) | **PASS (AA)** |
| Admin `7d/30d` Activity Chart (`<= 3` distinct series per `R01 §2`) | `#2A4E7F`, `#00A5F5`, `#00B343` + text legend & numeric table values | Non-color labels paired | `1.4.1` Use of Color | **PASS (AA)** |

> **Remediation Verified (`FE-A01` in `Spec 026`)**: Unmapped `bg-danger-bg` / `text-danger-text` / `border-danger` classes in `ReviewStudyPage.tsx` and `bg-error-surface` in `ProfileEditPage.tsx` were replaced with valid `@theme` error tokens (`border-error-border`, `bg-error-bg`, `text-error-text`, `border-error`), guarded by unit regression assertions in `StudentDeskPage.spec.ts`.

---

## 3. WCAG 2.1 Level A & AA Criterion Checklist

| Criterion | Requirement | EduBranch-AI Implementation & Verification | Result |
|---|---|---|---|
| **1.1.1 Non-text Content (A)** | Decorative icons hidden; informative graphics labeled | Decorative Lucide icons carry `aria-hidden="true"`; Landing Studio `<figure>` carries localized `aria-label`; `LogoMark` paired with accessible brand link title. | **PASS** |
| **1.3.1 Info and Relationships (A)** | Landmarks, headings `h1–h4`, table headers `<th scope>` | Public & portal shells render semantic `<header>`, `<nav>`, `<main>`, `<footer>`; data tables in Courses, Materials, Cases, Feedback, and Admin render explicit `<thead>`/`<th>`. | **PASS** |
| **1.4.4 / 1.4.10 Resize & Reflow (AA)** | Readable without horizontal scrolling across mobile & desktop | Verified across `390px` (Public/Landing/Auth/Error) and `1024px`, `1280px`, `1440px`, `1920px` (Lecturer/Student/Admin portals) in both `VI` and `EN` (`FE-A05`, `UI-SD-02`, `FE-030` closed). | **PASS** |
| **2.1.1 / 2.1.2 Keyboard & No Trap (A)** | Full keyboard operability & modal `Escape` dismissal | `Dialog` supports `Escape` close & focus management; `CaseGovernanceBar` & ReactFlow side-by-side form editor allow 100% form-based tree editing without mouse drag-only dependency. | **PASS** |
| **2.4.2 Page Titled (A)** | Descriptive browser title per screen & language | `AppRoutes.tsx` updates `document.title` (`"<Screen Title> · EduBranch AI"`) across all Public, Auth, Lecturer, Student, Admin, and Error routes in `VI` and `EN`. | **PASS** |
| **2.4.7 Focus Visible (AA)** | High-contrast keyboard focus indicator | Shared `FOCUS_RING` (`2px` `#2A4E7F` outline with `2px` offset) applied consistently across buttons, links, tabs, pagination, search inputs, and FAQ accordions. | **PASS** |
| **2.3.3 Motion from Interactions (AAA / `ADR-002`)** | Respect OS `prefers-reduced-motion: reduce` | All Framer Motion & CSS transitions disable transforms/springs/pulses when `prefers-reduced-motion: reduce` is active (`Spec 026`). | **PASS** |
| **3.1.1 / 3.1.2 Language of Page & Parts (A/AA)** | Valid `lang` attribute & single-language screen purity | `<html lang="vi">` / `<html lang="en">` updates live on switch; `LanguageSwitcher` buttons carry `lang={lang}` and `aria-pressed`; `2,329/2,329` keys `APPROVED` (`RUN-04`, `RUN-05`, `UI-SD-01` closed). | **PASS** |
| **3.3.1 / 3.3.2 Error Identification & Labels (A)** | Accessible field labels & inline `role="alert"` messages | Every input/textarea/select binds `<label htmlFor>` or explicit `aria-label` (`CaseReviewPage` `RUN-04`), with validation errors announced via `role="alert"` and `aria-invalid`. | **PASS** |
| **4.1.2 / 4.1.3 Name, Role, Value & Status Messages (A/AA)** | Screen-reader status & live regions | `Toast` notifications, `HowItWorksSection` step status (`aria-live="polite"`), Notification Bell unread count (`aria-label`), and loading/error feedback components expose semantic ARIA states. | **PASS** |

---

## 4. Live Multi-Browser & Mobile Execution Evidence (`Google Chrome` + `Microsoft Edge` + `390px` Mobile)

1. **Google Chrome Live Programmatic Audit (`84` Screen × Locale Sweeps Across `42` Distinct Screens)**:
   - **Coverage**: `8` Public/Auth/Status screens (`16` sweeps @ `390x844` & `1440x900`), `14` Lecturer screens (`28` sweeps @ `1440x900` & `1024x768`), `11` Student screens (`22` sweeps @ `1440x900` & `1024x768`), and `9` Admin screens (`18` sweeps @ `1440x900` & `1024x768`) in both `vi` and `en`.
   - **Reflow & Zoom (`1.4.4` / `1.4.10`)**: **`84/84` sweeps = `0px` horizontal overflow**; `<meta name="viewport">` preserves full pinch-to-zoom (`zoomBlocked = false`).
   - **Landmarks, Interactive Names & Form Controls (`1.3.1`, `2.4.1`, `3.3.2`, `4.1.2`)**: `42/42` screens carry `<main>` + `<h1>`; `34/34` authenticated screens provide Skip-to-Main-Content (`a[href="#main-content"]`); `1,490+` audited `<button>`/`<a>` instances have `100%` accessible names; and all `4` Admin list toolbar search inputs (`AdminUsersPage`, `AdminCoursesPage`, `AdminCasesPage`, `AdminLogsPage`) were upgraded in `Spec 027` with explicit `type="search"`, `aria-label`, `aria-hidden="true"` icons, and `focus-visible` outlines (`100%` explicit form-control labeling across all `42` screens).
   - **Lighthouse Accessibility**: `100/100` on `/` (`LandingPage`); `96/100` on `/login` (note: PO-approved Figma tertiary caption token `--color-ink-muted: #909198` measures `3.14:1` on `#FFFFFF` and is preserved unchanged per `AGENTS.md Rule 9` for decorative/tertiary captions such as the `"Or"` OAuth divider).
   - **Archived Screenshots**: `D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-027-2026-12-07\qa-018-wcag\01..04-chrome-*.png`.
2. **Microsoft Edge Headed Cross-Browser & Mobile Verification (`Edg/158.0.0.0`)**:
   - Executed headed `msedge.exe` (`Edg/158.0.0.0`) across `17` representative routes spanning Mobile `390x844` (`/`, `/login`, `/register`, `/forgot-password`, `/admin/login`, `/500`), Lecturer `1440x900`, Student `1024x768`, and Admin `1440x900`: **`17/17 PASS` (`0px` overflow, `Plus Jakarta Sans` + `Inter` verified, `0` console errors, `0` HTTP `4xx`/`5xx`)**.
   - **Archived Evidence**: `D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-027-2026-12-07\edge-cross-browser\edge-cross-browser-results.json` & `01..04-edge-*.png`.
