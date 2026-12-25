# Implementation Plan: RCV-01 — Grounded AI Case Generation (`DEC-01 → A`)

**Baseline**: `origin/develop` `6b0076856071c57af0073cc058c8199e1c23af40` (`D:/CAPSTONE_2026/EduBranch-AI-rcv01-reanalyze`)
**Proposed Branch**: `fix/grounded-generation-rebased` (chỉ tạo sau khi PO duyệt G7; tuân thủ `FND §7.2`)
**Date**: `2026-11-30` (Re-Analyzed `2026-12-01`) | **Spec**: [spec.md](spec.md) | **Contract**: [contracts/generation.md](contracts/generation.md)
**Status**: `[ĐỀ-XUẤT — SẴN SÀNG TRÌNH PO DUYỆT G6/G7]`. Toàn bộ phụ thuộc liên gói (`PR #107` L10N, `PR #108` RCV-03 + `CI-PROP-2`, `PR #109` RCV-02 Terminal A) đã MERGED và hoàn tất QG7 trên `6b007685`.

---

## 1. Summary

Tích hợp chọn lọc (selective-port) và đồng bộ hoàn chỉnh cơ chế **Grounded AI Case Generation (`DEC-01 → A`)** trên nền `origin/develop` `6b007685` xuyên suốt 3 tầng:
1. **Frontend (`FE-007 / EBA-35`)**: Bắt buộc chọn `>= 1` tài liệu `COMPLETED` có `chunkCount > 0` tại AI Studio (`07.5–07.7`), tự động revalidate lựa chọn stale, hiển thị liên kết Quản lý tài liệu khi thiếu nguồn, ánh xạ lỗi `400/409/422/502/504` đơn ngữ VI/EN tại Toast `03.3` trên `CasesPage.tsx`, và đóng nghĩa vụ runtime/visual `03.2 / stepRetrieveNone` từ PR #107.
2. **Backend Gateway (`BE-015 / EBA-41`, `QA-007 / EBA-46`)**: Bổ sung `GenerateCaseDto` (`400`), kiểm tra SQL readiness (`400` thiếu/khác khóa học, `409` chưa `COMPLETED`, `422` không có `document_chunks` thực tế có chữ) trước khi gọi AI, ánh xạ sanitized `422`/`502`/`504` tại `AiClientService`, và chặn `502` trước `INSERT` nếu upstream thiếu `source_chunks` hoặc vi phạm Terminal A (`findGeneratedTreeViolation`).
3. **Internal AI Service (`BE-012 / EBA-25`, `BE-015 / EBA-41`)**: Kế thừa và bảo toàn đóng góp fail-closed của **Nguyễn Đức Anh** (`908df48`, `e9dc9a6`) kết hợp bản siết chặt `DEC-01 → A` (`d322d9a`): lọc `tm.processing_status = 'COMPLETED'` trong `VectorRetriever`, dừng với `503`/`422` khi lỗi retrieval hoặc `0` chunks hợp lệ (`provider_calls = 0`), xóa bỏ hoàn toàn `generate_case_mock_mode` (`503 AI_PROVIDER_UNAVAILABLE`), giữ nguyên ranh giới `<sources>` và toàn bộ quy tắc **Terminal A** của RCV-02.

---

## 2. Technical Context

- **Stack (`FND §1, §3`)**: Backend NestJS 10 + TypeScript + raw `pg` SQL (Node 20); Internal AI Service FastAPI + Pydantic v2 + `asyncpg` (Python 3.12); Frontend React 19 + Vite + TypeScript + TailwindCSS v4 + i18next; PostgreSQL 16 + `pgvector` + MinIO + Redis 7.
- **Pinned Models (`03-engineering-and-task-standards.md §4`)**: `gemini-3.5-flash` (generation) và `gemini-embedding-001` @ `768` dims (embedding) qua `app/providers/factory.py`. **Không thêm dependency mới, không tạo SQL migration mới.**

---

## 3. Constitution Check (`PASS` trên `6b007685`)

- **Kiến trúc & Ranh giới dịch vụ (`FND §3`)**: PASS — Frontend chỉ gọi `/api/v1/cases/generate`; FastAPI `/internal/v1/generation/generate-case` giữ nội bộ qua `X-Internal-API-Key`; không lưu business state tại AI Service.
- **Lifecycle & Terminal A (`FND §4–§5`, `Spec 016`)**: PASS — Case sinh ra luôn là `DRAFT`; bảo toàn 100% schema/validator Terminal A đã merge ở PR #109 (`6b007685`).
- **AI Safety & Grounding (`FND §6.1`, `DEC-01 → A`, Rules A1–A2)**: PASS — System prompt đứng trước, dữ liệu nguồn bọc trong `<sources>...</sources>` qua `sanitize_sources_boundary`, cấm kiến thức ngoài / Google Search / Web Grounding (`tools`/`tool_config` vắng mặt), cấm canned fallback.
- **Open Decisions (`AGENTS.md` Rules 5–6, Policy §5)**: PASS — `DEC-03` (`chunker.py`, `BE-009`) và `DEC-02` (durable DB idempotency `V9` vs Gateway cache) được chứng minh độc lập và giữ `OPEN`, không tự chốt phương án tạm.
- **UI & Ngôn ngữ (`AGENTS.md` Rules 9 & 12, `R01`, Rule G1)**: PASS — Giữ nguyên Figma `6CtSgJPKo4jCIbB7WwCaWw` read-only; đảm bảo đơn ngữ tuyệt đối VI/EN trên cả `AiStudioPage` và Toast `03.3` (`CasesPage`); mọi key EN mới (nếu chọn `L10N-A`) giữ `PROPOSED` chờ PO duyệt trước `QG4 --release`.
- **Testing & Evidence (`AGENTS.md` Rule 10, Workflow §5)**: PASS — Mọi AC đều có test unit, integration PG16, browser 4 widths × VI/EN và kế hoạch Live LLM không mock; tách bạch rõ `PASS`, `PASS WITH CONDITIONS`, `BLOCKED`, `NOT VERIFIED`.

---

## 4. Exact File Allowlist (`42` explicit files + `specs/014/**` + non-PNG evidence)

> **Quy tắc cứng**: Mọi chỉnh sửa ngoài danh sách dưới đây bị nghiêm cấm; nếu phát sinh nhu cầu ngoài allowlist phải dừng và trình PO (Workflow §4.8). Toàn bộ ảnh chụp màn hình `.png` lưu **ngoài Git** tại `D:/CAPSTONE_2026/EduBranch-AI-recovery-audit/docs/recovery/rcv01-evidence/`.

| Tier | Exact Paths | Số file | Nội dung thay đổi được phép |
|---|---|:---:|---|
| **BE API / Service** | `backend/src/modules/case/dto/generate-case.dto.ts` *(mới)*<br>`backend/src/modules/case/dto/generate-case.dto.spec.ts` *(mới)*<br>`backend/src/modules/case/case.controller.ts`<br>`backend/src/modules/case/case.service.ts` *(shared RCV-02 #4)*<br>`backend/src/modules/case/case.service.spec.ts` *(shared RCV-02 #5)*<br>`backend/src/modules/case/case.service.audit.spec.ts` | `6` | Port `GenerateCaseDto` (`#102`/`2e38554`); bổ sung kiểm tra SQL readiness (`teaching_materials` + `document_chunks` có chữ) trước `aiClient.generateCase` và kiểm tra `source_chunks.length > 0` trước `INSERT` + ghi `sourceChunksCount` vào audit log (`db37599`). **Giữ nguyên 100%** `findGeneratedTreeViolation`, `findPublishedTreeViolation` (RCV-02) và `getCasesByCourse` (RCV-03). |
| **BE Gateway Client** | `backend/src/common/ai-client/ai-client.service.ts`<br>`backend/src/common/ai-client/ai-client.service.spec.ts` | `2` | Port `resolveTimeoutMs` và ánh xạ upstream `422` → `UnprocessableEntityException` sanitized; giữ nguyên `502` (`5xx`/network) và `504` (timeout). |
| **BE QA (HTTP/PG16)** | `backend/test/case-lifecycle-http.integration.e2e-spec.ts` *(shared RCV-02 #6)*<br>`backend/test/auth-matrix.spec.ts`<br>`backend/test/security-regression.spec.ts` | `3` | Seed `readyMaterialId` + `document_chunks`; gắn `source_chunks` vào `aiReturns`; **sửa dòng 615 của RCV-02 sang `[readyMaterialId]`**; cập nhật UUID hợp lệ cho RBAC tests; thêm HTTP+PG16 negative tests cho DTO `400`, readiness `400/409/422`, upstream `422`, và empty `source_chunks` `502`. |
| **AI Service** | `ai-service/app/core/config.py`<br>`ai-service/app/core/exceptions.py`<br>`ai-service/app/retrieval/retriever.py`<br>`ai-service/app/generation/case_generator.py` *(shared RCV-02 #1)*<br>`ai-service/app/generation/router.py` | `5` | Port `908df48` (Nguyễn Đức Anh) + `d322d9a`: thêm `rag_min_similarity = 0.0`, 3 exception classes, điều kiện `tm.processing_status = 'COMPLETED'` trong `VectorRetriever`, fail-closed retrieval/empty-chunks/no-provider, xóa `generate_case_mock_mode`, cập nhật system prompt strict grounding **giữ nguyên dòng 241, 271, 389–394 của Terminal A**, router `422`/`503` sanitized. |
| **AI QA (`pytest`)** | `ai-service/tests/test_case_generator.py` *(shared RCV-02 #2)*<br>`ai-service/tests/test_generation/test_generation_api.py` *(shared RCV-02 #3)*<br>`ai-service/tests/test_providers/test_gemini_provider.py`<br>`ai-service/tests/test_retrieval/test_retriever.py` | `4` | Port tests từ `908df48` + `d322d9a`; **sửa `next_node_index: None` → `1` tại `test_generation_api.py` dòng 202** cho khớp Terminal A; kiểm chứng `provider_calls == 0`, không có `tools`/`tool_config`, và khử thẻ `<sources>`. |
| **Frontend & Browser QA** | `frontend/src/pages/cases/aiStudioValidation.ts` *(mới)*<br>`frontend/src/pages/cases/AiStudioPage.tsx`<br>`frontend/src/pages/cases/CasesPage.tsx`<br>`frontend/src/pages/cases/AiStudioPage.spec.ts` *(mới)*<br>`frontend/package.json`<br>`frontend/src/locales/vi.json` *(chỉ khi PO chọn L10N-A)*<br>`frontend/src/locales/en.json` *(chỉ khi PO chọn L10N-A)*<br>`frontend/tests/e2e/ai-studio-sources.spec.ts` *(mới)* | `8` *(hoặc `6` nếu L10N-B)* | Port `bc371ac` source readiness + stale revalidation trên `AiStudioPage.tsx`; **chỉ sửa hunk 5 dòng trong `catch` của `CasesPage.tsx`** để ánh xạ lỗi `400/409/422/502/504` đơn ngữ VI/EN; nối thêm `AiStudioPage.spec.ts` vào `package.json` (giữ `useStudentCase.spec.ts`); không chạm `g3.studio.after1`/`stepRetrieveNone`; tạo Playwright E2E `ai-studio-sources.spec.ts`. |
| **Rules & Docs** | `.agents/rules/feature-case-generation.md`<br>`docs/features/FEATURE-CASE-GENERATION.md` *(shared RCV-02 #7)*<br>`docs/design/UX-SCREEN-NOTES.md`<br>`docs/design/screens/P1-LECTURER-CORE.md`<br>`docs/mvp-scope/PO-SCOPE-DECISIONS.md`<br>`docs/qa/PO-OPEN-DECISIONS-2026-11-28.md`<br>`docs/qa/BE-015-REPORT.md` *(mới)*<br>`docs/qa/RAG-GEMINI-ARCHITECTURE-AUDIT.md` *(mới — từ `908df48`/`e9dc9a6`)*<br>`docs/l10n/shared-copy-review.md` *(chỉ khi PO chọn L10N-A)*<br>`docs/04_JIRA/JIRA-KEY-MAP.md` *(shared RCV-02 #8)*<br>`docs/PROJECT_OVERVIEW.md`<br>`docs/README.md` *(shared RCV-02 #9)*<br>`docs/team/MEMBER-CONTRIBUTION-EVIDENCE.md` *(shared RCV-02 #10)*<br>`docs/team/TEAM-CAPABILITY-MATRIX.md` *(shared RCV-02 #11)* | `14` *(hoặc `13` nếu L10N-B)* | Đồng bộ `DEC-01 → A`, giữ nguyên banner/nội dung Terminal A (RCV-02) và overlays RCV-03, bảo toàn báo cáo `RAG-GEMINI-ARCHITECTURE-AUDIT.md` của Nguyễn Đức Anh dưới banner `HISTORICAL SNAPSHOT`, không tự đóng `DEC-02`/`DEC-03`. |
| **Spec & Evidence** | `specs/014-grounded-generation/**` (`9` files)<br>`docs/qa/evidence/recovery-generation/<run>/*.{json,xml,md}` | — | Hồ sơ Spec Kit 014 và kết quả kiểm chứng đã redact secrets (`0` file `.png` trong Git). |

**Danh sách đường dẫn CẤM CHẠM (`0` diff)**: `ai-service/app/generation/schemas/decision_tree.py`, `ai-service/app/generation/tree_validator.py`, `ai-service/app/ingestion/chunker.py`, `ai-service/app/providers/factory.py`, `backend/src/modules/case/case-tree.validator.ts`, `backend/src/modules/branching-attempt/**`, `backend/src/modules/course/**`, `backend/migrations/**`, `.github/**`, `.specify/memory/constitution.md`, Figma (`6CtSgJPKo4jCIbB7WwCaWw`), và mọi worktree dirty của gói khác.

---

## 5. Implementation Order & One-Writer Dependencies

1. **Bước 1 — Baseline & Provenance Lock (`T001`–`T002`)**: Tạo nhánh sạch từ `6b007685`, kiểm tra lại SHA256 của 11 shared files với RCV-02, ghi nhận lựa chọn PO (`L10N-A` vs `L10N-B`).
2. **Bước 2 — Backend DTO, Readiness & Gateway Guard (`T003`–`T006`, `T011`)**: Lập fixture PG16 cô lập (sửa dòng 615 của `case-lifecycle-http`) → port `GenerateCaseDto` → port SQL readiness + Gateway `source_chunks` guard → port `AiClientService` `422` mapping → chạy unit + PG16 E2E.
3. **Bước 3 — AI Service Fail-Closed & Grounding (`T009`–`T010`)**: Selective-port `908df48` + `d322d9a` lên trên `6b007685` (bảo toàn Terminal A) → sửa fixture `test_generation_api.py:202` → chạy full offline + pgvector `pytest` (`0` skip cho DB retrieval tests).
4. **Bước 4 — Frontend Source Guard, Single-Language Error & Browser E2E (`T007`–`T008`, `T012`–`T013`)**: Port `aiStudioValidation.ts`, `AiStudioPage.tsx`, hunk `catch` `CasesPage.tsx`, `AiStudioPage.spec.ts`, locale keys (nếu `L10N-A`) → chạy `lint`/`test`/`build` + `l10n-approval-check.mjs` → viết và chạy Playwright `ai-studio-sources.spec.ts` (4 widths × VI/EN × 3 rounds).
5. **Bước 5 — Live LLM Verification (`T014`)**: Khởi chạy stack thật với key Gemini thật (`gemini-embedding-001` + `gemini-3.5-flash`) trên DB test riêng → chạy upload tài liệu thật + negative retrieval + live grounded generation + chụp `03.2`/`03.3`/`03.4` + đối chiếu ngữ nghĩa nguồn.
6. **Bước 6 — Docs Reconciliation & Quality Gates (`T015`–`T016`)**: Đồng bộ 14 file docs/rules → chạy trọn bộ `QG1` + `QG4` → khóa SHA256 bàn giao independent reviewer (`QG2`/`QG3`) → chỉ sau khi PO nghiệm thu mới commit/push/PR (`QG5`–`QG7`).

---

## 6. Security, Source Isolation & Failure Cases

- **Tenant & Material Isolation**: Mọi truy vấn chunks lọc cứng `course_id = $2 AND material_id = ANY($3::uuid[])` kèm `EXISTS (... tm.processing_status = 'COMPLETED')`; giảng viên khóa học A không thể đính kèm `materialId` của khóa học B (`400`).
- **Prompt Injection Defense**: Dữ liệu tài liệu là untrusted data (`BR-RAG-01`); mọi thẻ đóng/mở `<sources>` giả mạo trong văn bản nguồn bị biến đổi thành `&lt;...&gt;` qua vòng lặp `sanitize_sources_boundary` trước khi ghép vào user prompt; system prompt đặt độc lập ở `system_instruction`.
- **Zero External Knowledge / Tools**: `GeminiProvider` không truyền `tools` hay `tool_config`; prompt cấm sử dụng kiến thức tiền huấn luyện ngoài `<sources>`.
- **Secret & Error Redaction**: Không log API key/prompt đầy đủ; lỗi `422`/`503` của AI router và `422`/`502`/`504` của `AiClientService` chỉ trả thông điệp tĩnh an toàn, không lộ chuỗi ngoại lệ gốc (`DSN`, stack trace, API key).

---

## 7. Live LLM Verification Plan & Giải quyết nghĩa vụ `03.2 / stepRetrieveNone`

1. **Môi trường cô lập**: Dùng PostgreSQL 16 + `pgvector` DB tạm riêng (`rcv01_live_<date>`), MinIO local, FastAPI `ai-service` và NestJS `backend` chạy code tích hợp từ cùng SHA/fingerprint, cấu hình `AI_PROVIDER=gemini`, `GEMINI_MODEL=gemini-3.5-flash`, `GEMINI_EMBEDDING_MODEL=gemini-embedding-001` từ `.env` thật (không in giá trị secret ra màn hình hay file).
2. **Ca kiểm thử 1 — Real Ingestion & Positive Grounded Generation (`07.6 → 07.5 → 07.7 → 03.2 → 03.4`)**:
   - Upload tài liệu học thuật thật (PDF/DOCX có các dữ kiện chuyên ngành đặc thù chỉ có trong tệp) qua `POST /api/v1/courses/:courseId/materials`.
   - Xác nhận `processing_status = 'COMPLETED'`, `chunk_count >= 1`, `document_chunks` có vector 768 chiều.
   - Thực hiện sinh case qua UI (chụp ảnh `03.2 GenerationDialog` đang chạy thật hiển thị `stepRetrieve` với `count >= 1`) và qua API: xác nhận HTTP `201`, `status = 'DRAFT'`, cây thỏa mãn Terminal A, `source_chunks` không rỗng, điều hướng tới `CaseReviewPage` (`03.4`), và lập bảng đối chiếu ngữ nghĩa chứng minh nội dung `situation`/`options`/`consequence` bám sát dữ kiện tài liệu nguồn (không bịa số liệu/điều luật ngoài nguồn).
3. **Ca kiểm thử 2 — Negative Retrieval & Missing-Source Evidence (`07.5`, `07.7`, `03.3`)**:
   - **2a (UI thiếu nguồn)**: Khóa học `0` tài liệu và khóa học chỉ có tài liệu `PROCESSING`/`FAILED`/`COMPLETED (chunkCount=0)` → chụp visual evidence tại `1024/1280/1440/1920` × `VI/EN` chứng minh nút `Tiếp tục`/`Sinh bản nháp` khóa và `0` request `/cases/generate` phát sinh; ghi nhận tường minh `stepRetrieveNone` không thể kích hoạt từ UI khi `DEC-01 → A` có hiệu lực.
   - **2b (API/Runtime negative retrieval)**: Gửi request với tài liệu `COMPLETED` có `0` dòng `document_chunks` (BE trả `422`, `aiCalls = 0`) và ca truy xuất không đạt ngưỡng `rag_min_similarity` / retrieval rỗng tại AI Service (AI trả `422 INSUFFICIENT_SOURCE_CONTEXT`, `provider_calls = 0`, BE trả `422`, `cases` count không đổi) + chụp Toast lỗi `03.3` đơn ngữ VI/EN cho cả `422` và `502`.
4. **Quy tắc trung thực khi lỗi Provider**: Nếu live Gemini gặp `429 ResourceExhausted`, `503` hoặc timeout > `60s`, giữ nguyên trạng thái `BLOCKED` hoặc `failed` kèm thời gian đo thực tế; **tuyệt đối không dùng mock provider để tuyên bố `SC-003` / Live LLM `PASS`**.

---

## 8. Yêu cầu Quality Gates (`QG1`–`QG7`) & Điều kiện nghiệm thu cụ thể

- **QG1 (Developer Verification — Implementer chạy local)**:
  - `backend`: `npm run build && npm test -- --runInBand && npm run test:e2e -- --runInBand` trên PG16 thật (`0` PG suite skipped) + negative DB-absent test (`exit 1`).
  - `ai-service`: `pytest` đầy đủ cho toàn bộ unit + pgvector retrieval boundary (`0` failed, `0` DB retrieval skipped) + chạy riêng bộ Live LLM `T014`.
  - `frontend`: `npm run lint && npm test && VITE_API_BASE_URL=http://localhost:8080/api npm run build` + Playwright `ai-studio-sources.spec.ts` (3 vòng × 4 widths × VI/EN, `0` lỗi).
  - `l10n`: `node scripts/l10n-approval-check.mjs` (dev) và `node --test scripts/l10n-approval-check.test.mjs` (`26/26` PASS).
- **QG2 (Independent Technical Review)**: Reviewer độc lập (khác implementer) kiểm tra diff khớp 100% allowlist `42` files, kiểm tra `/speckit-analyze` sạch, đối chiếu attribution Nguyễn Đức Anh, và tự chạy lại các test trọng yếu trên cùng SHA256.
- **QG3 (Visual & Browser QA)**: Reviewer độc lập kiểm tra bộ ảnh chụp `07.6`, `07.5`, `07.7`, `03.2`, `03.3`, `03.4` ở `1024/1280/1440/1920` × `VI/EN` (ngoài Git), xác nhận đơn ngữ tuyệt đối, không console/page error, không fake data.
- **QG4 (Release Readiness & L10N Release Gate)**: Mọi AC bắt buộc đạt `PASS` (hoặc `PASS WITH CONDITIONS` được PO chấp thuận rõ ràng); `node scripts/l10n-approval-check.mjs --release` bắt buộc `exit 0` (nếu dùng `L10N-A`, 6 key EN mới phải được PO duyệt trong `shared-copy-review.md`).
- **QG5 (GitHub Actions PR Checks)**: Cả 3 workflow `Backend CI` (có PG16 container), `AI Service CI`, và `Frontend CI` trên đúng PR head SHA đều `SUCCESS`, cộng kiểm tra thủ công PR head.
- **QG6 (Merge Gate)**: PO phê duyệt Code Owner / cấp lệnh merge tường minh cho đúng PR head SHA theo `02-agent-operating-policy.md §7`.
- **QG7 (Post-Merge Verification)**: Chạy lại `QG1` + `QG3` smoke và kiểm tra GitHub Actions trên `origin/develop` tại merge SHA trước khi chuyển bất kỳ Jira issue nào (`EBA-35`, `EBA-41`, `EBA-25`, `EBA-46`) sang `Done`.
