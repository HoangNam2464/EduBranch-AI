# Research & Technical Reconciliation: RCV-01 (`014-grounded-generation`)

**Baseline**: `origin/develop` tại `6b0076856071c57af0073cc058c8199e1c23af40` (`2026-12-01`, worktree sạch `D:/CAPSTONE_2026/EduBranch-AI-rcv01-reanalyze`).
**Scope**: Đối chiếu mã nguồn `6b007685` (sau khi merge `#107` L10N, `#108` RCV-03, `#109` RCV-02) với chuỗi commit ứng viên `908df48` → `e9dc9a6` → `d322d9a` (AI), `2e38554` / `bbb1ada` / `db37599` (BE PR #102), và `bc371ac` (FE). Không thêm thư viện, không đổi tech stack hay model pin.

---

## 1. Disposition chi tiết đóng góp của Nguyễn Đức Anh (`908df48` & `e9dc9a6`) và chuỗi ứng viên

| Commit / Author | Files gốc | Kết luận đối chiếu với `develop` `6b007685` | Hành động bảo toàn trong RCV-01 |
|---|---|---|---|
| **`908df48e45daae6ff23349122c15f3ac9d7861bb`** — `Nguyen Duc Anh <EMAIL_GITHUB_CUA_BAN>` (`2026-11-29`, `fix(ai-service): fail closed without RAG evidence [BE-012]`) | `exceptions.py`, `router.py`, `case_generator.py`, `test_case_generator.py`, `test_generation_api.py`, `RAG-GEMINI-ARCHITECTURE-AUDIT.md` | - `exceptions.py` (+3 lỗi typed) & `router.py` (`422` / `503` sanitized): **tương thích 100%**, selective-port nguyên vẹn.<br>- `case_generator.py`: phần chặn lỗi retrieval, chặn `0` chunks và gỡ bỏ 42 dòng `generate_case_mock_mode` **còn nguyên giá trị**; riêng guardrail #7 (`"Hypothetical pedagogical dilemmas may be created..."`) đã được thay bằng bản chặt hơn của `d322d9a` theo `DEC-01 → A`, và dòng `241`, `271`, `389–394` trên `6b007685` thuộc **Terminal A (`RCV-02`)** bắt buộc giữ nguyên.<br>- `test_generation_api.py` dòng 202 có `"next_node_index": None` (trước Terminal A) → **sẽ lỗi `502` trên `6b007685`**, cần sửa thành `"next_node_index": 1`. | Selective-port hunks; sửa duy nhất fixture `next_node_index: 1` cho khớp Terminal A; bảo toàn attribution trong `record.md`, `MEMBER-CONTRIBUTION-EVIDENCE.md`, `RAG-GEMINI-ARCHITECTURE-AUDIT.md` và commit trailer. |
| **`e9dc9a60b54614b11f9e3caad2f2c4eac1e05fac`** — `Nguyen Duc Anh <EMAIL_GITHUB_CUA_BAN>` (`2026-11-29`, `docs(qa): record RAG audit delivery status`) | `docs/qa/RAG-GEMINI-ARCHITECTURE-AUDIT.md` | Báo cáo kiến trúc RAG/Gemini xác thực hiện trạng pipeline. Có 2 mục lịch sử đã được PO chốt sau thời điểm viết (`DEC-01` nay là `A`, `nextNodeId = null` nay là `Terminal A`) và 1 đường dẫn máy cá nhân ở lệnh mẫu. | Đưa `docs/qa/RAG-GEMINI-ARCHITECTURE-AUDIT.md` vào allowlist Docs, giữ nguyên nội dung gốc của Nguyễn Đức Anh dưới banner `HISTORICAL SNAPSHOT` nêu rõ các quyết định PO ngày `2026-11-30`/`2026-12-01`. |
| **`d322d9a36665b26db0bec698b67a9a7319f7dc30`** — `HoangNam2464` (`2026-11-30`, `[BE-012][BE-015]`) | `config.py`, `case_generator.py`, `retriever.py`, 4 file tests | Bổ sung `rag_min_similarity: float = 0.0`, điều kiện SQL `EXISTS (... tm.processing_status = 'COMPLETED')` trong `VectorRetriever`, prompt cấm kiến thức ngoài / Google Search / Web Grounding, và unit test khẳng định `GenerativeModel` không gắn `tools`/`tool_config`. | Selective-port nguyên vẹn lên trên nền `908df48` + `6b007685` (giữ nguyên các dòng Terminal A của `6b007685`). |
| **`2e38554` + `db37599`** (trên PR #102) — `HoangNam2464` (`[BE-015]`) | `GenerateCaseDto` (+spec), `case.controller.ts`, `case.service.ts` (+specs), `ai-client.service.ts` (+spec), 3 E2E specs, docs | - `2e38554` (`GenerateCaseDto` + UUID test fixes) và `db37599` (SQL readiness `400`/`409`/`422` + `AiClientService` `422` sanitized mapping + `resolveTimeoutMs`) khớp hoàn toàn `DEC-01 → A`.<br>- Riêng commit giữa `bbb1ada` thêm in-process `generationCache`/`generationInFlight` tại `CaseService` thuộc vùng **`DEC-02`** đang `OPEN` trong `OPEN-DECISIONS.md` (và test của `bbb1ada` có fixture `next_node_index: null` / singleton trái Terminal A). | Mặc định chỉ port `2e38554` + `db37599` (cộng lọc `btrim(dc.chunk_text) <> ''` và kiểm tra `source_chunks.length > 0` tại Gateway), giữ nguyên `findGeneratedTreeViolation` của RCV-02 và sửa dòng 615 của `case-lifecycle-http` sang `[readyMaterialId]`. Để PO xác nhận nếu muốn gộp cả `bbb1ada` tại G7. |
| **`bc371ac19eeca2183d87d59ddf7371401969c7d2`** — `HoangNam2464` (`[FE-007]`, scope của Hướng Nguyễn) | `aiStudioValidation.ts`, `AiStudioPage.tsx` (+spec), `CasesPage.tsx`, `package.json`, `vi.json`, `en.json`, `shared-copy-review.md` | - Logic `isMaterialReady` (`COMPLETED && chunkCount > 0`) & `canAdvanceStudioStep` là chuẩn xác.<br>- **3 điểm phải điều chỉnh trên `6b007685`**: (1) Không ghi đè `package.json` làm mất `useStudentCase.spec.ts` của RCV-03; (2) Không ghi đè `g3.studio.after1` đã được PO `APPROVED` trong PR #107; (3) Trên `CasesPage.tsx` (`03.3`), không hiển thị chuỗi `message` tiếng Anh thô từ Backend khi giao diện đang ở Tiếng Việt (`AGENTS.md` Rule 12) — phải ánh xạ mã HTTP `400/409/422/502/504` sang key i18n đơn ngữ. | Selective-port + mở rộng `resolveGenerationErrorKey` cho `CasesPage.tsx` (chỉ hunk 5 dòng trong `catch`); trình PO chọn `L10N-A` (duyệt 6 key mới) hoặc `L10N-B` (tái dùng key đã duyệt). |

---

## 2. Phân tích `DEC-03` (Chunking `BE-009 / EBA-22`) — Chứng minh không chặn RCV-01

1. **Bằng chứng xung đột nguồn hiện tại (`OPEN PO DECISION`)**:
   - Jira `EBA-22` / `docs/03_TASK-DETAILS.md` (`BE-009` AC-1): `500–1000 tokens`, overlap `100 tokens`.
   - `docs/ai/RAG-PIPELINE.md` & `.agents/rules/feature-rag.md`: `512 tokens`, overlap `64`.
   - `ai-service/app/ingestion/chunker.py:34–54`: `DEFAULT_CHUNK_SIZE = 800`, `DEFAULT_CHUNK_OVERLAP = 100` **ký tự** (`use_tokens = False`, `length_function = len`); `docker-compose.yml` đặt `RAG_CHUNK_SIZE=512`, `RAG_CHUNK_OVERLAP=64` (vẫn đếm ký tự); `tiktoken` chưa có trong `ai-service/requirements.txt` (thêm thư viện mới bắt buộc có ADR + PO duyệt theo `FEATURE-DELIVERY-WORKFLOW.md §4.3`).
2. **Tại sao `DEC-03` hoàn toàn tách rời và không vi phạm grounding của RCV-01**:
   - **Không giao cắt tập tin (0 shared files)**: `DEC-03` chỉ thuộc Phase A Ingestion (`ai-service/app/ingestion/chunker.py`, `test_chunker.py`, `requirements.txt`, `RAG-PIPELINE.md`, `feature-rag.md`). RCV-01 chỉ sửa Phase B Selection, Readiness, Retrieval & Generation.
   - **Bất biến lược đồ & không gian vector**: Dù tách theo ký tự hay token, bảng `document_chunks` đều lưu cùng cấu trúc (`id`, `course_id`, `material_id`, `chunk_index`, `chunk_text`, `embedding vector(768)` sinh bởi `gemini-embedding-001` 768 chiều).
   - **Bất biến hợp đồng grounding**: Tính chặt chẽ của RCV-01 dựa trên (i) xác thực quyền sở hữu khóa học & trạng thái `COMPLETED`, (ii) tồn tại `document_chunks` không rỗng của đúng tài liệu đã chọn, (iii) lọc cô lập `course_id` + `material_id` trong SQL, (iv) đóng gói `<sources>` đã khử thẻ giả mạo, (v) `source_chunks` không rỗng, và (vi) fail-closed khi thiếu căn cứ. Không điều kiện nào trong 6 điều kiện này phụ thuộc vào đơn vị chia chunk là ký tự hay token.
   - **Áp dụng Open-Decision Rule (`02-agent-operating-policy.md §5`)**: Giữ `BE-009 / EBA-22` ở trạng thái `BLOCKED-ON-DEC-03`, tuyệt đối không tự chọn `800/100` hay `512/64` thay PO, và tiếp tục triển khai trọn vẹn RCV-01 sau khi có G7.

---

## 3. Kiểm tra 11 Shared Files với RCV-02 (`PR #109` `6b007685`) và không hồi quy RCV-03 (`PR #108` `64bfd37d`)

- Toàn bộ `11/11` shared files nêu tại `RCV01-DEPENDENCY-HANDOFF.md` đã có mặt ổn định trên `origin/develop` `6b007685` (băm SHA256 ghi nhận tại `record.md`).
- **5 bẫy tích hợp (Integration Traps) đã được nhận diện và khóa chặt trong `plan.md` / `tasks.md`**:
  1. Không copy đè `case_generator.py` từ `d322d9a` (bảo toàn dòng `241`, `271`, `389–394` của Terminal A).
  2. Sửa `"next_node_index": None` → `1` ở `test_generation_api.py` của `908df48`.
  3. Không copy đè `case.service.ts` từ `db37599` (bảo toàn `findGeneratedTreeViolation`, `findPublishedTreeViolation` khóa `FOR UPDATE`, và `getCasesByCourse` kiểm tra `course_enrollments` của RCV-03).
  4. Cập nhật dòng `615` của `backend/test/case-lifecycle-http.integration.e2e-spec.ts` (test Terminal A mới của RCV-02 đang truyền `materialIds: [randomUUID()]`) sang `materialIds: [readyMaterialId]` và gắn `source_chunks: [readyChunkId]` vào helper `aiReturns`.
  5. Chỉ nối thêm `src/pages/cases/AiStudioPage.spec.ts` vào cuối lệnh `"test"` trong `frontend/package.json` (bảo toàn `useStudentCase.spec.ts` của RCV-03) và giữ nguyên `g3.studio.after1` / `g3.generation.stepRetrieveNone` của PR #107.
