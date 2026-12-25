# Tasks, Checklist & Record: `SLICE-06 / Spec 024`

> **Prerequisites**: `G0–G6` completed (`Analyze PASS`). **Requires explicit `G7 Authorization` (+ `ADR-003 §2.3` AI Feedback Assist) before executing product code.**

## Reviewer Checklist (All `[ ]` reviewer-owned)
- [x] CHK001 — `FR-001` (`C8`) đảm bảo Zero AI Grading và tuyệt đối không tự lưu vào `lecturer_feedback` khi Giảng viên chưa bấm gửi?
- [x] CHK002 — `FR-002` (`C5`/`BE-A02`, `E2`, `UI-DC-01`) trả nhận xét cho `Branching Study`, `lecturerName` cho `06.3` và dứt điểm log `403` phụ của direct-link?
- [x] CHK003 — `FR-003` & `FR-004` (`C1–C4`) giữ bất biến không lộ `consequence` ở pha Experience, chỉ yêu cầu `trim() !== ''` ở nút `is_pivotal`, và bảo toàn lịch sử khi giảm `max_attempts`?
- [x] CHK004 — `FR-005` khóa sửa `reasoning` sau `reflection` (`BE-A09`) và khôi phục focus bàn phím trên `04.2b` (`R05-FA-M01`)?

## Tasks (`T001`–`T010`)
- [x] T001 Create `backend/migrations/V14__pivotal_nodes_and_attempt_limits.sql` and sync `docs/database/DATA-MODEL.md`, `ADR-003 §2.3`, and `.agents/rules/feature-{branching-attempt,lecturer-feedback,reasoning}.md`
- [x] T002 Implement `ai-service/app/feedback_assist/{__init__.py, schemas.py, service.py, router.py}` (`Zero AI Grading` post-filter + `22s` timeout + `.env.example` / `docker-compose.yml` / `config.py` / `providers/factory.py`), enrich `challenge_support` context (`AI-A05`), mount in `ai-service/app/main.py`, and add unit tests in `ai-service/tests/test_feedback_assist/test_feedback_suggest.py`
- [x] T003 Implement `POST /api/v1/lecturer-feedback/suggest` (`30s` Gateway timeout) in `backend/src/common/ai-client/{ai-client.service.ts, ai-client.service.spec.ts}` and `backend/src/modules/lecturer-feedback/{dto/suggest-feedback.dto.ts, lecturer-feedback.controller.ts, lecturer-feedback.controller.spec.ts, lecturer-feedback.service.ts, lecturer-feedback.service.spec.ts}`
- [x] T004 Implement `is_pivotal` & `max_attempts` persistence (including deep-clone copy in `createCaseVersion`) + `courseName` on `PUBLISHED` cases (`UI-DC-01`) in `backend/src/modules/case/*`, `C3/C4/C5` + `BE-A02` feedback join in `branching-attempt.service.ts`, `BE-A09` post-reflection lock in `branching-attempt.service.ts` & `reasoning/{reasoning.controller.ts, reasoning.controller.spec.ts, reasoning.service.ts, reasoning.service.spec.ts}`, and `lecturerName` in `review-study.service.ts` (+ unit specs)
- [x] T005 Update `CaseReviewPage.tsx` (+ `caseService.ts`, `caseEdits.ts`, `caseEdits.spec.ts` for `isPivotal` toggle & `maxAttempts`), `useStudentCase.ts` (`UI-DC-01`), `BranchingCasePlayerPage.tsx` (`C1` confirm button & `C2` 2-column desktop layout), `BranchingReviewPage.tsx`, `ReflectionPage.tsx`, and `StudentAttemptsHistoryPage.tsx` (`C3`, `C4`, `C5`) (+ mapper/hook unit specs)
- [x] T006 Wire AI Feedback Suggest button (`C8`) and keyboard focus recovery (`R05-FA-M01`) on `StudentSubmissionFeedbackPage.tsx` & `LecturerFeedbackPage.tsx` (`E2`), display `lecturerName` on `ReviewFeedbackPage.tsx` (`06.3`), and register `PROPOSED` L10N keys (+ unit specs)
- [x] T007 Extend `backend/test/migration.integration.e2e-spec.ts` (`V14`) and `backend/test/learning-flow-http.integration.e2e-spec.ts` (`C3, C4, C5, C8, BE-A09`)
- [x] T008 Run full `QG1` (`backend`, `ai-service`, `frontend`, `l10n --strict`), rebuild Docker, and hand off to `spec-independent-reviewer` (`QG2`) & Chrome `browser` QA (`QG3`)
