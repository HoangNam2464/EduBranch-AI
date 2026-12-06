# `QG4` Dossier — `BLOCK 05 / Spec 026` (`026-design-typography-responsive-l10n`)

- **Branch**: `fix/design-typography-responsive-l10n` (based on `origin/develop` @ `f63b87e447360fe659593dcc0de5809f62009ede`)
- **PO Authorization**: Consolidated Authorization & Continuous Delivery Directive (`2026-12-07` §3 — `G7` + selective `PR #111` DS micro-interactions with `Baohy-14 <nguyenducbaohy22@gmail.com>` `Co-authored-by` + continuous `PR → CI → Merge → QG7`).
- **Candidate Canonical SHA-256 (`QG2-R2`, `47/47` allowlist paths)**:
  - Path-sorted (`47` paths): `2f86a31865055f7c2a0f006a82f35f33bda95d6d6ec626aacdf88b0c1a86a09c`
  - Line-sorted (`47` paths): `6bf0aa81a8b282c30cc5d4b08b715ecf3427c9d50dd0b34e5a627ffeae341017`

## 1. Quality Gate Summary (`QG1`–`QG4`)
1. **`QG1-R2` (Automated Build, Lint, Unit & L10N Release)**:
   - `node scripts/l10n-approval-check.mjs --release`: **`2329 en keys, 2329 registered, 2329 approved, 0 errors, 0 warnings (mode: release)`** (`0` unapproved `PROPOSED` keys, `30` legacy `STALE` keys pruned, `3` retired `Simulation` keys removed).
   - `npm --prefix frontend run lint`: `0 errors` (`264` files).
   - `npm --prefix frontend test`: `107/107` suites, `416/416` tests `PASS`.
   - `npm --prefix frontend run build`: `PASS` (`8/8` Vietnamese `.woff2` subsets bundled locally for `Inter` + `Plus Jakarta Sans`; `@fontsource/be-vietnam-pro` uninstalled; `0` Google Fonts CDN links).
2. **`QG2-R2` (Independent Review — `dd534a37`)**:
   - `3/3` Reviewer Checklist items (`CHK001`–`CHK003`) `[x]` **`PASS`**, `0` findings of any severity (`D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-026-2026-12-07\qg2\qg2-r2-review.md`).
3. **`QG3-R2` (Agent Autonomous Browser QA — `9d1be0af`, NOT Human UAT)**:
   - **`7/7` Live Chrome Checks `PASS`** across `390x844, 1024x768, 1280x800, 1440x900, 1920x1080` in both `VI` & `EN` (`50/50` Public/Auth + `16/16` `CaseReviewPage` + all Student/Lecturer routes = `0px` horizontal overflow; `prefers-reduced-motion: reduce` & `Tab`/`Enter`/`Space` keyboard focus rings verified; `0` console errors; `0` unexpected HTTP `4xx`/`5xx`).
4. **`QG4` Conditions Kept Honest**:
   - Live Figma Cloud write/comparison remains `BLOCKED` on workspace quota (`EXT-FIGMA-QUOTA`).
   - `Agent Autonomous Browser QA` is strictly recorded separately from `Team QA` and `Human UAT` (`EBA-82`).
