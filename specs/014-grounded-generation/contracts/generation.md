# End-to-End Grounding & Error Contract: RCV-01 (`014-grounded-generation`)

`[PO-ĐÃ-XÁC-NHẬN: DEC-01 → A, Terminal A, OPD-006, L10N #107]` Không thêm endpoint công khai hay nội bộ mới; chuẩn hóa hợp đồng dữ liệu, kiểm tra readiness/provenance và mã lỗi xuyên suốt `Frontend ↔ Backend Gateway ↔ FastAPI AI Service`.

---

## 1. Backend REST Gateway Contract (`POST /api/v1/cases/generate`)

- **Auth & Role Gate**: Yêu cầu JWT hợp lệ (`JwtAuthGuard`) và `@Roles("LECTURER")` (`RolesGuard` + kiểm tra DB `users.role = 'LECTURER'`).
- **Request DTO (`GenerateCaseDto`, `ValidationPipe` `whitelist + forbidNonWhitelisted + transform`)**:
  - `courseId`: `string` (`@IsUUID()`, bắt buộc)
  - `materialIds`: `string[]` (`@IsArray()`, `@ArrayMinSize(1)`, `@IsUUID(undefined, { each: true })`, bắt buộc `>= 1`; server trim + loại trùng `Set`)
  - `topicHint?`: `string` (`@IsOptional()`, `@IsString()` — không thêm giới hạn độ dài mới theo `D6`)
  - `numNodes?`: `number` (`@IsOptional()`, `@IsInt()`, `@Min(2)`, `@Max(10)`)
  - `idempotencyKey?`: `string` (`@IsOptional()`, `@IsString()`)
- **Success Response (`201 Created`)**: `{ status: "SUCCESS", data: CaseDetailRow }` với `data.status === "DRAFT"`, `data.learning_mode === "BRANCHING_STUDY"`, cây thỏa mãn **Terminal A** (`>= 2` nodes, explicit terminal `options: []`, `2–4` non-null options mỗi decision node), chỉ xảy ra khi AI trả về `source_chunks.length >= 1` hợp lệ.

### Ma trận mã lỗi HTTP tại Gateway (Đảm bảo `0` dòng DB mồ côi)

| Tình huống lỗi | HTTP Status trả về FE | Gọi AI Service? | Ghi chú bảo mật & hành vi |
|---|:---:|:---:|---|
| Thiếu/hết hạn JWT | `401` | `0` | Hộp thoại hết phiên (`01.6`) |
| Role `STUDENT` hoặc `ADMIN` | `403` | `0` | Chặn ngay tại `RolesGuard` |
| Body sai kiểu, thiếu `courseId`/`materialIds`, `materialIds: []`, sai UUID, `numNodes` ngoài `2–10`, hoặc có field lạ (`status: "PUBLISHED"`) | `400` | `0` | Chặn tại `GenerateCaseDto` trước mọi truy vấn SQL |
| `courseId` không tồn tại hoặc thuộc `LECTURER` khác | `404` | `0` | Giữ nguyên hành vi `CaseService` hiện hành (`case-lifecycle-http:591`), không tiết lộ khóa học của người khác |
| Khóa học đã lưu trữ (`courses.is_active = false`) trước hoặc trong lúc chờ AI (`FOR SHARE`) | `409` | `0` (trước) / `1` (race, rollback) | Tuân thủ `OPD-014` (`C1-B`), `0` dòng `cases` được lưu |
| Bất kỳ `materialId` nào không tồn tại hoặc `course_id !== courseId` (kể cả danh sách trộn lẫn đúng + sai) | `400` | `0` | Không âm thầm bỏ qua ID sai |
| Bất kỳ `materialId` nào có `processing_status` thuộc `PENDING` / `PROCESSING` / `FAILED` | `409` | `0` | Yêu cầu toàn bộ tài liệu đã chọn phải xử lý xong |
| Bất kỳ `materialId` nào `COMPLETED` nhưng `chunk_count <= 0` hoặc `0` dòng `document_chunks` có chữ (`btrim(chunk_text) <> ''`) | `422` | `0` | Chặn tài liệu rỗng ngay tại Gateway |
| AI Service trả `422 INSUFFICIENT_SOURCE_CONTEXT` (truy xuất `0` chunks hợp lệ hoặc `< rag_min_similarity`) | `422` | `1` (`0` LLM calls) | `AiClientService` trả thông điệp an toàn, không lộ raw body từ AI Service |
| AI Service trả `503` (`SOURCE_RETRIEVAL_UNAVAILABLE`, `AI_PROVIDER_UNAVAILABLE`, `RETRY_EXHAUSTED`), `502` (`INVALID_GENERATED_STRUCTURE`), `400`/`500`, lỗi mạng, hoặc AI trả `200` nhưng `source_chunks` rỗng / vi phạm `findGeneratedTreeViolation` | `502` | `1` | Sanitized `BadGatewayException`; nếu ở bước trước `INSERT` thì `ROLLBACK` hoàn toàn |
| AI Service không phản hồi trong `AI_SERVICE_TIMEOUT_MS` (mặc định `60000`ms, `AbortError`) | `504` | `1` | `GatewayTimeoutException`, không tạo case |

---

## 2. Internal AI Service Contract (`POST /internal/v1/generation/generate-case`)

- **Isolation**: Chỉ nhận gọi nội bộ có header `X-Internal-API-Key` hợp lệ (`401`/`403` nếu thiếu/sai); không bao giờ gọi từ trình duyệt.
- **Pipeline thứ tự cứng**:
  1. `retrieve_chunks(query, course_id, material_ids, top_k=settings.rag_top_k)` với điều kiện SQL `course_id = $2 AND material_id = ANY($3::uuid[]) AND EXISTS (... tm.processing_status = 'COMPLETED')`.
  2. Nếu truy xuất ném lỗi → `GroundingRetrievalUnavailableError` → HTTP `503` (`{"code": "SOURCE_RETRIEVAL_UNAVAILABLE", "message": "Course materials could not be retrieved. Please retry."}`), **`0` lần gọi LLM**.
  3. Lọc `chunk.text.strip()` không rỗng và `chunk.similarity >= settings.rag_min_similarity` (`default 0.0`). Nếu danh sách rỗng → `InsufficientGroundingContextError` → HTTP `422` (`{"code": "INSUFFICIENT_SOURCE_CONTEXT", "message": "No usable course material was found for this request."}`), **`0` lần gọi LLM**.
  4. Kiểm tra cấu hình provider thật (hoặc test provider được inject tường minh). Nếu thiếu API key (`""` hoặc `"ci-..."`) → `GenerationProviderUnavailableError` → HTTP `503` (`{"code": "AI_PROVIDER_UNAVAILABLE", "message": "Case generation is temporarily unavailable. Please retry later."}`), **không tồn tại nhánh `generate_case_mock_mode`**.
  5. Bọc chunks qua `sanitize_sources_boundary` trong `<sources>...</sources>`; gọi `provider.generate_structured` (tối đa `3` lần cho lỗi transient/validation, `0` retry cho lỗi `4xx`, không gắn `tools`/`tool_config`).
  6. Kiểm tra Pydantic `CaseGenerationOutput` + `validate_decision_tree_graph(..., strict_option_bounds=True)` (Terminal A); trả về `CaseGenerationResponse` có `source_chunks` không rỗng.

---

## 3. Frontend UI Contract (`AiStudioPage` `07.5–07.7` & `CasesPage` `03.2–03.3`)

- **Bước 2 (`07.5`) & Bước 3 (`07.7`) trên `AiStudioPage.tsx`**:
  - Tài liệu chỉ được coi là sẵn sàng (`isMaterialReady`) khi `processingStatus === "COMPLETED" && (chunkCount ?? 0) > 0`.
  - Mọi dòng tài liệu không sẵn sàng bị `disabled`, hiển thị lý do (`PROCESSING` / `FAILED` / `COMPLETED` không có đoạn trích). Khi khóa học có `0` tài liệu hoặc `0` tài liệu sẵn sàng, hiển thị hướng dẫn kèm liên kết tới `PATHS.LECTURER.COURSE_MATERIALS`.
  - `selectedReadyIds` luôn được tính lại theo giao của `selected` và tập `readyMaterialIds` hiện tại (chống stale selection); nút `Tiếp tục` (Bước 2) và `Sinh bản nháp` (Bước 3) bị vô hiệu hóa khi `!topic.trim() || selectedReadyIds.length === 0`.
- **Hộp thoại tiến trình `03.2` (`GenerationDialog.tsx`) & nghĩa vụ `stepRetrieveNone`**:
  - Do `AiStudioPage` chỉ chuyển sang `CasesPage` khi `selectedReadyIds.length >= 1`, `materialCount` trong luồng sản phẩm luôn `>= 1` và hiển thị `g3.generation.stepRetrieve` (`{{count}}` tài liệu đã chọn).
  - Key `g3.generation.stepRetrieveNone` (đã được PO `APPROVED` trong PR #107) được giữ nguyên làm nhánh phòng thủ an toàn khi `materialCount <= 0` và không bao giờ kích hoạt từ thao tác hợp lệ trên UI.
- **Toast lỗi `03.3` trên `CasesPage.tsx` (Tuân thủ đơn ngữ `AGENTS.md` Rule 12)**:
  - Thay vì hiển thị trực tiếp chuỗi `error.response.data.message` tiếng Anh từ Backend lên màn hình tiếng Việt, `CasesPage.tsx` ánh xạ mã HTTP (`400`, `403`, `404`, `409`, `422`, `502`, `504`) qua hàm `resolveGenerationErrorKey` sang chuỗi dịch đúng ngôn ngữ hiện tại (`VI` hoặc `EN`), giữ nguyên danh sách case và không điều hướng sang `CaseReviewPage`.
