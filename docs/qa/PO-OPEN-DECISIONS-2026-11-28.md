# Hai vấn đề mở chờ Product Owner quyết định (2026-11-28)

> **Quy tắc**: Theo `AGENTS.md` Rule 5 & `.agents/rules/02-agent-operating-policy.md` §5, chỉ ghi nhận nguồn, xung đột và phương án; không tự ý chọn phương án tạm thời.

## 1. Sinh Case Study khi không chọn tài liệu nguồn — `[DECIDED → A · PO 2026-11-30, xác nhận 2026-12-01]`
- **Phạm vi**: `FE-007` (`EBA-35` / `EBA-305`), `BE-015` (`EBA-41` / `EBA-311`), `BE-012` (`EBA-25`), `AiStudioPage.tsx`, `POST /api/v1/cases/generate`, `POST /internal/v1/generation/generate-case`.
- **Quyết định đã chốt (`DEC-01 → A`)**: PO chốt phương án **(A)** — bắt buộc chọn `>= 1` tài liệu nguồn thuộc khóa học ở trạng thái `COMPLETED` và có `document_chunks` thực tế; AI Service + Backend fail-closed (`400`/`409`/`422`/`502`/`503`/`504`) khi thiếu nguồn, retrieval rỗng/lỗi, hoặc provider không khả dụng; cấm kiến thức ngoài/Google Search và cấm canned fallback. Đang triển khai trong `specs/014-grounded-generation/` (`RCV-01`, nhánh `fix/grounded-generation-rebased`).
- *(Lịch sử xung đột 2026-11-28 được giữ lại để truy nguyên:)*
  - Copy Figma AI Studio cũ hàm ý tài liệu nguồn có thể tùy chọn, trong khi `CaseGenerationRequest.material_ids` và `GenerateCaseDto.materialIds` bắt buộc tối thiểu 1 UUID.

## 2. `BE-009` (`EBA-22` / `EBA-212`) — Kích thước chunk & đơn vị đếm — `[OPEN / BLOCKED-ON-DEC-03]`
- **Phạm vi**: `ai-service/app/ingestion/chunker.py`, `ai-service/requirements.txt`, `docs/03_TASK-DETAILS.md`, `docs/ai/RAG-PIPELINE.md`, `.agents/rules/feature-rag.md`.
- **Xung đột**:
  - `docs/03_TASK-DETAILS.md` (`BE-009` AC-1): `500–1000 tokens`, overlap `100 tokens`.
  - `docs/ai/RAG-PIPELINE.md` & `.agents/rules/feature-rag.md`: `512 tokens`, overlap `64`.
  - `ai-service/app/ingestion/chunker.py:34-41`: `800` **ký tự**, overlap `100` ký tự (`use_tokens=False`), và `tiktoken` chưa có trong `requirements.txt` (thêm dependency mới cần ADR + PO duyệt theo `FEATURE-DELIVERY-WORKFLOW.md §4.3`).
- **Phương án cho PO**:
  - **(A)** Giữ tách theo ký tự `800 / 100` và cập nhật lại AC/tài liệu.
  - **(B)** Chuyển sang đếm token `512 / 64` + lập ADR thêm `tiktoken`.
  - **(C)** Chuyển sang đếm token `500–1000 / 100` + lập ADR thêm `tiktoken`.
