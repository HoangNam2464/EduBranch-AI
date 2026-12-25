# RCV-02/03 integration blocker — 2026-11-30

[DỮ-KIỆN] High; chưa được phép sửa ngoài allowlist. Isolated combined diff trên develop `1c7f735`, không có RCV01 candidate/source-guard mới. Combined selected backend suites: 9 suites, 176 passed, zero failed/skipped. Browser run `r02i-mx3c50kk`: guard passed; first VI1024 flow timed out waiting for Start; 7 remaining flows not run after max-failures. Không claim integrated browser pass.

[DỮ-KIỆN] [Actual API probe](integration-direct-link-probe.json): Student enrollment count0, published case GET200/statusPUBLISHED, course GET403. Browser error-context shows “Tình huống chưa được mở”, error403, no Start. Shared `loadStudentCase` awaits protected course metadata and propagates its403 as a case error; ReviewStudyWorkspace repeats this dependency. Case access itself remains authorized under direct PUBLISHED link requirement. Password changed only in disposable fixture for probe and restored in finally; credentials/token not persisted.

[ĐỀ-XUẤT — CHƯA ÁP DỤNG] [Reviewable patch](direct-link-proposed.patch) touches five production files only:

- `frontend/src/pages/branching/components/useStudentCase.ts`: course metadata optional only when its own fetch returns403; case fetch errors and all other course errors still propagate.
- `frontend/src/pages/branching/BranchingCasePlayerPage.tsx`: preserve existing course field with established “—” placeholder; omit unavailable course-code badge.
- `frontend/src/pages/branching/BranchingReviewPage.tsx`: optional course-code projection.
- `frontend/src/pages/branching/ReflectionPage.tsx`: existing course fields tolerate unavailable metadata.
- `frontend/src/pages/review-study/ReviewStudyPage.tsx`: reuse shared loader; same optional metadata presentation.

[ĐỀ-XUẤT] Add `frontend/src/pages/branching/components/useStudentCase.spec.ts` and include it in existing `frontend/package.json` test command (no dependency change). Verify course403-only fallback; course401/404/500/network errors and case403/404/500 still fail; no metadata fabrication. Extend existing approved `frontend/tests/e2e/branching-terminal-consistency.spec.ts` browser regression to cover unenrolled direct PUBLISHED Branching player→terminal→review/reflection/history and ReviewStudy opening, while enrolled flow and DRAFT403 remain intact. Test fixture/runtime files are temporary and isolated. No API, enrollment, role, authorization policy, locale, Figma or admin KPI change.

[DỮ-KIỆN] Self-contained [student403 browser error-context](integration-student403-error-context.md) captures actual UI state; no screenshot of the failed Student screen was configured. `integration-lecturer-invalid-graph.png` and numbered integration screenshots show earlier Lecturer steps, not Student403 evidence. Independent reviewer verified all26source hashes, raw448/169/176Jest counts, three9pass Playwright rounds and the metadata403 source chain; no production patch was applied. Proposed patch passes `git apply --check` against current integration worktree, but has not been built/tested because its implementation needs PO scope approval.

[CHƯA-QUYẾT] Requires explicit addition of the seven listed paths to RCV03 G7 allowlist before implementation. Current user instruction prohibits scope expansion. Workflow §4 Stage8: “If the work needs anything outside the approved scope, stop and return to Clarify.” Existing G7 does not include these frontend production files. Only dependent direct-link acceptance/T016/T018 blocked; independent approved validation completed.


## R17 approved integration correction verified — 2026-11-30

[DỮ-KIỆN] PO seven-path RCV03 addition implemented and independently reviewed; source ownership stays RCV03. Combined02+03 frontend352pass/build0; RCV03 independent348pass/lint0/build0/new13tests pass. Combinedbrowser rounds1/2/3 unenrolled and4explicitlyenrolled each9pass0skip at4widths×VIEN: directlink/player/terminal/review/reflectionform/history/ReviewStudy opening + DRAFT403 + preservedcourse403/200/statistics. Readonly enrollment count0 after24attempts,1 after32 (explicitfixtureenrollmentround4). No backend/AI sourcechanged from prior176pass composition. R17High FIXED/scoped-verified in uncommitteddiff, notmerged. Evidence: `D:/CAPSTONE_2026/EduBranch-AI-enrollment-recovery/docs/qa/evidence/recovery-enrollment/direct-link-verification/verification-summary.json`.

[DỮ-KIỆN] T016 composition02+03/directlink portion complete; RCV01 remains deferred untilG6/G7, not automatically authorized. T015fullvisualsignoff andT018QGs stillopen: mandatorydev/releaseENfailed, fullFigma/R01signoffnotverified. No commit/push/PR/merge/JiraDone. HistoricalfailedR17proof remains unchanged; latestcheckpoint supersedes openR17status only.
