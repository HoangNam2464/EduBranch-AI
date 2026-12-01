# Implementation Plan: RCV-03 — Enrollment access và QA thành viên

**Branch**: `docs/capstone-recovery-audit` (outputs) | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)
**Status**: [PO-ĐÃ-XÁC-NHẬN] G3 được duyệt trong batch outputs G1–G6 ngày 2026-11-30; G7 APPROVED bởi PO ngày 2026-11-30.

## Summary

[ĐỀ-XUẤT] Reuse d0ab9ff product predicate và unit test; update stale PG H3 expectation; add actual HTTP route matrix. Review member bundles, repair harness raw-vs-redacted parsing/assertions/exit và fixture isolation trước rerun. Tách bản gốc29/11 khỏi kết quả recovery; no whole branch merge.

## Technical Context

[DỮ-KIỆN; FND §1/3, current manifests] NestJS10/TypeScript/Node20 + raw pg/PostgreSQL16; Jest/Supertest; PowerShell7/Node scripts QA và existing Playwright. Không FE product changes hoặc dependency mới. Test trên local isolated API/DB, không xóa dữ liệu người dùng. Không performance SLA mới; QA016 đối chiếu số đo historical của workload 40–50 users có nguồn AC, không chạy lại campaign tải. Storage schema giữ V1–V8.

## Constitution Check

[ĐỀ-XUẤT] Pre/post design không đổi service boundary, API contract, stack, case direct-link exception, publication/invite policy; source rules FND/OPD-001 thắng câu feature doc thiếu exception. Không sửa constitution/Figma/.github/rules. No migration, no auth/admin behavior change. Every FR/SC có tasks/tests; không dùng DB unavailable PASS. No open product question ảnh hưởng predicate/harness; gate approval vẫn PO; QG4 EN chung chưa pass.

## Project Structure / file allowlist

| Tier | Files / exact boundary | Mục tiêu |
|---|---|---|
| BE | `backend/src/modules/course/course.service.ts`, `course.service.spec.ts` cùng thư mục | Student enrollment EXISTS từ d0ab9ff, giữ role/projection; FR-001 |
| PG | `backend/test/case-access.integration.e2e-spec.ts` **chỉ H3 course-detail expectations** | đổi unenrolled403, giữ direct-published H1 và không chạm null-terminal test; FR-001/002 |
| HTTP QA | `backend/test/course-enrollment-access-http.integration.e2e-spec.ts` (mới) | actual Nest route/PG matrix, DB readiness bắt buộc; FR-001/002/003 |
| Bug records | `.specify/bugs/student-course-id-access/{assessment,fix,test}.md` | preserve original candidate record, dated recovery addendum |
| QA021 | `scripts/qa-021/{run-qa021.ps1,cleanup-fixtures.ps1}`, `docs/qa/QA-021-ENROLLMENT-STUDENT-DESK-PROFILE-REPORT.md`, `docs/qa/evidence/QA-021/**` | candidate13files, new run subdir, exact-ID fixtures; meaningful status/shape/content/exit; FR-003/004/005 |
| QA022 | `scripts/qa-022/run-qa022.ps1`, `docs/qa/QA-022-ADMIN-PORTAL-ROLE-ISOLATION-REPORT.md`, `docs/qa/evidence/QA-022/**` | đúng3 candidate files + sửa runner trong file đó; parse raw response, redact copy, assertions/state restore |
| QA016 | `scripts/qa-016/{load-test.mjs,seed-load-users.sql,cleanup-load-users.sql,summarize-results.mjs}`, `docs/qa/QA-016-LOAD-TEST-REPORT.md`, `docs/qa/evidence/QA-016/{load-results.json,container-resource-summary.json}` | đúng 7 file13a99f9; historical JSON giữ nguyên; review/fixture-readiness evidence mới dưới `docs/qa/evidence/recovery-enrollment/`; không chạy tải trong scope này |
| Browser QA | `frontend/tests/e2e/enrollment-role-isolation.spec.ts` (mới) | test-only actual backend, explicit target khớp exact-run manifest và preflight trước UI mutation; không dùng demo/fallback target; UI screenshot và known gaps; FR-004/007 |
| Docs | `docs/features/FEATURE-COURSE-AND-MATERIALS.md`, `docs/team/{MEMBER-CONTRIBUTION-EVIDENCE.md,TEAM-CAPABILITY-MATRIX.md}`, `docs/04_JIRA/JIRA-KEY-MAP.md`, `docs/requirements/REQUIREMENT-TRACEABILITY.md`, `docs/README.md`, `specs/015-enrollment-access-qa/**`, `docs/qa/evidence/recovery-enrollment/**` | chỉ exception OPD-001, audit/trace/provenance và recovery evidence |

[ĐỀ-XUẤT] Không chạm case.service/publish/AI/tree/schema/migrations, auth/admin/profile product, UI copy/token. File PG có test tree lân cận: verifier kiểm từng hunk, không tự coi toàn file được sửa; dependency tree mới phát sinh thì dừng phần đó. Không rewrite spec007 hoặc hồ sơ member để chứng minh việc chưa làm.

## Phases / verification

1. Candidate manifest SHA/author và fresh develop; đọc bug assessment, preserve historical evidence. Record selected paths; branch material-backend V6 cũ không được kéo vào.
2. US1: đưa predicate hẹp, test SQL + PG + HTTP; giữ H1 PUBLISHED no enrollment, H2 case-list403 và INV-01. H3 enrollment expectation phải đổi, không chấp nhận suite đỏ vì oracle sai.
3. US2: repair harness trước chạy: raw token memory, sanitized evidence copy; required HTTP/payload/content checks; exit failure; target explicit test DB/API, exact run IDs/restore in finally. Positive + deliberate-failure test runner và cleanup check.
4. US3: review/select seven QA016 files; adapt fixture isolation; phạm vi lần này chỉ review/port và chuẩn bị harness QA016, chưa chạy lại campaign tải; historical result không phải current proof. Browser QA021/022 và evidence riêng; giữ expiry/UI/live-AI gap khi chưa có proof.
5. QG1 backend build/full unit/selected PG+HTTP và frontend test harness relevant; QG2 reviewer độc lập diff+rerun cùng SHA; QG3 UI khi báo UI PASS, đủ four widths/VIEN/states và review rounds theo workflow; QG4 l10n release checker không waive. PR/merge/Jira gates chỉ sau evidence/approval đúng mức.

## Complexity Tracking

[DỮ-KIỆN] Product fix nhỏ; harness review lớn hơn do historical false positive và fixture safety. Không new service/migration/ADR. Estimates Recovery0.5–1day sơ bộ, không cam kết Done toàn QA016/021/022 với missing proof. Commands và proof matrix trong quickstart.


## Approved direct-link addition — 2026-11-30

[PO-ĐÃ-XÁC-NHẬN] PO nguyên văn: “Tôi **chọn phương án 1 — Duyệt bổ sung đúng 7 đường dẫn và regression nêu trong hồ sơ.**”. Đúng hồ sơ DIRECT-LINK-BLOCKER.md và proposedpatch đã trình; bổ sung bảy đường dẫn sau:

- `frontend/src/pages/branching/components/useStudentCase.ts`
- `frontend/src/pages/branching/BranchingCasePlayerPage.tsx`
- `frontend/src/pages/branching/BranchingReviewPage.tsx`
- `frontend/src/pages/branching/ReflectionPage.tsx`
- `frontend/src/pages/review-study/ReviewStudyPage.tsx`
- `frontend/src/pages/branching/components/useStudentCase.spec.ts`
- `frontend/package.json`

[PO-ĐÃ-XÁC-NHẬN] Extend existing `frontend/tests/e2e/branching-terminal-consistency.spec.ts` regression: unenrolled direct PUBLISHED Branching player→terminal→JourneyReview/reflection/history, ReviewStudy opening; enrolled flow and DRAFT403 retained. Course-fetch403 only becomes unavailable metadata, existing placeholder, case errors/course401/404/500/network still propagate. No API/enrollment/auth/locale/Figma/admin change. No gate waiver; RCV01G6 remains pending. Implementation remains Stage8; reviewer-owned checklist markers untouched under existing proceed approval.
