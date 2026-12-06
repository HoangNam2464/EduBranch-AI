# BLOCK 02 / SLICE-02 (Spec 020) — Change Record: RAG Source Chunks (`02.7`), AI-Generated `Review Study`, Persistent Idempotency & AI/Vector Standardization

## Discover (`Stage 0`)

- **[DỮ-KIỆN 2026-12-06] Workspace & Baseline Kế thừa**:
  - Worktree chuẩn bị đặc tả: `D:/CAPSTONE_2026/EduBranch-AI-full-audit` (kế thừa baseline `origin/develop` @ `33d9aea5bc5af51b060f31c9c699a462c0d67670` và chuỗi migration tiếp nối sau `V9` của `Spec 019` → `Spec 020` sở hữu **`V10__generation_idempotency_and_chunk_meta.sql`**).
  - Nhánh mục tiêu của `Spec 020` (tạo từ `develop` ngay sau khi `Spec 019` hợp nhất): `feature/rag-chunks-and-ai-review-study` (`FND §7.2` — không chứa mã task).

- **[DỮ-KIỆN] Parent Tasks & Nguồn Truy vết (`03-engineering-and-task-standards.md §1`)**:
  - **Chức năng #1 (`OPT-D C7`, `T5`, cập nhật `D-07 → A`)** — `BE-014..015` / `EBA-35..39` & `FE-008..009` / `EBA-46..47`: Hỗ trợ AI tự động sinh `REVIEW_STUDY` bám nguồn tài liệu môn học song song với tạo thủ công. Kiểm tra mã thực tế xác nhận `AiStudioPage.tsx` (dòng `28` & `261`) đã có `StudioMode = "BRANCHING" | "REVIEW" | "MANUAL"` và `OptionCard B` đang đặt `disabled`; `CasesPage.tsx` (dòng `100–116`) nhận `CaseGenerationState` rồi điều hướng tới `/lecturer/cases/:caseId/review` (`03.7`).
  - **Chức năng #2 (`OPT-D B4` / `BE-PROP-1`)** — `BE-006` / `EBA-17` & `FE-005` / `EBA-23` & `QA-004` / `EBA-28`: API đọc đoạn trích RAG và giao diện màn `02.7` (`483:11148` / `483:15255`). Kiểm tra mã thực tế xác nhận `RagSourceInspectorPage.tsx` (dòng `155–225`) đã dựng đầy đủ bố cục 2 cột khớp Figma nhưng dòng `183–197` đang hiển thị `StateCard` giữ chỗ do thiếu `GET /api/v1/materials/:id/chunks`.
  - **`T1` (`DEC-02`) & `T4` (`AI-A02` / `F-RCV01-M1`)**: `IdempotencyManager` trong `ai-service/app/generation/case_generator.py:57-131` chỉ lưu trong RAM (`_cache` dict) và `CaseService.generateCase` (`case.service.ts:204-286`) vẫn `INSERT` bản nháp mới khi replay; bậc thang timeout đang ngược (`FE apiClient 30s < BE 60s < AI 3 × 45s = 135s`).
  - **`T2` (`DEC-03` / `AI-A03`)**: `chunker.py` mặc định `use_tokens=False` (`800/100` ký tự) còn `docker-compose.yml` đặt `512/64` ký tự; thiếu `tiktoken` và cột `token_count`.
  - **`T3`, `T10`, `AI-A01`, `AI-A06`, `AI-A07`**: `OpenAIProvider` (`openai_provider.py`) trả `1536` chiều thay vì `768`, không truyền `dimensions=768`, và đẩy thẳng `json_mode=True` vào `chat.completions.create` gây `TypeError`; `GeminiProvider` (`gemini_provider.py:78`) dùng cố định `retrieval_document` cho cả câu truy vấn; `IngestionService`/`VectorStore`/`VectorRetriever` mở `asyncpg.connect()` lẻ tẻ và gọi parser đồng bộ trên event loop; còn sót `DebateAssistantException` (`exceptions.py:67`), thư mục rỗng `ai-service/app/evaluation/` và 6 gói Python không dùng trong `requirements.txt`.

---

## Approval — Ủy quyền G0–G6 & Phê duyệt Kiến trúc `ADR-003` Cho `Spec 020` (`2026-12-06`)

- **[PO / BATCH DIRECTIVE 2026-12-06]**:
  - Cấp quyền thực hiện **`G0` và gộp `G1–G6`** cho `BLOCK 02 — Spec 020` (`AI sinh Review Study` + `GET /api/v1/materials/:id/chunks` + màn `02.7` + PostgreSQL idempotency + `600/100` token chunking phù hợp model + Gemini chính / OpenAI dự phòng `768d` + cột `embedding_model` cấm trộn không gian vector + thang timeout mục tiêu `FE 90s / BE 65s / AI 45s`).
  - Phê duyệt cập nhật `ADR-003` **chỉ cho các mục đã được duyệt của `Spec 020`** (`§2.1`, `§2.2` và phần `AI Review Study` của `§2.3`); giữ nguyên trạng thái `PROPOSED` cho các phần chưa tới cổng duyệt (`Spec 021–025`).
  - **Ranh giới bắt buộc**: Dừng nghiêm ngặt sau `G6 Analyze`, trình kết quả để nhận **`G7 Authorization`** trước khi triển khai mã sản phẩm của `Spec 020`.

---

## Gate Log (`G0` → `G6`)

| Gate | Trạng thái | Bằng chứng & Ranh giới |
|---|---|---|
| **G0 (Discover)** | **APPROVED (`2026-12-06`)** | Đã kiểm tra toàn bộ mã nguồn thực tế (`ai-service/`, `backend/`, `frontend/`, `V4`, `.agents/rules/`) và ghi nhận tại mục Discover phía trên. |
| **G1 (Specify)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [spec.md](spec.md) (`4` User Stories, `FR-001`..`FR-012`, `SC-001`..`SC-006`) và [requirements.md](checklists/requirements.md) (`16/16 [x] PASS`). |
| **G2 (Clarify)** | **COMPLETED (`0` Open Questions)** | Toàn bộ quy tắc `C7`, `B4`, `T1–T5`, `T10` đã được chốt và mã hóa tường minh tại mục `Clarifications` của `spec.md`. |
| **G3 (Plan)** | **COMPLETED (Batched `G1–G6`)** | Đã cập nhật [ADR-003](../../docs/architecture/ADR-003-FULL-COMPLETION-EXTENSIONS.md) (riêng phần `Spec 020`) và xuất bản [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [rag-and-review-generation-contracts.md](contracts/rag-and-review-generation-contracts.md), [quickstart.md](quickstart.md). Constitution Check đạt `6/6 PASS`. |
| **G4 (Checklist)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [ai-rag-review-study.md](checklists/ai-rag-review-study.md) (`CHK001`..`CHK024`, giữ nguyên `24/24 [ ]` thuộc quyền đánh giá của Reviewer/PO). |
| **G5 (Tasks)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [tasks.md](tasks.md) (`T001`–`T029` theo đúng thứ tự phụ thuộc, giữ nguyên `29/29 [ ]` trước `G7`). |
| **G6 (Analyze)** | **PASS (`0` Critical, `0` High, `0` Medium, `0` Low, `0` Open Clarifications)** | Báo cáo đối chiếu chéo toàn diện dưới đây xác nhận độ phủ `100%` và khớp allowlist 1-1. |
| **G7 (Approval)** | **APPROVED (`2026-12-06`)** | PO cấp quyền `G7` tường minh trong chỉ thị `EDUBRANCH AI — BATCH AUTHORIZATION & CONTINUOUS EXECUTION §2` (`2026-12-06`): triển khai toàn bộ `T001`–`T029` theo đúng allowlist `54` đường dẫn ngay sau khi `Spec 019` đạt `QG7` trên `develop` (`fa78101`). |

---

## Stage 6 (`/speckit-analyze`) — Báo cáo Đối chiếu Chéo Toàn gói `Spec 020`

### 1. Kết quả 6 Lượt Quét Phát hiện (`Detection Passes` A–F)

| Lượt Kiểm tra | Mức độ | Kết quả Đối chiếu |
|---|---|---|
| **A. Duplication Detection** | **PASS (`0` findings)** | Không có yêu cầu hoặc nhiệm vụ trùng lặp giữa `FR-001`..`FR-012` và `T001`..`T029`. |
| **B. Ambiguity Detection** | **PASS (`0` findings)** | `0` nhãn `[NEEDS CLARIFICATION]` / `TODO` / `TBD`; mọi ngưỡng định lượng (`600/100` tokens, `768` chiều, `90s/65s/45s`, `40s/30s/22s`, `75s/60s/50s`, `90s` stale lock, `24h` TTL) đều cụ thể. |
| **C. Underspecification** | **PASS (`0` findings)** | Toàn bộ đường dẫn tệp mã nguồn & kiểm thử trong `plan.md` allowlist khớp chính xác 1-1 với các tệp được giao trong `tasks.md` (`T001`–`T029`; đã hiệu chỉnh đường dẫn test thực tế `ai-service/tests/test_case_generator.py` cùng 2 tệp test hiện hữu `test_generation_api.py` & `test_chunker.py` chịu tác động trực tiếp khi gỡ `IdempotencyManager` RAM và đặt mặc định `use_tokens=True`, không phát sinh thêm bất kỳ tệp mã sản phẩm nào). |
| **D. Constitution & Rule Alignment** | **PASS (`0` findings)** | Tuân thủ tuyệt đối `FND §1.2, §3, §4, §5, §6.1, §7.2`, `AGENTS.md Rules 1–13`, `02-agent-operating-policy.md` và `ADR-003` (giữ `PROPOSED` cho mọi mục ngoài `Spec 020`). |
| **E. Coverage Gaps** | **PASS (`0` findings)** | `12/12` Functional Requirements (`FR-001`..`FR-012`) và `6/6` Success Criteria (`SC-001`..`SC-006`) đều có nhiệm vụ triển khai và nhiệm vụ kiểm thử đơn vị + tích hợp PG16 + trình duyệt thật. |
| **F. Cross-Artifact Consistency** | **PASS (`0` findings)** | Đồng nhất 100% tên cột, tên biến môi trường, mã trạng thái HTTP (`200/201/400/403/404/409/422/504`) và đường dẫn tệp giữa `spec.md`, `research.md`, `data-model.md`, `contracts/*`, `plan.md`, `checklists/*`, `quickstart.md` và `tasks.md`. |

### 2. Bảng Độ phủ Yêu cầu → Nhiệm vụ (`Coverage Matrix`)

| Mã Yêu cầu & Tiêu chí | Có Task? | Task IDs Ánh xạ | Kiểm chứng Bắt buộc |
|---|:---:|---|---|
| `FR-001` & `SC-001` (`AI Review Study` song song Manual — `C7`, `T5`) | ✅ | `T008`, `T009`, `T011`, `T012`, `T025`, `T029` | Unit + PG16 HTTP E2E + Live Chrome `07.6 → 03.7`. |
| `FR-002` & `SC-001` (Rào chắn `<sources>`, Zero-Grading & Không giải hộ) | ✅ | `T008`, `T009`, `T010`, `T027` | Pydantic v2 negative tests từ chối điểm số & lời giải mẫu. |
| `FR-003` & `SC-001` (Mở khóa `OptionCard B` trên `AiStudioPage` & `CasesPage`) | ✅ | `T013`, `T028`, `T029` | Vitest `AiStudioPage.spec.ts` + thao tác Chrome thật. |
| `FR-004` & `SC-002` (`GET /api/v1/materials/:id/chunks` + `B4` course-owner `403`) | ✅ | `T014`, `T015`, `T025`, `T026`, `T029` | Unit + PG16 E2E (`400` UUID, `403` SV/Admin/GV khác, `404`). |
| `FR-005` & `SC-002` (Giao diện `02.7` `RagSourceInspectorPage` VI/EN) | ✅ | `T016`, `T017`, `T028`, `T029` | Component test + Chrome `1440px`/`1024px` VI/EN + reload. |
| `FR-006` & `SC-003` (`case_generation_requests` PostgreSQL Idempotency `T1`) | ✅ | `T001`, `T018`, `T019`, `T021`, `T025`, `T029` | Replay trả đúng `DRAFT` cũ qua restart; lệch tham số -> `409`. |
| `FR-007` & `SC-004` (Bậc thang timeout `90s > 65s > 45s` & `40s > 30s > 22s` `T4`) | ✅ | `T002`, `T019`, `T020`, `T021`, `T026`, `T028` | Monotonic deadline `<= 45s` ở AI; `504` trước `65s` ở Gateway. |
| `FR-008` & `SC-005` (`600/100` token chunking phù hợp model + `token_count` `T2`) | ✅ | `T001`, `T002`, `T003`, `T006`, `T007`, `T023`, `T027` | Unit test `test_token_chunker.py` + kiểm tra cột `token_count` trên DB. |
| `FR-009` (`OpenAIProvider` `768d`, `json_object`, model theo tác vụ `T3, T10`) | ✅ | `T004`, `T005`, `T022`, `T027`, `T029` | Unit test SDK payload + kiểm thử fallback có kiểm soát. |
| `FR-010` & `SC-005` (Cô lập không gian vector `embedding_model` `T3`) | ✅ | `T001`, `T007`, `T024`, `T025`, `T027` | PG16 test trộn 2 `embedding_model` xác nhận `0` kết quả chéo. |
| `FR-011` (`retrieval_query`, `asyncio.to_thread` parser, `asyncpg.Pool` `AI-A06`) | ✅ | `T004`, `T005`, `T007`, `T022`, `T027` | Unit + PG16/MinIO integration suite. |
| `FR-012` & `SC-006` (Xóa `DebateAssistantException`, `app/evaluation/`, gói thừa & L10N `--strict`) | ✅ | `T003`, `T004`, `T017`, `T027`, `T028` | Kiểm tra tĩnh + `l10n-approval-check.mjs --strict` `exit 0`. |

- **Chỉ số tổng hợp `G6`**: `12/12` FRs & `6/6` SCs có task (`Coverage = 100%`), `29` tasks (`0` unmapped tasks), `16/16` `checklists/requirements.md` `[x]`, `24/24` `checklists/ai-rag-review-study.md` `[ ]` sẵn sàng cho Reviewer, `0` Critical, `0` High, `0` Medium, `0` Low, `0` Open Clarifications.

---

## Stage 8 (`G8 Implement` — `T001`..`T028`) & `QG1` Local Verification (`2026-12-06`)

- **Nhánh & Worktree**: `feature/rag-chunks-and-ai-review-study` tại `D:/CAPSTONE_2026/EduBranch-AI-full-audit` (tách từ `develop` @ `fa78101`).
- **Đối chiếu Allowlist (`plan.md` dòng `79–153`)**: Khớp chính xác **1-1 (`67/67` đường dẫn mã nguồn, kiểm thử & tài liệu; `0` tệp ngoài allowlist, `0` sửa đổi trên `V1..V9`, `checklists/ai-rag-review-study.md` giữ nguyên `24/24 [ ]`, `T029` giữ `[ ]` cho bước Docker V10 + Live QA + `QG2/QG3`)**.
- **Candidate Content SHA-256 Fingerprint (`67` allowlisted paths)**: `24850a0fb35f35210c6ae7b1444a5378e5203fc8a677e72000a6bdd702a5606f`
- **Thư mục Bằng chứng `QG1`**: `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-020-2026-12-06/qg1/`

| Kiểm tra `QG1` | Lệnh thực thi | Exit Code | Kết quả Thực chứng & Tệp Log |
|---|---|:---:|---|
| **1. L10N Registry (`VI/EN`)** | `node scripts/l10n-approval-check.mjs --strict` | `0` | **PASS** — `2149 en keys, 2179 registered, 2116 approved, 0 errors` (`33` khóa mới đăng ký `PROPOSED`, `0` khóa tự duyệt `APPROVED`). Log: `01-l10n-strict.log`. |
| **2. Backend Lint** | `npm run lint` (`backend/`) | `0` | **PASS** — `0` lỗi ESLint trên `{src,test}/**/*.ts`. Log: `02-backend-lint.log`. |
| **3. Backend Build** | `npm run build` (`backend/`) | `0` | **PASS** — `nest build -p tsconfig.build.json` sạch, xác nhận tạo `backend/dist/main.js` (`Rule B1`). Log: `03-backend-build.log`. |
| **4. Backend Unit Suite** | `npm test -- --runInBand` (`backend/`) | `0` | **PASS** — `42/42` test suites, `523/523` tests passed (`0` failures). Log: `04-backend-unit.log`. |
| **5. Backend PG16 HTTP E2E** | `npm run test:e2e -- --runInBand` (`backend/`, PG16 `V1..V10`) | `0` | **PASS** — `18/18` integration suites thực thi trên PostgreSQL 16 + pgvector (`437` passed, `0` failed; `5` live-stack suites skip theo thiết kế). Gồm `migration.integration.e2e-spec.ts` (`V1..V10`, `18` bảng nghiệp vụ + `schema_migrations`) và `rag-chunks-and-ai-review.integration.e2e-spec.ts` (`B4`, `C7`, `T1` replay qua app restart). Log: `05-backend-e2e-pg16.log`. |
| **6. AI Service PG16 + MinIO** | `python -m pytest --cov=app -rs -v` (`ai-service/`) | `0` | **PASS** — `811 passed, 0 failed, 3 skipped` (chỉ `3` bài `QA_LIVE` cần khóa API thật skip; **`0` skip hạ tầng PG16/MinIO**; độ phủ `86%`). Đã xác minh tĩnh `0` tham chiếu `DebateAssistantException` và đã xóa thư mục rỗng `ai-service/app/evaluation/`. Log: `06-ai-pytest-pg16-minio.log`. |
| **7. Frontend Lint** | `npm run lint` (`frontend/`) | `0` | **PASS** — `oxlint` `0` errors (`0` cảnh báo mới trên các tệp sửa đổi). Log: `07-frontend-lint.log`. |
| **8. Frontend Unit & SSR** | `npm test` (`frontend/`) | `0` | **PASS** — `102` suites, `382/382` tests passed (`0` failed, `0` skipped), bao phủ `RagSourceInspectorPage.spec.tsx`, `AiStudioPage.spec.ts`, `caseService.spec.ts`, `materialService.spec.ts`, `challengeSupportService.spec.ts`, `material.spec.ts`. Log: `08-frontend-unit.log`. |
| **9. Frontend Typecheck & Build** | `npm run build` (`frontend/`) | `0` | **PASS** — `tsc -b && vite build` thành công (`dist/` bundle sạch). Log: `09-frontend-build.log`. |

---

## `QG2` Batch 1 Remediation (`F-QG2-01`..`F-QG2-08`) & `QG1-R2` Re-Verification (`2026-12-06`)

### 1. Tổng hợp Khắc phục `8` Phát hiện Trong Phạm vi (`F-QG2-01`..`F-QG2-08`)

- **`F-QG2-01` (`HIGH` — `403` vs `404` quyền sở hữu khóa học & E2E âm tính `REVIEW_STUDY`)**:
  - `backend/src/modules/case/case.service.ts` (`generateCase`): Truy vấn `SELECT id, lecturer_id, is_active FROM courses WHERE id = $1`; ném `NotFoundException` (`404`) chỉ khi khóa học không tồn tại và ném `ForbiddenException` (`403`) khi `course.lecturer_id !== lecturerId` trước khi kiểm tra `is_active`.
  - Cập nhật `backend/src/modules/case/case.service.spec.ts`, bổ sung bộ kiểm thử HTTP E2E âm tính đầy đủ cho `learningMode: "REVIEW_STUDY"` (`400`, `403` GV khác / SV / Admin, `404`, `409` `PENDING`/`PROCESSING`/`FAILED`, `422` `INSUFFICIENT_GROUNDING` & `EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED`, `504`) trong `backend/test/rag-chunks-and-ai-review.integration.e2e-spec.ts`, và đồng bộ kỳ vọng `403` + `404` tại `backend/test/case-lifecycle-http.integration.e2e-spec.ts:703–712`.
- **`F-QG2-02` (`HIGH` — Bảo toàn trường `code` trên phản hồi `422`/`409` của `AiClientService.generateCase`)**:
  - `backend/src/common/ai-client/ai-client.service.ts` & `ai-client.service.spec.ts`: Giữ nguyên mã lỗi chuẩn trong danh sách trắng (`EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED`, `INSUFFICIENT_GROUNDING`, `INSUFFICIENT_SOURCE_CONTEXT`, `GENERATION_VALIDATION_FAILED`) trên payload `UnprocessableEntityException` (`422`) mà không rò rỉ dữ liệu thô, đảm bảo `CasesPage.tsx` (`data?.code`) kích hoạt đúng khóa thông báo `g3.generation.failedEmbeddingMismatch`.
- **`F-QG2-03` (`HIGH` — Xóa bỏ cơ chế tự điền ngầm `source_chunks` trong `CaseGenerator.generate`)**:
  - `ai-service/app/generation/case_generator.py` & `ai-service/tests/test_generation/test_review_case_generation.py`: Gỡ bỏ hoàn toàn nhánh tự gán `payload["source_chunks"] = sorted(allowed_uuids)`; mọi phản hồi LLM thiếu hoặc trả `source_chunks: []` đều bị `ReviewCaseGenerationOutput.model_validate` từ chối và dẫn tới `GenerationValidationError` sau khi hết ngân sách retry (`03-engineering-and-task-standards.md §4`).
- **`F-QG2-04` (`HIGH` — Đồng bộ `AI_CASE_GEN_ATTEMPT_TIMEOUT_SECONDS = 38.0` trong tổng ngân sách `45.0s`)**:
  - Nâng mặc định mỗi lượt gọi LLM từ `22.0s` lên `38.0s` (vẫn khóa cứng theo `min(attempt_timeout_seconds, remaining_budget)` trong trần tổng `45.0s`) trên `ai-service/app/core/config.py`, `ai-service/app/generation/case_generator.py`, `.env.example`, `docker-compose.yml`, `contracts/rag-and-review-generation-contracts.md`, `research.md`, `tasks.md` và bổ sung unit test trong `ai-service/tests/test_case_generator.py`.
- **`F-QG2-05` (`HIGH` — Khóa cứng tổng ngân sách đơn điệu `<= 30s` trong `AiClientService.generateChallenge`)**:
  - `backend/src/common/ai-client/ai-client.service.ts` & `ai-client.service.spec.ts`: Tính một mốc `deadlineMs = Date.now() + challengeTimeoutMs` (`30_000 ms`) duy nhất xuyên suốt vòng lặp retry (`remainingMs = deadlineMs - Date.now()`) và ném `GatewayTimeoutException` (`504`) ngay khi `AbortError`, upstream `504` hoặc hết ngân sách trước ngưỡng `40s` của Frontend.
- **`F-QG2-06` (`MEDIUM` — Trạng thái `403` Forbidden & độ tương phản WCAG AA trên màn `02.7`)**:
  - `frontend/src/pages/materials/RagSourceInspectorPage.tsx` & `RagSourceInspectorPage.spec.tsx`: Hiển thị `states.forbidden.title` / `states.forbidden.description` khi `material` hoặc `chunks` trả về HTTP `403`; chuyển lớp màu huy hiệu token đoạn trích (`~N token`) từ `text-ink-muted` sang `text-ink-secondary` (`>= 4.5:1` theo `R01 §3.3 & §5.7`).
- **`F-QG2-07` (`MEDIUM` — Bao gồm `retrieve_chunks` & nhúng `GeminiProvider` trong ngân sách timeout)**:
  - `ai-service/app/generation/case_generator.py`, `ai-service/app/providers/gemini_provider.py`, `test_case_generator.py` & `test_openai_and_gemini_providers.py`: Khởi tạo `deadline` ngay đầu `CaseGenerator.generate`, bọc `retrieve_chunks(...)` trong `asyncio.wait_for(..., timeout=remaining_budget)` (chuyển `asyncio.TimeoutError` thành `GenerationTimeoutError` -> `504`), và bọc `generate_embedding` / `generate_query_embedding` / `generate_embeddings_batch` (`embed_documents`) của `GeminiProvider` bằng `asyncio.wait_for`.
- **`F-QG2-08` (`MEDIUM` — Cold-DB Jest timeout `30_000 ms`, kiểm thử backfill trước `V10` & chỉ mục HNSW)**:
  - `backend/test/migration.integration.e2e-spec.ts`: Bổ sung timeout `30_000 ms` tường minh cho toàn bộ bài kiểm thử migration trên CSDL lạnh; bổ sung kiểm chứng thực tế trên CSDL tạm chạy `V1..V9` -> chèn `document_chunks` cũ (`44` ký tự) -> chạy `V10` -> xác nhận `token_count = 11`, `embedding_model = 'gemini-embedding-001'` và chỉ mục `idx_document_chunks_embedding` (`USING hnsw`) nguyên vẹn.
- *(Ghi chú phạm vi: `F-QG2-09` trên `ai-service/tests/test_generation/test_live_flow2.py` nằm ngoài allowlist và được giữ nguyên không chỉnh sửa theo chỉ thị điều phối).*

### 2. Dấu vân tay SHA-256 Chuẩn Reviewer & Bảng Thực chứng `QG1-R2`

- **Đối chiếu Allowlist (`plan.md` dòng `79–154`)**: Khớp chính xác **1-1 (`68/68` đường dẫn allowlist; `0` tệp ngoài allowlist, `0` sửa đổi trên `V1..V9`, `checklists/ai-rag-review-study.md` giữ nguyên quyền Reviewer, đã dọn sạch CSDL tạm `edubranch_spec020_qg1` và bucket tạm `edubranch-spec020-qg1`)**.
- **Canonical Reviewer SHA-256 Fingerprint (`sorted` lines `<sha256_lower>  <posix_relpath>\n` trên `68` đường dẫn allowlist, dùng `DELETED  ai-service/app/evaluation/`)**:
  - `e1cfd25175cb9a2e5766f44485e6282eabb481a74524bd8999b63d2321f796c8`
  - *(Biến thể sắp xếp theo `<posix_relpath>` để đối chiếu phụ: `5d739b88275cc17debd7d12d94968d3a1c743ce45c732a9686acab1fc1721d42`)*
- **Thư mục Bằng chứng `QG1-R2`**: `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-020-2026-12-06/qg1-r2/`

| Kiểm tra `QG1-R2` | Lệnh thực thi | Exit Code | Kết quả Thực chứng & Tệp Log |
|---|---|:---:|---|
| **1. L10N Registry (`VI/EN`)** | `node scripts/l10n-approval-check.mjs --strict` | `0` | **PASS** — `2149 en keys, 2179 registered, 2116 approved, 0 errors` (`0` khóa tự duyệt `APPROVED`). Log: `01-l10n-strict.log`. |
| **2. Backend Lint** | `npm run lint` (`backend/`) | `0` | **PASS** — `0` lỗi ESLint trên toàn bộ `{src,test}/**/*.ts`. Log: `02-backend-lint.log`. |
| **3. Backend Build** | `npm run build` (`backend/`) | `0` | **PASS** — `nest build -p tsconfig.build.json` sạch, xác nhận tồn tại `backend/dist/main.js` (`Rule B1`). Log: `03-backend-build.log`. |
| **4. Backend Unit Suite** | `npm test -- --runInBand` (`backend/`) | `0` | **PASS** — `42/42` test suites, `525/525` tests passed (`0` failures). Log: `04-backend-unit.log`. |
| **5. Backend Cold-DB PG16 E2E** | `npm run test:e2e -- --runInBand` (`backend/`, fresh cold `edubranch_spec020_qg1`) | `0` | **PASS** — `18/18` active integration suites thực thi trên CSDL PostgreSQL 16 + pgvector tạo mới hoàn toàn (`438` passed, `0` failed; `5` live-stack suites skip theo thiết kế). Log: `05-backend-e2e-pg16.log`. |
| **6. AI Service PG16 + MinIO** | `python -m pytest --cov=app -rs -v` (`ai-service/`) | `0` | **PASS** — `816 passed, 0 failed, 3 skipped` (chỉ `3` bài `QA_LIVE` skip; `0` skip hạ tầng PG16/MinIO; độ phủ `87%`). Log: `06-ai-pytest-pg16-minio.log`. |
| **7. Frontend Lint** | `npm run lint` (`frontend/`) | `0` | **PASS** — `oxlint` `0` errors. Log: `07-frontend-lint.log`. |
| **8. Frontend Unit & SSR** | `npm test` (`frontend/`) | `0` | **PASS** — `102/102` suites, `382/382` tests passed (`0` failed, `0` skipped), bao gồm kiểm thử `403` VI/EN & tương phản `text-ink-secondary` trên `02.7`. Log: `08-frontend-unit.log`. |
| **9. Frontend Typecheck & Build** | `npm run build` (`frontend/`) | `0` | **PASS** — `tsc -b && vite build` thành công (`dist/` bundle sạch). Log: `09-frontend-build.log`. |

---

## Independent Re-Review (`QG2-R2`) & Agent Autonomous Browser QA (`QG3`) — Verified `2026-12-06`

- **Phiên `Independent Reviewer (QG2-R2)` (`conversationId: dd534a37-c537-4cc9-b6b0-9fde4b241f03`)**:
  - Đối chiếu độc lập xác nhận `68/68` đường dẫn allowlist khớp tuyệt đối 1-1 và mã băm SHA-256 trùng khớp byte-for-byte (`e1cfd25175cb9a2e5766f44485e6282eabb481a74524bd8999b63d2321f796c8`).
  - Xác minh đóng toàn bộ `8/8` findings vòng 1 (`F-QG2-01`..`F-QG2-08`), đánh dấu **`24/24` `[x]`** trong [ai-rag-review-study.md](checklists/ai-rag-review-study.md); chạy lại Cold-DB PG16 E2E (`PUBLIC_TABLES_BEFORE=0`, `6/6` migration tests trong `18.224s` + `53/53` HTTP E2E), AI `pytest` (`816 passed, 0 failed`), Frontend (`382/382`), và kiểm chứng trực tiếp với `gemini-3.5-flash` thật hoàn tất ngay lượt 1 cho cả `REVIEW_STUDY` (`18.125s`) lẫn `BRANCHING_STUDY` (`23.078s`). Báo cáo: `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-020-2026-12-06/qg2-r2/qg2-r2-independent-review-report.md`.
- **Phiên `Agent Autonomous Browser QA (QG3)` trên Google Chrome thật (`conversationId: 9d1be0af-552e-4f13-97a9-7277170bd070`)** *(không ghi nhận là `Human UAT` hay `PO trực tiếp nghiệm thu`)*:
  - Thao tác trực tiếp trên `http://127.0.0.1:55175` qua cả 3 vai trò (`Lecturer`, `Student`, `Admin` + đăng ký mới Giảng viên thứ 2 `gv.lehoanglong.qa020@vku.udn.vn`): tải PDF 8 trang (`74f55395-...`, `20` đoạn trích, max `596 <= 600` tokens) & DOCX (`0c991317-...`, `16` đoạn trích, `Số trang = —`); kiểm tra màn `02.7` (tìm kiếm `"Dual Sourcing"`, `NoResultsState`, phân trang Trang 1/2, `VI/EN`, `1024/1280/1440/1920px` `overflowPx = 0`, `403` `states.forbidden` VI/EN); sinh `AI Review Study` (`Option B`, `ac23023b-...`, `19.2s`) -> sửa -> `F5` -> duyệt 4 bước lên `PUBLISHED`; regression `Option C` (`92b8541b-...`) & `Option A` (`4dbef2c7-...`, `5` nút -> `PUBLISHED`); Sinh viên nộp bài `Review Study` (`3d63f8d0-...`) + 2 vòng Phản biện AI Socratic (`ee70a32d-...`, `0` chấm điểm) + đi cây `Branching Study` 3 pha (`6e21b274-...`) + `F5`; Admin `10.9` ghi nhận `Lượt sinh case AI = 2` (`0` lỗi JS, `0` lỗi `5xx` trên `226` requests, `18` ảnh chụp tại `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-020-2026-12-06/browser-qg3/screenshots/`).
- **Kiểm chứng Khử trùng Bền vững Sau Khởi động lại Container (`post-restart-idempotency-proof.log`)**:
  - Khởi động lại cả `qg3_backend` và `qg3_ai_service`, phát lại đúng khóa `studio-f810ff32-f285-434d-bf5b-90531fbb699d` trả về `ac23023b-b57c-4d47-87e9-8aed6077749d` sau `85.5 ms` (`cases_before = cases_after = 6`, `0` cuộc gọi LLM mới), và đổi `topicHint` trả đúng `409 IDEMPOTENCY_PARAMETER_MISMATCH`.
- **Hồ sơ `QG4` & Phê duyệt 33 Khóa Tiếng Anh (`APPROVED — PO 2026-12-06`)**:
  - Theo chỉ thị `EDUBRANCH AI — CONTINUOUS EXECUTION & DOCUMENTATION FREEZE §2` (`2026-12-06`), PO đã duyệt 33 khóa tiếng Anh của `Spec 020` (với 5 hiệu chỉnh câu chữ tại `g3.studio.noteReview`, `g3.studio.after2Review`, `g3.studio.after3Review`, `ragInspector.metrics.pagesCountHint`, `ragInspector.chunks.searchPlaceholder`), chấp thuận **`QG4 PASS WITH CONDITIONS`** (giữ `OPEN` các blocker bên ngoài `OpenAI Cloud` thiếu `sk-...`, `Figma MCP Q7`, và bộ `QA_LIVE` ngoài allowlist — không ghi HTTP mock thành `OpenAI Cloud Live PASS`), và cấp quyền `Commit → Push → PR → QG5 → QG6 Merge → QG7`.
  - Đã cập nhật `en.json` + `docs/l10n/shared-copy-review.md` (`APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020`), chạy `node scripts/l10n-approval-check.mjs --release` đạt **`2149 en keys, 2179 registered, 2149 approved, 0 errors` (`exit 0`)**, chạy `frontend` `npm test` (`382/382 pass`) & `npm run build` (`exit 0`), build lại `qg3_frontend` và kiểm chứng trực tiếp trên Chrome thật (`9d1be0af`, ảnh `19` & `20`): `5/5` khóa EN khớp từng ký tự trên DOM, `0` chuỗi `{{...}}` thô, `0px` tràn ngang trên `1024/1280/1440/1920px`, `0` lỗi JS console, `0` HTTP `4xx/5xx`.
  - **Final `QG4` Canonical Allowlist SHA-256 (`68` đường dẫn)**: **`5ad3ecd076c7bfdbcc3e1110d86293eebad35f1a32539eac2758d167f5192ada`** (`D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-020-2026-12-06/qg4-final-allowlist-sha256-manifest.txt`).
