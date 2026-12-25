# Quality Gate 4 (`QG4`) & L10N Approval Dossier — `BLOCK 02 / Spec 020` (`020-rag-chunks-and-ai-review-study`)

> - **Nhánh ứng viên**: `feature/rag-chunks-and-ai-review-study` (tách từ `develop` @ `fa781014e38e4ce3dcdabaff9a9d66069d7b5068`)
> - **Worktree thực thi**: `D:/CAPSTONE_2026/EduBranch-AI-full-audit`
> - **Canonical Candidate SHA-256 (`68` đường dẫn allowlist)**:
>   - Trước khi duyệt L10N (`QG2-R2`): `e1cfd25175cb9a2e5766f44485e6282eabb481a74524bd8999b63d2321f796c8`
>   - **Cuối cùng sau khi áp dụng 5 hiệu chỉnh tiếng Anh của PO & duyệt `APPROVED` (`QG4 Final`)**: **`5ad3ecd076c7bfdbcc3e1110d86293eebad35f1a32539eac2758d167f5192ada`** (`qg4-final-allowlist-sha256-manifest.txt`)
> - **Phân loại QA giao diện (`Addendum §1, §2`)**: **`Agent Autonomous Browser QA (QG3): PASS`** *(kiểm thử tự động bằng trình duyệt Chrome thật do agent thực hiện — **KHÔNG** ghi nhận là `Human UAT` hay `PO trực tiếp nghiệm thu`)*
> - **Trạng thái cổng hiện tại**: **`QG1-R2 PASS` · `QG2-R2 PASS (24/24 CHK)` · `QG3 Agent Browser QA PASS` (gồm tái kiểm `5/5` khóa EN & `0px` overflow) · `QG4 PASS WITH CONDITIONS (PO Approved 2026-12-06)` · `l10n --release` `2,149/2,149 APPROVED` (`exit 0`)**

---

## 1. Tóm tắt Kết quả Kiểm chứng Toàn diện (`QG1` → `QG3`)

| Cổng Chất lượng | Kết quả | Bằng chứng Xác thực |
|---|---|---|
| **`QG1-R2` (Developer & Cold-DB Integration)** | **PASS (`9/9` checks `exit 0`)** | `l10n --strict` `0` errors; Backend `lint`/`build` (`dist/main.js` verified), Unit `42/42` (`525/525`), Cold-DB PG16 E2E `18/18` (`438/438`, gồm `V1..V10` backfill + HNSW); AI `pytest` PG16+MinIO `816 passed, 0 failed, 3 QA_LIVE skipped` (`87%` cov); Frontend `lint` `0`, Unit `102/102` (`382/382`), `build` `0`. Logs: `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-020-2026-12-06/qg1-r2/`. |
| **`QG2-R2` (Independent Review — `dd534a37`)** | **PASS (`24/24` `CHK` `[x]`)** | Xác nhận khớp 1-1 `68/68` đường dẫn allowlist & mã băm `e1cfd251...`; đóng sạch `8/8` findings vòng 1 (`F-QG2-01`..`F-QG2-08`); chứng minh live `gemini-3.5-flash` hoàn thành ngay lượt 1 cho cả `REVIEW_STUDY` (`18.125s`) lẫn `BRANCHING_STUDY` (`23.078s`); kiểm chứng wire-contract OpenAI `768d` + `json_object` + hybrid `EMBEDDING_PROVIDER=gemini` + `LLM_PROVIDER=openai`. Báo cáo: `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-020-2026-12-06/qg2-r2/qg2-r2-independent-review-report.md`. |
| **`QG3` (Agent Autonomous Browser QA — `9d1be0af`)** | **PASS (`0` JS errors, `0` `5xx` / `226` reqs)** | Trên Chrome thật (`http://127.0.0.1:55175`): tải tệp PDF 8 trang (`20` đoạn trích, max `596 <= 600` tokens) & DOCX (`16` đoạn trích, `Số trang = —`); kiểm chứng màn `02.7` (tìm kiếm từ khóa, phân trang Trang 1/2, `VI/EN`, `1024/1280/1440/1920px` `overflowPx = 0`, `403` `states.forbidden` với SV & Giảng viên thứ 2); sinh `AI Review Study` (`Option B`, `ac23023b-...`, `19.2s`) bằng Gemini thật -> sửa -> `F5` -> duyệt 4 bước lên `PUBLISHED`; regression `Option C` (Manual) & `Option A` (Live Gemini `Branching Study` `4dbef2c7-...`, `5` nút -> `PUBLISHED`); Sinh viên nộp bài `Review Study` + 2 vòng Phản biện AI Socratic (`0` chấm điểm) + đi cây `Branching Study` 3 pha + `F5`; Admin `10.9` ghi nhận `Lượt sinh case AI = 2`. Ảnh chụp: `D:/CAPSTONE_2026/EduBranch-AI-evidence/spec-020-2026-12-06/browser-qg3/screenshots/` (`18` PNG). |
| **Post-Restart PostgreSQL Idempotency Proof** | **PASS** | Khởi động lại cả `qg3_backend` và `qg3_ai_service`, phát lại đúng khóa `studio-f810ff32-f285-434d-bf5b-90531fbb699d` từ phiên Chrome trả về đúng `ac23023b-b57c-4d47-87e9-8aed6077749d` sau `85.5 ms` (`cases_before = cases_after = 6`, `0` lệnh gọi LLM mới), và trả `409 IDEMPOTENCY_PARAMETER_MISMATCH` khi đổi `topicHint`. Log: `post-restart-idempotency-proof.log`. |

---

## 2. Các Hạng mục Tồn đọng Ngoài Phạm vi / Thiếu Khóa Bên ngoài (Ghi nhận Trung thực — Không Tự Tuyên bố `Live PASS`)

1. **OpenAI Cloud Live Fallback (`BLOCKED-ON-OPENAI-API-KEY`)**:
   - Biến `OPENAI_API_KEY` trong `.env` hiện chứa chuỗi token `AQ.A...` của Google thay vì khóa `sk-...` của OpenAI (`HTTP 401 invalid_request_error: Incorrect API key provided`).
   - Đã xác minh đầy đủ hợp đồng giao thức HTTP (`dimensions=768`, `response_format={"type":"json_object"}`, `0` tham số `json_mode` rò rỉ, và chế độ lai `EMBEDDING_PROVIDER=gemini` + `LLM_PROVIDER=openai`) qua máy chủ HTTP đối chứng cục bộ tại `qg2/05c-openai-wire-hybrid-and-finding3-qg2.log`. Kiểm thử gọi đám mây OpenAI thật giữ trạng thái **`BLOCKED` (chờ PO cấp khóa `sk-...` nếu cần nghiệm thu đám mây OpenAI)**.
2. **Kết nối Figma MCP (`Q7` — `BLOCKED-ON-FIGMA-AUTH`)**:
   - Đã giữ nguyên cấu trúc bố cục Figma đã duyệt trên `RagSourceInspectorPage.tsx` (`02.7`) và `AiStudioPage.tsx` (`03.1` / `07.6–07.7`) và đo trực tiếp trên Chrome thật (`1024/1280/1440/1920px`, `overflowPx = 0`). Đối chiếu trực tiếp qua công cụ Figma MCP chờ PO đăng nhập lại plugin Figma (`Q7`).
3. **Quan sát Giao diện Phụ & Bài test Ngoài Allowlist (`OPEN` trong Master Register)**:
   - `UI-CR-01` (`Non-blocking`, màn `03.4` / `03.7`): Thẻ cột phải *"Đoạn nguồn được trích"* hiện hiển thị trạng thái chưa có dữ liệu do bảng `cases` chưa lưu danh sách `source_chunk_ids` khi trả `GET /cases/:id` (ghi nhận vào `06-MASTER-COMPLETION-REGISTER.md` để xem xét ở `Spec 024 / 026`).
   - `F-QG2-09` (`ai-service/tests/test_generation/test_live_flow2.py`): Nằm ngoài allowlist `Spec 020`, giữ nguyên trạng thái `OPEN` trong nhóm `3` bài kiểm thử `QA_LIVE` LLM cho `BLOCK 05 / Spec 026`.

---

## 3. Bảng 33 Khóa Tiếng Anh Mới (`PROPOSED`) Trình PO Phê duyệt Sang `APPROVED` (`AGENTS.md Rule 6 & 12`)

Ngay khi PO xác nhận phê duyệt bảng copy tiếng Anh dưới đây, hệ thống sẽ cập nhật trạng thái `PROPOSED → APPROVED` trong `docs/l10n/shared-copy-review.md` và chạy `node scripts/l10n-approval-check.mjs --release` (`exit 0`) trước khi tạo commit và mở PR về `develop`:

| # | Khóa i18n (`en.json`) | Bản gốc Tiếng Việt (`vi.json`) | Bản Tiếng Anh Đề xuất (`PROPOSED`) |
|---:|---|---|---|
| 1 | `g3.generation.failedEmbeddingMismatch` | Tài liệu nguồn được lập chỉ mục bằng mô hình vector khác với cấu hình hiện tại. Vui lòng tải lại tài liệu để lập chỉ mục lại. | Selected materials were indexed with a different embedding model than the active configuration. Re-upload the materials to re-index them. |
| 2 | `g3.generation.failedAlreadyInProgress` | Yêu cầu sinh case này đang được xử lý. Vui lòng đợi trong giây lát. | This case generation request is already in progress. Please wait a moment. |
| 3 | `g3.generation.failedIdempotencyConflict` | Khóa chống trùng lặp đã được dùng cho cấu hình khác. Hãy thử bấm sinh lại bản nháp. | The idempotency key was already used with different settings. Please try generating the draft again. |
| 4 | `g3.studio.noteReview` | Lưu ý: AI sẽ tổng hợp bối cảnh tình huống và câu hỏi phân tích mở từ tài liệu nguồn đã chọn (không chấm điểm, không sinh lời giải mẫu). | Note: AI synthesizes the case context and open-ended analytical questions from your selected materials (no grading or sample solutions). |
| 5 | `g3.studio.after2Review` | Tổng hợp bối cảnh học thuật, dữ kiện và vấn đề mở cần phân tích | Synthesizes the academic context, relevant facts, and an open-ended problem for analysis. |
| 6 | `g3.studio.after3Review` | Kiểm tra trích dẫn nguồn tài liệu và quy tắc không sinh lời giải mẫu hay thang điểm | Verifies source citations and ensures that no sample solutions or grading rubrics are generated. |
| 7 | `ragInspector.metrics.chunksTokensHint` | ~{{tokens}} token · sẵn sàng để AI trích dẫn | ~{{tokens}} tokens · ready for AI citations |
| 8 | `ragInspector.metrics.pagesCountHint` | Trích xuất từ tệp PDF có đánh số trang | Extracted from a paginated PDF document. |
| 9 | `ragInspector.metrics.pagesDocxHint` | Tệp DOCX không cố định số trang | DOCX files do not have fixed page numbers |
| 10 | `ragInspector.metrics.pagesPendingHint` | Hiển thị sau khi lập chỉ mục PDF hoàn tất | Available once PDF indexing finishes |
| 11 | `ragInspector.chunks.loading` | Đang tải danh sách đoạn trích… | Loading indexed chunks… |
| 12 | `ragInspector.chunks.errorTitle` | Không tải được danh sách đoạn trích | Couldn't load the indexed chunks |
| 13 | `ragInspector.chunks.processingTitle` | Tài liệu đang chờ lập chỉ mục | Material is awaiting indexing |
| 14 | `ragInspector.chunks.processingDescription` | Các đoạn trích sẽ hiển thị tại đây ngay khi quá trình tách đoạn và tạo vector hoàn tất. | Indexed chunks will appear here as soon as chunking and vector embedding complete. |
| 15 | `ragInspector.chunks.failedTitle` | Lập chỉ mục không thành công | Indexing failed |
| 16 | `ragInspector.chunks.failedDescription` | Tài liệu chưa có đoạn trích nào. Kiểm tra chi tiết lỗi ở cột bên phải và tải lại tệp hợp lệ. | No chunks were indexed for this file. Check the error details on the right and upload a valid file. |
| 17 | `ragInspector.chunks.emptyTitle` | Chưa có đoạn trích nào được lưu | No indexed chunks found |
| 18 | `ragInspector.chunks.emptyDescription` | Tài liệu không có nội dung văn bản trích xuất được để AI lập chỉ mục. | No extractable text chunks were stored for this material. |
| 19 | `ragInspector.chunks.searchLabel` | Tìm trong đoạn trích | Search chunks |
| 20 | `ragInspector.chunks.searchPlaceholder` | Tìm từ khóa trong đoạn trích… | Search for keywords in chunks… |
| 21 | `ragInspector.chunks.indexBadge` | #{{index}} | #{{index}} |
| 22 | `ragInspector.chunks.pageBadge` | Trang {{page}} | Page {{page}} |
| 23 | `ragInspector.chunks.tokenBadge` | ~{{count}} token | ~{{count}} tokens |
| 24 | `ragInspector.chunks.showing` | Hiển thị | Showing |
| 25 | `ragInspector.chunks.ofTotal` | trên {{count}} đoạn trích | of {{count}} chunks |
| 26 | `ragInspector.chunks.pageSize` | Số đoạn mỗi trang | Chunks per page |
| 27 | `ragInspector.chunks.pagination` | Phân trang đoạn trích | Chunk pagination |
| 28 | `ragInspector.chunks.previous` | Trang trước | Previous page |
| 29 | `ragInspector.chunks.next` | Trang sau | Next page |
| 30 | `ragInspector.chunks.page` | Trang {{page}} | Page {{page}} |
| 31 | `ragInspector.info.totalTokens` | Tổng số token | Total tokens |
| 32 | `ragInspector.info.tokensValue` | ~{{count}} token | ~{{count}} tokens |
| 33 | `ragInspector.info.embeddingModel` | Mô hình vector | Embedding model |
