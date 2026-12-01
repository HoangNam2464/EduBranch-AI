# Tasks: RCV-01 — Grounded AI Case Generation (`DEC-01 → A`)

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/generation.md](contracts/generation.md), [quickstart.md](quickstart.md).
**Baseline**: `origin/develop` `6b0076856071c57af0073cc058c8199e1c23af40` (`D:/CAPSTONE_2026/EduBranch-AI-rcv01-reanalyze`).
**Governance**: `[G7 & QG1–QG4 ĐÃ ĐƯỢC PO NGHIỆM THU — SẴN SÀNG COMMIT/PUSH/PR (QG5)]`. PO Nguyễn Hoàng Nam phê duyệt G6 & cấp quyền G7 (`2026-12-01`), trực tiếp phê duyệt `6/6` key `L10N-A` (`QG4 PASS`), và nghiệm thu kết luận Independent Technical & Visual Review (`QG1`/`QG2`/`QG3` = `PASS WITH CONDITIONS`, `Live T014` = `PASS WITH CONDITIONS`, đóng nghĩa vụ `03.2 / stepRetrieveNone`), cấp quyền commit, push và mở PR vào `develop`. Parent traceability: `FE-007/EBA-35` (FE) · `BE-015/EBA-41` (API/BE/AI) · `BE-012/EBA-25` (AI RAG) · `QA-007/EBA-46` (QA). Không có DB migration task.

---

## Phase 1: Setup & Baseline Lock (`2` tasks)

- [x] **T001** Tạo nhánh thực thi sạch `fix/grounded-generation-rebased` từ `origin/develop` `6b0076856071c57af0073cc058c8199e1c23af40`; ghi nhận lời phê duyệt G7 nguyên văn của PO, lựa chọn L10N (`L10N-A` vs `L10N-B`), bảng SHA256 của 11 shared files với RCV-02, và provenance của các commit ứng viên (`908df48`/`e9dc9a6` Nguyễn Đức Anh; `2e38554`/`db37599`/`d322d9a`/`bc371ac` Nam Hoàng; scope `FE-007` Hướng Nguyễn) vào `specs/014-grounded-generation/record.md` (`FR-007`).
- [x] **T002** Kiểm tra đối chứng trên `6b007685` trước khi sửa code: xác nhận validator Terminal A (`decision_tree.py`, `tree_validator.py`, `case-tree.validator.ts`), quyền khóa học RCV-03 (`course.service.ts`, `useStudentCase.ts`, `.github/workflows/backend-ci.yml`) và L10N baseline (`node scripts/l10n-approval-check.mjs --release` exit `0`, `2041/2041 APPROVED`) đang nguyên vẹn; ghi kết quả preflight vào `specs/014-grounded-generation/record.md` (`FR-005`, `FR-006`, `FR-007`).

---

## Phase 2: Foundational Test Fixtures (`1` task)

- [x] **T003** Thiết lập DB PostgreSQL 16 + `pgvector` tạm riêng (`rcv01_*`, không đụng `edubranch_ai`, không xóa volumes) và cập nhật nền fixture trong `backend/test/case-lifecycle-http.integration.e2e-spec.ts`: seed `readyMaterialId` (`COMPLETED`, `chunk_count = 1`) kèm 1 dòng `document_chunks` có chữ, bổ sung `source_chunks: [readyChunkId]` mặc định vào helper `aiReturns`, và **cập nhật dòng `615` của bài test RCV-02 (`Terminal A rejects malformed upstream graphs`) từ `materialIds: [randomUUID()]` sang `materialIds: [readyMaterialId]`** để không bị chặn sớm ở bước kiểm tra readiness (`FR-001`, `FR-005`, `SC-004`).

---

## Phase 3: User Story 1 — Required Ready Sources & Frontend Guard (`5` tasks, Priority: P1)

**Independent Acceptance**: Request HTTP hoặc thao tác UI thiếu nguồn / nguồn sai khóa học / chưa `COMPLETED` / `0` chunks / trộn lẫn nguồn sai bị chặn hoàn toàn trước khi gọi AI (`aiCalls = 0`, `0` dòng `cases` được tạo); UI AI Studio không thể bỏ qua bước chọn nguồn bằng chuột hay bàn phím.

- [x] **T004 [US1]** Selective-port `GenerateCaseDto` và unit spec từ `#102` (`2e38554`) vào `backend/src/modules/case/dto/generate-case.dto.ts`, `backend/src/modules/case/dto/generate-case.dto.spec.ts` và gắn vào `backend/src/modules/case/case.controller.ts`: `courseId` UUID bắt buộc, `materialIds` mảng UUID `>= 1`, `topicHint?` string (không thêm giới hạn độ dài ngoài nguồn theo `D6`), `numNodes?` int `2–10`, `idempotencyKey?` string; kiểm thử từ chối `undefined`/`null`/`[]`/non-UUID/ngoài biên/field lạ với HTTP `400` (`FR-001`, `FR-002`, `SC-001`).
- [x] **T005 [US1]** Selective-port kiểm tra SQL readiness (`db37599`) và chốt chặn provenance vào `backend/src/modules/case/case.service.ts`, cập nhật `backend/src/modules/case/case.service.spec.ts` và `backend/src/modules/case/case.service.audit.spec.ts`:
  - Kiểm tra mọi `materialId` (sau trim + dedup `Set`) tồn tại và thuộc `courseId` (`400`), có `processing_status = 'COMPLETED'` (`409`), `chunk_count > 0` và `COUNT(dc.id) > 0` với `btrim(dc.chunk_text) <> ''` (`422`) trước khi gọi `aiClient.generateCase`;
  - Kiểm tra `Array.isArray(aiResponse?.source_chunks) && aiResponse.source_chunks.length > 0` trước khi `INSERT INTO cases` (`502` nếu thiếu) và ghi `sourceChunksCount` vào `audit.record`;
  - Bảo toàn 100% `findGeneratedTreeViolation`, `findPublishedTreeViolation` (RCV-02) và `getCasesByCourse` (RCV-03); mọi mock tree trong unit test tuân thủ Terminal A (`FR-001`, `FR-002`, `FR-005`, `SC-001`).
- [x] **T006 [US1]** Cập nhật assertions trong `backend/test/case-lifecycle-http.integration.e2e-spec.ts`, `backend/test/auth-matrix.spec.ts` và `backend/test/security-regression.spec.ts`: đổi `"c1"`/`"m1"` sang UUID thực để giữ nguyên kiểm thử RBAC/ownership (`401`/`403` cho `STUDENT` & `ADMIN`, `404` cho `LECTURER` khác khóa học); thêm các ca HTTP+PG16 cho body sai (`400`), tài liệu thiếu/khác khóa học (`400`), `PROCESSING`/`FAILED` (`409`), `COMPLETED` không có chunks hoặc chỉ khoảng trắng (`422`), và mảng trộn lẫn, khẳng định `aiCalls() === 0` và `caseCount` không đổi (`FR-001`, `FR-002`, `SC-001`).
- [x] **T007 [US1]** Selective-port và mở rộng `frontend/src/pages/cases/aiStudioValidation.ts`, `frontend/src/pages/cases/AiStudioPage.tsx`, hunk `catch` 5 dòng trong `frontend/src/pages/cases/CasesPage.tsx`, `frontend/src/pages/cases/AiStudioPage.spec.ts`, và nối thêm `src/pages/cases/AiStudioPage.spec.ts` vào `"test"` trong `frontend/package.json` (bảo toàn `useStudentCase.spec.ts` của RCV-03): chỉ cho chọn tài liệu `COMPLETED && chunkCount > 0`, tự revalidate `selectedReadyIds` khi `materials` thay đổi, khóa nút `Tiếp tục`/`Sinh bản nháp`, hiển thị liên kết `COURSE_MATERIALS`, và ánh xạ mã lỗi `400/403/404/409/422/502/504` tại Toast `03.3` đúng đơn ngữ VI/EN (`FR-001`, `FR-006`, `SC-002`).
- [x] **T008 [US1]** Áp dụng phương án L10N đã được PO chọn tại G7: nếu `L10N-A`, cập nhật 6 key mới trong `frontend/src/locales/vi.json`, `frontend/src/locales/en.json` và `docs/l10n/shared-copy-review.md` (**tuyệt đối không ghi đè `g3.studio.after1` và `g3.generation.stepRetrieveNone`** đã được PO `APPROVED` ở PR #107, và không tự điền `APPROVED` nếu chưa có quyết định PO); nếu `L10N-B`, tái sử dụng các key đã duyệt với `0` thay đổi trên file locale (`FR-006`, `SC-002`, `SC-004`).

---

## Phase 4: User Story 2 — Fail-Closed AI Retrieval, Provider Guard & Sanitized Gateway (`3` tasks, Priority: P1)

**Independent Acceptance**: Lỗi retrieval hoặc `0` chunks hợp lệ dừng trước khi gọi LLM (`provider_calls = 0`); thiếu API key không sinh `generate_case_mock_mode`; mọi lỗi qua `router.py` và `AiClientService` đều được làm sạch (sanitized) và không tạo dòng DB nào.

- [x] **T009 [US2]** Selective-port đóng góp fail-closed của **Nguyễn Đức Anh** (`908df48`) kết hợp `d322d9a` vào `ai-service/app/core/config.py`, `ai-service/app/core/exceptions.py`, `ai-service/app/retrieval/retriever.py`, `ai-service/app/generation/case_generator.py` và `ai-service/app/generation/router.py`: thêm `rag_min_similarity = 0.0`, lọc `EXISTS (... tm.processing_status = 'COMPLETED')` trong `VectorRetriever`, ném `GroundingRetrievalUnavailableError` (`503`) khi lỗi retrieval, ném `InsufficientGroundingContextError` (`422`) khi `0` chunks hợp lệ, xóa bỏ hoàn toàn `generate_case_mock_mode` (`503 GenerationProviderUnavailableError`), cập nhật system prompt cấm kiến thức ngoài/Google Search/Web Grounding **và giữ nguyên 100% các dòng Terminal A (`241`, `271`, `389–394`) của RCV-02** (`FR-003`, `FR-004`, `SC-001`).
- [x] **T010 [US2]** Port và điều chỉnh bộ kiểm thử AI trong `ai-service/tests/test_case_generator.py`, `ai-service/tests/test_generation/test_generation_api.py` (**bắt buộc sửa `"next_node_index": None` → `1` ở dòng 202 của `908df48`** để tuân thủ Terminal A), `ai-service/tests/test_providers/test_gemini_provider.py` và `ai-service/tests/test_retrieval/test_retriever.py`: xác nhận `provider.generate_structured` không được gọi khi retrieval rỗng/lỗi/dưới ngưỡng hoặc thiếu key, không lộ DSN/key trong HTTP `422`/`503`, khử thẻ `<sources>` giả mạo, và `GenerativeModel` không truyền `tools`/`tool_config` (`FR-003`, `FR-004`, `SC-001`).
- [x] **T011 [US2]** Port `resolveTimeoutMs` và ánh xạ upstream `422` → `UnprocessableEntityException` sanitized vào `backend/src/common/ai-client/ai-client.service.ts` và `backend/src/common/ai-client/ai-client.service.spec.ts` (giữ `502` cho upstream `5xx`/network, `504` cho timeout, không echo raw body); bổ sung ca HTTP E2E upstream `422` sanitized trong `backend/test/case-lifecycle-http.integration.e2e-spec.ts` (`FR-003`, `FR-004`, `SC-001`).

---

## Phase 5: User Story 3 — End-to-End Persistence, `03.2 / stepRetrieveNone` & Live LLM Verification (`3` tasks, Priority: P1)

**Independent Acceptance**: Transaction `DRAFT` + Terminal A + `source_chunks` rollback sạch trên mọi lỗi; Playwright E2E đạt trên 4 độ rộng × VI/EN × 3 vòng kèm bằng chứng ảnh cho trạng thái thiếu nguồn, `03.2` và `03.3`; Live LLM với tài liệu thật và `gemini-3.5-flash` được kiểm chứng thực chất không mock.

- [x] **T012 [US3]** Kiểm chứng toàn diện transaction lưu `DRAFT`, rollback khi khóa học bị lưu trữ đồng thời (`FOR SHARE`), rollback khi cây vi phạm Terminal A và rollback khi `source_chunks` rỗng trong `backend/test/case-lifecycle-http.integration.e2e-spec.ts` và `ai-service/tests/test_case_generator.py` (`0` dòng mồ côi trong `cases`/`case_nodes`/`case_options`, không bao giờ tự publish) (`FR-005`, `SC-001`, `SC-004`).
- [x] **T013 [US3]** Tạo và chạy `frontend/tests/e2e/ai-studio-sources.spec.ts` trên Backend + PG16 + AI thật ở `4` độ rộng (`1024`, `1280`, `1440`, `1920`) × `VI/EN` × `3` vòng: kiểm tra đầy đủ trạng thái loading/empty/processing/failed/zero-chunks/403/ready của `07.6–07.7`, khóa nút bằng chuột & bàn phím (`0` request `/cases/generate`), chụp `03.2 GenerationDialog` (`stepRetrieve` với `count >= 1` và chứng minh `stepRetrieveNone` không thể kích hoạt từ UI khi `DEC-01 → A` bật), chụp Toast lỗi đơn ngữ `03.3` (`422` & `502`), và điều hướng `03.4 CaseReviewPage` ở trạng thái `DRAFT`; lưu toàn bộ ảnh `.png` ngoài Git tại `D:/CAPSTONE_2026/EduBranch-AI-recovery-audit/docs/recovery/rcv01-evidence/` (`FR-006`, `FR-007`, `SC-002`).
- [x] **T014 [US3]** Thực thi **Live LLM Verification Plan** không mock với PostgreSQL 16 + MinIO + FastAPI + Backend + live `gemini-embedding-001` (768d) & `gemini-3.5-flash`: (1) upload PDF/DOCX học thuật thật qua API → `COMPLETED` + `document_chunks`; (2) chạy 2 ca negative retrieval/readiness (`0` LLM calls, HTTP `422`); (3) sinh case thật qua UI/API → xác nhận `201 DRAFT`, Terminal A, `source_chunks` không rỗng, đối chiếu ngữ nghĩa nội dung sinh với tài liệu nguồn, và lưu báo cáo đã redact secrets tại `docs/qa/evidence/recovery-generation/<run>/` (nếu hết quota/timeout phải báo `BLOCKED`/`failed`, cấm dùng mock thay thế) (`FR-005`, `FR-007`, `SC-003`).

---

## Phase 6: Documentation Reconciliation & Quality Gates (`2` tasks)

- [x] **T015** Đồng bộ chính xác `14` tài liệu/rules trong allowlist của `plan.md`: `.agents/rules/feature-case-generation.md`, `docs/features/FEATURE-CASE-GENERATION.md` (giữ nguyên banner & `FR-GEN-04` Terminal A của RCV-02), `docs/design/UX-SCREEN-NOTES.md`, `docs/design/screens/P1-LECTURER-CORE.md`, `docs/mvp-scope/PO-SCOPE-DECISIONS.md`, `docs/qa/PO-OPEN-DECISIONS-2026-11-28.md`, `docs/qa/BE-015-REPORT.md`, **`docs/qa/RAG-GEMINI-ARCHITECTURE-AUDIT.md` (giữ nguyên nội dung `908df48`/`e9dc9a6` của Nguyễn Đức Anh dưới banner `HISTORICAL SNAPSHOT`)**, `docs/04_JIRA/JIRA-KEY-MAP.md`, `docs/PROJECT_OVERVIEW.md`, `docs/README.md`, `docs/team/MEMBER-CONTRIBUTION-EVIDENCE.md`, `docs/team/TEAM-CAPABILITY-MATRIX.md` (và `docs/l10n/shared-copy-review.md` nếu `L10N-A`); không đóng `DEC-02`/`DEC-03`, không sửa Figma (`FR-006`, `FR-007`).
- [x] **T016** Chạy trọn bộ lệnh `QG1` và `QG4` theo `quickstart.md` (bao gồm kiểm tra không hồi quy RCV-02 & RCV-03 và `l10n-approval-check.mjs --release` exit `0`), tính SHA256 immutable fingerprints, bàn giao cho independent reviewer thực hiện `QG2` & `QG3`, và ghi đầy đủ command/exit code/SHA256/conditions vào `specs/014-grounded-generation/record.md`; không tự commit/push/PR/merge trước khi qua đúng gate (`FR-001`–`FR-007`, `SC-001`–`SC-004`). *(Hoàn tất `2026-12-01`: `QG1`/`QG2`/`QG3` = `PASS WITH CONDITIONS`, `QG4` = `PASS`, PO Nguyễn Hoàng Nam đã nghiệm thu đầy đủ và cấp quyền commit/push/mở PR.)*

---

## Dependencies & Execution Strategy

- **Chuỗi phụ thuộc tuần tự (One-Writer Discipline)**:
  `T001 → T002 → T003 → T004 → T005 → T006 → T009 → T010 → T011 → T007 → T008 → T012 → T013 → T014 → T015 → T016`.
- Không chạy nhiều coding agents song song trên cùng gói (`02-agent-operating-policy.md §10`).
- **Tổng số task**: **`16` tasks** (`Setup: 2`, `Foundational: 1`, `US1: 5`, `US2: 3`, `US3: 3`, `Polish & Gates: 2`). Mọi `7/7` FR và `4/4` SC đều được ánh xạ đầy đủ tới task và bài kiểm thử.
