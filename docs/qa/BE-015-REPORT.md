# BE-015 Case Generation Validation, Idempotency & Live E2E Report (2026-11-28)

> - **Document Class**: `[HISTORICAL SNAPSHOT]` (Bằng chứng kiểm chứng cho `BE-015` trong PR `#102`, đang chờ review trên `fix/case-generate-validation`).
> - **Task**: `BE-015` (`EBA-41` / Master `EBA-311`).
> - **Branch**: `fix/case-generate-validation` (tách ban đầu từ `59a9aa3`, đã đồng bộ với `origin/develop` `1c7f735`).
> - **PO Decisions**: **`DEC-01 → A`** đã chốt `2026-11-30` (bắt buộc `>= 1` tài liệu nguồn `COMPLETED` có chunks); **`DEC-02`** (gateway in-process cache vs migration `V9`) vẫn `OPEN`.

## 1. Tóm tắt thay đổi
- `backend/src/modules/case/dto/generate-case.dto.ts` & `case.controller.ts`: Bổ sung `GenerateCaseDto` khớp `CaseGenerationRequest` (`courseId` UUID, `materialIds` `>= 1` UUID, `numNodes` `2–10`, `topicHint?`, `idempotencyKey?`). Input sai trả `400` trước SQL và AI Service.
- `backend/src/modules/case/case.service.ts`: Bổ sung **Gateway in-process idempotency & singleflight deduplication** cho `generateCase` (scoped theo `${lecturerId}:${idempotencyKey}`, TTL cấu hình qua `CASE_GENERATION_IDEMPOTENCY_TTL_MS`, mặc định 10 phút):
  - Chặn lưu trùng `cases` khi client retry tuần tự hoặc gửi đồng thời với cùng `idempotencyKey` và tham số.
  - Trả `409 Conflict` nếu tái sử dụng `idempotencyKey` với tham số khác (`courseId`, `materialIds`, `topicHint`, `numNodes`).
  - Không cache khi sinh case lỗi để cho phép thử lại.
  - **Giới hạn kiến trúc giữ nguyên**: Do chưa được PO duyệt thêm SQL migration (`V9`), bảng `cases` chưa có cột `idempotency_key`; deduplication bền vững qua restart/đa instance vẫn ghi nhận là điều kiện mở.
- `backend/src/common/ai-client/ai-client.service.ts`: Bổ sung helper `resolveTimeoutMs` dùng chung cho `generateCase` (`AI_SERVICE_TIMEOUT_MS`, fallback `60000`ms) và `generateChallenge`. Giữ nguyên hợp đồng `1` HTTP call từ Gateway -> AI Service theo test `QA-007` (`expect(aiCalls()).toBe(1)` khi 503), trong khi retry LLM tối đa 3 lần (1 + 2 retry cho 429/503/timeout, không retry 4xx) thực hiện trong `ai-service/app/generation/case_generator.py`.
- Tests: `generate-case.dto.spec.ts`, `case.service.spec.ts` (+2 idempotency tests), `case-lifecycle-http.integration.e2e-spec.ts` (+DTO `400` test & +idempotency HTTP test), `auth-matrix.spec.ts`, `security-regression.spec.ts`.

## 2. Kết quả kiểm chứng (QG2 — cập nhật Workstream B)

| Kiểm tra | Trạng thái | Chi tiết |
|---|---|---|
| `npm run build` | **PASS** | Exit 0. |
| `npm test -- --runInBand` | **PASS** | **42 suites, 437/437 tests**. |
| `npm run test:e2e -- --runInBand` (non-live) | **PASS WITH CONDITIONS** | **14 suites pass (398 tests), 5 suites skip (43 tests)** / 441 total (`case-lifecycle-http`: **38/38 PASS**). |
| Live SQL: `reasoning-access.live.spec.ts` & `feedback-stats.live.spec.ts` (`QA_LIVE=1`) | **PASS** | **2 suites, 17/17 tests PASS** trên PostgreSQL Docker. |
| Live Stack: `material-storage-security.spec.ts` (`QA_LIVE=1`) | **PASS** | Chạy live với Postgres (`edubranch_qa004_it`) + MinIO + HTTP Backend `:18080`. |
| Live Stack: `material-upload.spec.ts` (`QA_LIVE=1`) | **PASS (non-Gemini)** | **8 passed, 1 skipped** (`QA_AI_DOWN=1` test chạy riêng với AI down). |
| Live Gemini (`ingestion-pipeline-integration.spec.ts` `QA_EMBEDDINGS=1`, `test_live_flow2`) | **NOT VERIFIED** | Giữ riêng không gọi Gemini key thật cho đến khi PO cho phép. |
| Sinh case không có tài liệu nguồn (Phương án A vs B) | **DECIDED (2026-11-30)** | PO chốt **`DEC-01 → A`** (bắt buộc `>= 1` tài liệu nguồn thuộc khóa học, `COMPLETED` & có chunks; fail closed; cấm kiến thức ngoài / Google Search). |
| Đồng bộ baseline `origin/develop` (`200441c`, 2026-11-29) | **PASS** | `npm run build` exit `0`; `npm test` `42/42` suites (`438/438` PASS); `npm run test:e2e` trên PG16 Docker `15/20` suites (`401 pass, 43 skip`, `case-lifecycle-http` PASS). |

## 3. Cập nhật sau quyết định `DEC-01 → A` (2026-11-30)
- `CaseService.generateCase`: xác minh trực tiếp trong CSDL từng `materialId` (sau loại trùng) tồn tại, thuộc `courseId`, có `processing_status = 'COMPLETED'`, và có `document_chunks` để truy xuất (`chunk_count > 0` và đếm chunks > 0 trong `document_chunks`), nếu không chặn ngay trước khi gọi AI Service (`400` không tồn tại / sai khóa học, `409` chưa xử lý xong hoặc lỗi, `422` không có chunks).
- `AiClientService.generateCase`: ánh xạ phản hồi `422` từ AI Service sang `UnprocessableEntityException` với thông điệp an toàn, rõ lý do cho giảng viên; giữ nguyên `502` cho lỗi AI Service `5xx` và `504` cho timeout (`QA-007`).
- Kiểm chứng sau đồng bộ `1c7f735` & `DEC-01 → A`: `npm run build` exit `0`, `npm test -- --runInBand` **42/42 suites, 445/445 tests PASS**, `npm run test:e2e -- --runInBand` trên PostgreSQL 16 Docker **15/20 suites (`402 pass, 43 skip`, `case-lifecycle-http` PASS)**; `DEC-02` (persistence qua restart `V9`) vẫn `OPEN` và live Gemini semantic QA (`QA_EMBEDDINGS=1`) vẫn `NOT VERIFIED`.
