# Tasks & Checklists: `BLOCK 05 / Spec 026`

> **Prerequisites**: `G0–G6` completed (`Analyze PASS`). **`G7` + Continuous Integration (`PR → CI → Merge → QG7`) Authorized by PO (`2026-12-07`).**

## Reviewer Checklist (All `[x]` reviewer-owned — Verified in `QG2-R1` & `QG2-R2`)
- [x] CHK001 — `Plus Jakarta Sans` + `Inter` tải cục bộ không phụ thuộc CDN ngoài và hiển thị đúng trọn bộ dấu tiếng Việt?
- [x] CHK002 — Toàn bộ `UI-SD-01`, `UI-SD-02`, `FE-A01`, `FE-A05`, `FE-A06`, `RUN-01`, `RUN-05` đã có task sửa & kiểm chứng trên trình duyệt thật ở `390/1024/1280/1440/1920px` (`VI/EN`)?
- [x] CHK003 — `3` tệp xóa trong `FE-A06` đã được xác minh `0` tham chiếu import trên toàn bộ `frontend/src` và `frontend/tests`?

## Tasks (`T001`–`T007`)
- [x] T001 Install `@fontsource/plus-jakarta-sans`, `@fontsource/inter`, and `tsx` in `frontend/package.json`, update font tokens in `frontend/src/index.css`, and sync `.agents/rules/01-ui-design-standards.md`, `docs/05_FIGMA.md`, & `docs/mvp-scope/MVP-FIGMA-REGISTER.md`
- [x] T002 Fix `FE-A01` invalid Tailwind error tokens in `ReviewStudyPage.tsx` & `ProfileEditPage.tsx`, and fix `UI-SD-01` + `UI-SD-02` (`EN 1024px` KPI grid, attempt badge i18n & `REVIEW_STUDY` direct link) in `StudentDeskPage.tsx` and `UI-CR-01` in `CaseReviewPage.tsx`
- [x] T003 Fix `FE-A05` `390px` mobile horizontal overflow on `LandingPage.tsx`, implement global `ErrorBoundary.tsx` + `/500` route (`RUN-01`), and fix `RUN-05` single-language badges/pluralization/`document.title`
- [x] T004 Delete the 3 confirmed dead files (`caseStudyStore.ts`, `pages/StatisticsPage.tsx`, `pages/student/ReviewFeedbackPage.tsx` — `FE-A06`) and prune the `30` `STALE` keys from `specs/001-fe026-courses-materials/l10n-copy-review.md`
- [x] T005 Run Frontend `lint`, `npm test`, `npm run build`, and `node scripts/l10n-approval-check.mjs --strict` (`0` errors, `0` stale warnings)
- [x] T006 Rebuild 6-service Docker stack and execute `QG2` Independent Review + full-viewport Chrome `Browser QA` (`QG3` across `390/1024/1280/1440/1920px` `VI` & `EN`)
- [x] T007 Prepare `Spec 026` `qg4-dossier.md` & L10N approval verification (`2,329/2,329 APPROVED, 0 errors, 0 warnings`)
