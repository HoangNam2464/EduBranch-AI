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
| **G7 (Approval)** | **AWAITING PO `G7` AUTHORIZATION** | Đã sẵn sàng chuyển ngay cho `slice-implementer` thực thi `T001`–`T029` ngay khi PO cấp `G7`. |

---

## Stage 6 (`/speckit-analyze`) — Báo cáo Đối chiếu Chéo Toàn gói `Spec 020`

### 1. Kết quả 6 Lượt Quét Phát hiện (`Detection Passes` A–F)

| Lượt Kiểm tra | Mức độ | Kết quả Đối chiếu |
|---|---|---|
| **A. Duplication Detection** | **PASS (`0` findings)** | Không có yêu cầu hoặc nhiệm vụ trùng lặp giữa `FR-001`..`FR-012` và `T001`..`T029`. |
| **B. Ambiguity Detection** | **PASS (`0` findings)** | `0` nhãn `[NEEDS CLARIFICATION]` / `TODO` / `TBD`; mọi ngưỡng định lượng (`600/100` tokens, `768` chiều, `90s/65s/45s`, `40s/30s/22s`, `75s/60s/50s`, `90s` stale lock, `24h` TTL) đều cụ thể. |
| **C. Underspecification** | **PASS (`0` findings)** | Cả `54` đường dẫn tệp trong `plan.md` allowlist khớp chính xác 1-1 với các tệp được giao trong `tasks.md` (`T001`–`T029`). |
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
