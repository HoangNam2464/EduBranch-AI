# Implementation Plan: Đoạn trích Nguồn RAG (`02.7`), AI Sinh `Review Study`, Khử trùng Bền vững & Chuẩn hóa Tầng AI/Vector (SLICE-02 / Spec 020)

**Branch**: `feature/rag-chunks-and-ai-review-study` | **Date**: `2026-12-06` | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/020-rag-chunks-and-ai-review-study/spec.md`

## Summary

Gói `BLOCK 02 / SLICE-02` (`Spec 020`) hoàn thiện toàn diện tầng AI & RAG của Phương án D:
1. Mở rộng AI tự động sinh bản nháp `REVIEW_STUDY` bám nguồn tài liệu môn học (`#1`, `C7`, `T5`, `DEC-01 → A`) ngay trên wizard AI Studio 3 bước (`OptionCard B`), song song giữ nguyên luồng tạo thủ công (`OptionCard C`).
2. Triển khai API `GET /api/v1/materials/:id/chunks` bảo vệ nghiêm ngặt theo chủ sở hữu khóa học (`#2`, `B4` / `BE-PROP-1`) và hiển thị danh sách đoạn trích thật trên màn `02.7` (`RagSourceInspectorPage`).
3. Bổ sung migration tuần tự `V10` tạo bảng `case_generation_requests` khử trùng sinh tình huống bền vững trong PostgreSQL (`T1` / `DEC-02`) và thêm `token_count`, `embedding_model` vào `document_chunks`.
4. Chuẩn hóa chia đoạn `600` tokens / `100` overlap bằng bộ đếm token phù hợp model (`T2` / `AI-A03`), sửa `OpenAIProvider` (`768d` + `json_object`) và cô lập không gian vector theo `embedding_model` (`T3`, `T10`, `AI-A01`), đồng bộ bậc thang timeout đầu-cuối `FE 90s > BE 65s > AI 45s` (`T4` / `AI-A02` / `F-RCV01-M1`), tách `retrieval_query` / `asyncpg.Pool` / `asyncio.to_thread` (`AI-A06`) và làm sạch `DebateAssistantException` cùng các gói Python không dùng (`AI-A07`).

## Technical Context

**Language/Version**: TypeScript 5.3 / Node.js 20 LTS (`backend/`), Python 3.12 (`ai-service/`), TypeScript / React 19 (`frontend/`), SQL PostgreSQL 16 (`backend/migrations/V10`).

**Primary Dependencies**: NestJS 10 + `pg` Pool (`backend/`), FastAPI + Pydantic v2 + `asyncpg` + `pgvector` + `tiktoken` *(đã được PO duyệt cho `Spec 020` trong `ADR-003 §2.2`)* + `langchain-text-splitters` (`ai-service/`), React 19 + TailwindCSS v4 + i18next + Axios (`frontend/`).

**Storage**: PostgreSQL 16 + `pgvector` (`V10__generation_idempotency_and_chunk_meta.sql` bổ sung bảng `case_generation_requests` và 2 cột `token_count`, `embedding_model` trên `document_chunks`), MinIO S3 (giữ nguyên cấu trúc đối tượng).

**Testing**: Jest 29 (`backend` unit + fail-closed PG16 HTTP E2E), `pytest` (`ai-service` unit + PG16/MinIO vector & generation tests), Vitest (`frontend` unit/component tests), `node scripts/l10n-approval-check.mjs --strict` (`--release` sau khi PO duyệt copy ở `QG4`), và kiểm thử trực tiếp trên trình duyệt Google Chrome thật (`QG3`).

**Target Platform**: Docker Compose 6-service stack (Linux containers) & trình duyệt Desktop/Tablet (`1024px–1920px`).

**Project Type**: Multi-service web platform (`frontend/` SPA → `backend/` API Gateway → internal `ai-service/`).

**Performance Goals**:
- `GET /api/v1/materials/:id/chunks` phản hồi `< 250 ms` p95 cho tài liệu `<= 300` đoạn trích.
- Trích xuất PDF/DOCX và chia đoạn token chạy trên worker thread (`asyncio.to_thread`), không chặn event loop của FastAPI.
- Bậc thang timeout đầu-cuối: Sinh tình huống `FE 90s > BE 65s > AI tổng ngân sách <= 45s`; Phản biện AI `FE 40s > BE 30s > AI 22s`; Nạp tài liệu `FE 75s > BE 60s > AI 50s`.

**Constraints**:
- Không sửa `V1..V9`; chỉ thêm duy nhất `V10__generation_idempotency_and_chunk_meta.sql`.
- Tuyệt đối không mở cổng công cộng cho `ai-service` (`FND §3`); mọi tương tác trình duyệt đi qua `/api/v1/*`.
- Tuyệt đối không tính tương đồng cosine trộn lẫn giữa hai `embedding_model` khác nhau (`ADR-003 §2.2`).
- AI không bao giờ chấm điểm hoặc viết sẵn bài giải mẫu của sinh viên trong `REVIEW_STUDY` (`FND §6.1`).
- Không triển khai bất kỳ mã sản phẩm nào trước khi nhận `G7 Authorization` từ PO; không refactor các tệp ngoài allowlist dưới đây.

**Scale/Scope**: Chạm có kiểm soát đúng các tệp thuộc đường ống RAG, Case Generation, màn `02.7` và màn AI Studio (`07.6–07.7` / `03.2–03.3`).

## Constitution Check

*GATE: Checked prior to Phase 0 research and re-verified after Phase 1 design against `.specify/memory/constitution.md`, `AGENTS.md`, `FND`, `R01`, `02-agent-operating-policy.md`, `03-engineering-and-task-standards.md`, and `FEATURE-DELIVERY-WORKFLOW.md`.*

| Nguyên tắc Hiến pháp | Đánh giá Trước & Sau Thiết kế | Ghi chú Bằng chứng |
|---|---|---|
| **1. Ranh giới dịch vụ (`FND §3`) & Công nghệ mới (`Workflow §4`)** | **PASS** | Giữ nguyên cô lập `Frontend → Gateway (/api/v1/*) → Internal FastAPI (/internal/v1/*)`. Thư viện `tiktoken` và bảng `case_generation_requests` / cột `embedding_model` đã được PO phê duyệt riêng cho `Spec 020` tại `ADR-003 §2.1–§2.3` ngày `2026-12-06`; các phần `Spec 021–025` của `ADR-003` giữ nguyên `PROPOSED`. |
| **2. Rào chắn Sư phạm & Bám Nguồn (`FND §4, §6.1`, `DEC-01 → A`)** | **PASS** | `REVIEW_STUDY` sinh bằng AI bắt buộc chọn tài liệu `COMPLETED` có đoạn trích, bọc `<sources>...</sources>`, kiểm chứng `source_chunks`, khởi tạo `DRAFT`, cấm điểm số và cấm viết sẵn bài giải của sinh viên (`FR-001`, `FR-002`). |
| **3. Quy tắc Quyết định Mở (`AGENTS Rules 5–6` & `Open-Decision Rule`)** | **PASS** | Toàn bộ quy tắc `C7`, `B4`, `T1–T5`, `T10` đã được PO chốt tường minh (`0` câu hỏi mở trong `spec.md`). Khóa tiếng Anh mới sẽ được đăng ký đúng trạng thái `PROPOSED` chờ PO duyệt trước `QG4`. |
| **4. Design Authority & Chất lượng Giao diện (`AGENTS Rule 9, 12` & `R01`)** | **PASS** | Giữ đúng bố cục Figma đã dựng trên `RagSourceInspectorPage.tsx` (`02.7` — `483:11148` / `483:15255`) và `AiStudioPage.tsx` (`07.6–07.7` — `483:16515..16702`), chỉ thay thế thẻ giữ chỗ bằng danh sách đoạn trích thật và mở khóa `OptionCard B`; ghi chú khôi phục kết nối Figma (`Q7`) trước khi chốt Visual QA `QG3`. |
| **5. Bằng chứng Kiểm thử & Browser First Acceptance (`AGENTS Rule 10`, `Directive §6`)** | **PASS** | Kế hoạch bao gồm đầy đủ unit tests, kiểm thử tích hợp PostgreSQL 16 + MinIO fail-closed, kiểm thử live Gemini/OpenAI fallback và thao tác trực tiếp trên Chrome thật (`QG3`). |
| **6. Quy tắc Nhánh, Commit & Cổng Ủy quyền (`FND §7`, `Policy §7`)** | **PASS** | Tên nhánh chuẩn `feature/rag-chunks-and-ai-review-study` (không chứa mã task); dừng nghiêm ngặt sau `G6` chờ PO cấp `G7`. |

## Project Structure

### Documentation (this feature)

```text
specs/020-rag-chunks-and-ai-review-study/
├── record.md                                         # Discover, PO Approval, Gate Log G0–G6 & /speckit-analyze report
├── spec.md                                           # Đặc tả yêu cầu (US1–US4, FR-001..FR-012, SC-001..SC-006)
├── plan.md                                           # Kế hoạch triển khai & Allowlist G7 (tệp này)
├── research.md                                       # Nghiên cứu kỹ thuật R1–R6
├── data-model.md                                     # Thiết kế Migration V10
├── quickstart.md                                     # Kịch bản kiểm chứng QG1 & Browser First Acceptance QG3
├── contracts/
│   └── rag-and-review-generation-contracts.md        # Hợp đồng REST API, Internal FastAPI, Env & L10N
├── checklists/
│   ├── requirements.md                               # Checklist chất lượng đặc tả (16/16 [x])
│   └── ai-rag-review-study.md                        # Checklist thẩm định yêu cầu (CHK001..CHK024 — reviewer-owned)
└── tasks.md                                          # 32 nhiệm vụ thực thi theo thứ tự phụ thuộc (T001..T032)
```

### Source Code File Allowlist (Proposed for `G7` Approval)

```text
# 1. Database Migration, Environment & Domain Rules Sync (T1, T2, T4, C7)
backend/migrations/V10__generation_idempotency_and_chunk_meta.sql        [NEW]
docs/database/DATA-MODEL.md                                              [MODIFY]
.agents/rules/feature-review-study.md                                    [MODIFY — reflect OPT-D C7 AI Review Study]
.agents/rules/feature-rag.md                                             [MODIFY — reflect 600/100 token chunking & embedding_model]
.env.example                                                             [MODIFY — RAG_CHUNK_SIZE=600, RAG_CHUNK_OVERLAP=100, AI timeouts]
docker-compose.yml                                                       [MODIFY — RAG_CHUNK_SIZE=600, RAG_CHUNK_OVERLAP=100, AI timeouts]

# 2. Internal FastAPI AI Service (T2, T3, T4, T5, T10, AI-A01, AI-A02, AI-A03, AI-A06, AI-A07)
ai-service/requirements.txt                                              [MODIFY — add tiktoken, remove unused packages]
ai-service/app/evaluation/                                               [DELETE EMPTY DIRECTORY — AI-A07]
ai-service/app/core/config.py                                            [MODIFY — 600/100 defaults, task models & timeouts, embedding_provider]
ai-service/app/core/exceptions.py                                        [MODIFY — delete DebateAssistantException, add EmbeddingModelMismatchError]
ai-service/app/core/db.py                                                [NEW — shared asyncpg.Pool lifecycle with pgvector init]
ai-service/app/main.py                                                   [MODIFY — initialize/close shared asyncpg.Pool in lifespan]
ai-service/app/providers/base.py                                         [MODIFY — add generate_query_embedding]
ai-service/app/providers/factory.py                                      [MODIFY — task-scoped LLM & embedding provider resolution]
ai-service/app/providers/gemini_provider.py                              [MODIFY — retrieval_query vs retrieval_document task_type]
ai-service/app/providers/openai_provider.py                              [MODIFY — 768d dimensions, json_mode -> json_object, timeout]
ai-service/app/ingestion/token_counter.py                                [NEW — model-aware token counter (tiktoken + Gemini calibrated)]
ai-service/app/ingestion/chunker.py                                      [MODIFY — 600/100 token chunking + token_count metadata]
ai-service/app/ingestion/vector_store.py                                 [MODIFY — shared pool + persist token_count & embedding_model]
ai-service/app/ingestion/service.py                                      [MODIFY — asyncio.to_thread parser/chunker + 50s timeout + pool]
ai-service/app/retrieval/retriever.py                                    [MODIFY — query embedding + WHERE embedding_model = $active_model + pool]
ai-service/app/generation/schemas/requests.py                            [MODIFY — learning_mode & ReviewCaseGenerationOutput + guardrails]
ai-service/app/generation/case_generator.py                              [MODIFY — REVIEW_STUDY generation, 45s monotonic budget, drop RAM idempotency]
ai-service/app/generation/service.py                                     [MODIFY — dispatch BRANCHING_STUDY vs REVIEW_STUDY]
ai-service/app/generation/router.py                                      [MODIFY — pass learning_mode & map 422/504 errors]
ai-service/app/challenge_support/assistant/service.py                    [MODIFY — 22s LLM call timeout & AI_CHALLENGE_MODEL]
ai-service/tests/test_providers/test_openai_and_gemini_providers.py      [NEW — 768d, json_object, retrieval_query unit tests]
ai-service/tests/test_ingestion/test_token_chunker.py                    [NEW — 600/100 token chunking & overlap unit tests]
ai-service/tests/test_ingestion/test_chunker.py                          [MODIFY — explicit use_tokens=False on legacy 120-char boundary test while default is use_tokens=True]
ai-service/tests/test_retrieval/test_embedding_model_isolation.py        [NEW — cross-model isolation unit/PG16 tests]
ai-service/tests/test_generation/test_review_case_generation.py          [NEW — ReviewCaseGenerationOutput & Zero-Grading tests]
ai-service/tests/test_generation/test_generation_api.py                  [MODIFY — drop removed RAM idempotency_manager fixture & add REVIEW_STUDY / 422 model-mismatch router tests]
ai-service/tests/test_case_generator.py                                  [MODIFY — 45s monotonic deadline, drop RAM IdempotencyManager tests & updated contract tests]
ai-service/tests/test_retrieval_boundary.py                              [MODIFY — verify embedding_model filter on PG16]

# 3. Backend API Gateway (B4, C7, T1, T4, T5)
backend/src/common/config/env.validation.ts                              [MODIFY — AI_SERVICE_TIMEOUT_MS=65000 & AI_CHALLENGE_TIMEOUT_MS=30000]
backend/src/common/ai-client/ai-client.service.ts                        [MODIFY — learningMode, 65s case-gen timeout -> 504, 30s challenge timeout]
backend/src/common/ai-client/ai-client.service.spec.ts                   [MODIFY — timeout & REVIEW_STUDY client unit tests]
backend/src/modules/material/dto/material-chunks-response.dto.ts         [NEW — typed response DTO for GET /materials/:id/chunks]
backend/src/modules/material/material.controller.ts                      [MODIFY — GET :id/chunks with @Roles('LECTURER') & ParseUUIDPipe]
backend/src/modules/material/material.service.ts                         [MODIFY — getMaterialChunks with strict course-owner check]
backend/src/modules/material/material.controller.spec.ts                 [MODIFY — UUID & RBAC unit tests for GET :id/chunks]
backend/src/modules/material/material.service.spec.ts                    [MODIFY — owner/non-owner/empty chunks unit tests]
backend/src/modules/case/dto/generate-case.dto.ts                        [MODIFY — learningMode & idempotencyKey validation]
backend/src/modules/case/dto/generate-case.dto.spec.ts                   [MODIFY — DTO validation tests]
backend/src/modules/case/case.controller.ts                              [MODIFY — accept optional Idempotency-Key header]
backend/src/modules/case/case.service.ts                                 [MODIFY — PostgreSQL case_generation_requests & REVIEW_STUDY DRAFT persistence]
backend/src/modules/case/case.service.spec.ts                            [MODIFY — idempotency replay/409/retry & REVIEW_STUDY unit tests]
backend/test/migration.integration.e2e-spec.ts                           [MODIFY — verify V10 schema, backfill & HNSW index]
backend/test/case-lifecycle-http.integration.e2e-spec.ts                 [MODIFY — align non-owner lecturer generateCase 404 -> 403 per Contract §2 / F-QG2-01]
backend/test/rag-chunks-and-ai-review.integration.e2e-spec.ts            [NEW — PG16 HTTP E2E for B4 chunks, T1 idempotency, C7 Review Study]

# 4. Frontend SPA & L10N Registry (02.7, 07.6–07.7, 03.2–03.3, T4)
frontend/src/types/index.ts                                              [MODIFY — MaterialChunk, MaterialChunksSummary, GenerateCaseRequest]
frontend/src/services/mappers/material.ts                                [MODIFY — toMaterialChunksSummary mapper]
frontend/src/services/mappers/material.spec.ts                           [MODIFY — mapper unit tests]
frontend/src/services/materialService.ts                                 [MODIFY — getMaterialChunks(materialId)]
frontend/src/services/materialService.spec.ts                            [MODIFY — getMaterialChunks unit test]
frontend/src/services/caseService.ts                                     [MODIFY — CASE_GENERATION_TIMEOUT_MS = 90_000, learningMode, idempotencyKey]
frontend/src/services/caseService.spec.ts                                [NEW — verify 90s timeout & request payload]
frontend/src/services/challengeSupportService.ts                         [MODIFY — CHALLENGE_SUPPORT_TIMEOUT_MS = 40_000]
frontend/src/services/challengeSupportService.spec.ts                    [MODIFY — verify 40s timeout]
frontend/src/pages/materials/RagSourceInspectorPage.tsx                  [MODIFY — render real indexed chunks, page count, search & pagination]
frontend/src/pages/materials/RagSourceInspectorPage.spec.tsx             [NEW — component test for loading/populated/empty/error states]
frontend/src/pages/cases/AiStudioPage.tsx                                [MODIFY — unlock OptionCard B & generate idempotencyKey]
frontend/src/pages/cases/AiStudioPage.spec.ts                            [MODIFY — Option B & idempotencyKey unit tests]
frontend/src/pages/cases/CasesPage.tsx                                   [MODIFY — forward learningMode & idempotencyKey]
frontend/src/pages/cases/aiStudioValidation.ts                           [MODIFY — map 409/504 generation error keys cleanly]
frontend/src/locales/vi.json                                             [MODIFY — 02.7 chunk inspector & Studio Option B copy]
frontend/src/locales/en.json                                             [MODIFY — English counterparts]
docs/l10n/shared-copy-review.md                                          [MODIFY — register new English keys as PROPOSED]
```

## Complexity Tracking

Không có bất kỳ vi phạm Hiến pháp nào cần ngoại lệ (`0` violations). Toàn bộ thư viện (`tiktoken`) và cấu trúc bảng (`case_generation_requests`, `document_chunks.embedding_model`) đã được PO phê duyệt tường minh cho `Spec 020` trong `ADR-003 §2.1–§2.3`.
