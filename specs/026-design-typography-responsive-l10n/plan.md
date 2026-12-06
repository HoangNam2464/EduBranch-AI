# Implementation Plan & Allowlist: `BLOCK 05 / Spec 026` (`Typography, Responsive, Figma Sync & L10N Cleanup`)

**Branch**: `fix/design-typography-responsive-l10n` | **Migrations**: `None` *(hoặc cột JSONB nhẹ nếu lưu `source_chunk_ids` cho `UI-CR-01`)* | **Spec**: [spec.md](spec.md)

## Source Code File Allowlist (Proposed for `G7` Approval)
```text
.agents/rules/01-ui-design-standards.md                                  [MODIFY — sync Plus Jakarta Sans + Inter]
docs/05_FIGMA.md                                                         [MODIFY — sync typography & screen register]
docs/mvp-scope/MVP-FIGMA-REGISTER.md                                     [MODIFY — FIG-04 sync]
specs/001-fe026-courses-materials/l10n-copy-review.md                    [MODIFY — prune 30 legacy STALE keys]
docs/l10n/shared-copy-review.md                                          [MODIFY — register new Spec 026 keys]
frontend/package.json                                                    [MODIFY — @fontsource/plus-jakarta-sans, @fontsource/inter, tsx devDep]
frontend/package-lock.json                                               [MODIFY]
frontend/src/index.css                                                   [MODIFY — Plus Jakarta Sans + Inter font tokens]
frontend/src/App.tsx                                                     [MODIFY — global ErrorBoundary, /500 route, document.title sync]
frontend/src/routes/paths.ts                                             [MODIFY — /500 path constant]
frontend/src/components/feedback/ErrorBoundary.tsx                       [NEW — global runtime error boundary (01.7)]
frontend/src/components/ds/badges.tsx                                    [MODIFY — RUN-05 localized AI badges]
frontend/src/pages/LandingPage.tsx                                       [MODIFY — FE-A05 390px overflow fix & RUN-05 copy]
frontend/src/pages/dashboard/StudentDeskPage.tsx                         [MODIFY — UI-SD-01 badge i18n, UI-SD-02 EN 1024px KPI grid & REVIEW_STUDY direct link]
frontend/src/pages/review-study/ReviewStudyPage.tsx                      [MODIFY — FE-A01 error token fix]
frontend/src/pages/profile/ProfileEditPage.tsx                           [MODIFY — FE-A01 error token & 1024px layout]
frontend/src/pages/cases/CaseReviewPage.tsx                              [MODIFY — UI-CR-01 source citations display]
frontend/src/stores/caseStudyStore.ts                                    [DELETE — FE-A06 dead file (0 imports)]
frontend/src/pages/StatisticsPage.tsx                                    [DELETE — FE-A06 dead file (0 imports)]
frontend/src/pages/student/ReviewFeedbackPage.tsx                        [DELETE — FE-A06 dead file (0 imports)]
frontend/src/locales/vi.json                                             [MODIFY]
frontend/src/locales/en.json                                             [MODIFY]
```
