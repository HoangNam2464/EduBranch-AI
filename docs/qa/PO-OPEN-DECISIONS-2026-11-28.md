# Hai vấn đề mở chờ Product Owner quyết định (2026-11-28)

> **Quy tắc**: Theo `AGENTS.md` Rule 5 & `.agents/rules/02-agent-operating-policy.md` §5, chỉ ghi nhận nguồn, xung đột và phương án; không tự ý chọn phương án tạm thời.

## 1. `[DECIDED 2026-11-30 — DEC-01 → A]` Sinh Case Study bắt buộc có ít nhất 1 tài liệu nguồn
- **Phạm vi**: `FE-007` (`EBA-35` / `EBA-305`), `BE-015` (`EBA-41` / `EBA-311`), `ai-service` (`BE-012`/`BE-015`), `AiStudioPage.tsx`, `POST /api/v1/cases/generate`, `POST /internal/v1/generation/generate-case`.
- **Quyết định PO (2026-11-30)**: Chốt **Phương án (A) — Bắt buộc có ít nhất 1 tài liệu nguồn**.
  - Giảng viên chỉ được sinh Case khi đã chọn `>= 1` tài liệu thuộc khóa học, ở trạng thái `COMPLETED` và có `document_chunks` để truy xuất; backend phải xác minh trực tiếp trong CSDL (không chỉ kiểm tra độ dài mảng `materialIds`).
  - Fail closed nếu tài liệu chưa xử lý xong, không có chunks, hoặc retrieval thất bại / không tìm thấy nội dung đủ liên quan; dừng sinh case và báo rõ lỗi.
  - Gemini chỉ dùng nội dung nội bộ trong `<sources>` từ CSDL; cấm Google Search, Web Grounding, kiến thức ngoài và suy diễn dữ kiện khi thiếu căn cứ.
  - Copy Figma `07.5–07.7` cần cập nhật bỏ `"(nếu có tài liệu nguồn)"` và hiển thị yêu cầu chọn tối thiểu 1 tài liệu (chỉ chỉnh Figma khi có lệnh PO).

## 2. `BE-009` (`EBA-22` / `EBA-212`) — Kích thước chunk & đơn vị đếm (`[OPEN PO DECISION — DEC-03]`)
- **Phạm vi**: `ai-service/app/ingestion/chunker.py`, `ai-service/requirements.txt`, `docs/03_TASK-DETAILS.md`, `docs/ai/RAG-PIPELINE.md`, `.agents/rules/feature-rag.md`.
- **Xung đột**:
  - `docs/03_TASK-DETAILS.md` (`BE-009` AC-1): `500–1000 tokens`, overlap `100 tokens`.
  - `docs/ai/RAG-PIPELINE.md` & `.agents/rules/feature-rag.md`: `512 tokens`, overlap `64`.
  - `ai-service/app/ingestion/chunker.py:34-41`: `800` **ký tự**, overlap `100` ký tự (`use_tokens=False`), và `tiktoken` chưa có trong `requirements.txt` (thêm dependency mới cần ADR + PO duyệt theo `FEATURE-DELIVERY-WORKFLOW.md §4.3`).
- **Phương án cho PO**:
  - **(A)** Giữ tách theo ký tự `800 / 100` và cập nhật lại AC/tài liệu.
  - **(B)** Chuyển sang đếm token `512 / 64` + lập ADR thêm `tiktoken`.
  - **(C)** Chuyển sang đếm token `500–1000 / 100` + lập ADR thêm `tiktoken`.
