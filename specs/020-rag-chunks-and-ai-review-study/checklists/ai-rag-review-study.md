# Reviewer Requirements Quality Checklist: AI, RAG Chunks & Review Study Generation (`SLICE-02 / Spec 020`)

**Purpose**: Kiểm định tính đầy đủ, rõ ràng, nhất quán và khả năng đo kiểm của bộ đặc tả yêu cầu & kế hoạch thiết kế `Spec 020` (dành cho `Independent Reviewer` / `PO` tại `QG2`–`QG4` — giữ nguyên `[ ]` khi bàn giao `G4/G6`).

**Created**: `2026-12-06`

**Feature**: [spec.md](../spec.md) · [plan.md](../plan.md) · [data-model.md](../data-model.md) · [rag-and-review-generation-contracts.md](../contracts/rag-and-review-generation-contracts.md)

## Requirement Completeness

- [x] CHK001 — Đặc tả `FR-001` và `FR-003` đã quy định đầy đủ cả hai nhánh khởi tạo `REVIEW_STUDY` (sinh bằng AI ở `OptionCard B` và tạo thủ công ở `OptionCard C`) cùng trạng thái khởi tạo bắt buộc `DRAFT` chưa? `[Completeness, Spec §FR-001, §FR-003]`
- [x] CHK002 — Đặc tả `FR-004` và hợp đồng `GET /api/v1/materials/:id/chunks` đã định nghĩa đầy đủ cấu trúc dữ liệu trả về cho cả trường hợp PDF có số trang, DOCX không có số trang (`pageNumber: null`), và tài liệu `PENDING`/`PROCESSING`/`FAILED` có `0` đoạn trích chưa? `[Completeness, Spec §FR-004, Contract §1]`
- [x] CHK003 — Bảng `case_generation_requests` trong `data-model.md` đã xác định đầy đủ toàn bộ các trạng thái vòng đời (`IN_PROGRESS`, `COMPLETED`, `FAILED`), khóa ngoại, khóa duy nhất và thời điểm hết hạn (`expires_at`) chưa? `[Completeness, Data-Model §1]`
- [x] CHK004 — Màn hình `02.7` (`FR-005`) đã được quy định đầy đủ các trạng thái giao diện bắt buộc theo `R01` (`loading`, `empty`/`processing`/`failed`, `populated` có tìm kiếm/phân trang, `error` có nút thử lại, `403` từ chối truy cập) chưa? `[Completeness, Spec §FR-005]`

## Requirement Clarity & Pedagogical Guardrails

- [x] CHK005 — Rào chắn sư phạm trong `FR-002` đã định nghĩa rõ tiêu chí từ chối kết quả LLM nếu `context_text` hoặc `problem_text` chứa bài giải mẫu viết hộ sinh viên hoặc điểm số/xếp loại (`Zero AI Grading`) chưa? `[Clarity, Spec §FR-002, Research §R1]`
- [x] CHK006 — Quy tắc kiểm soát quyền truy cập đoạn trích RAG (`B4` / `BE-PROP-1`) đã nêu rõ không mơ hồ việc chặn cả Sinh viên đã ghi danh, Quản trị viên và Giảng viên không sở hữu khóa học với HTTP `403` chưa? `[Clarity, Spec §FR-004]`
- [x] CHK007 — Hành vi xử lý khi cùng một `idempotencyKey` được gửi lại với bộ tham số khác (`request_fingerprint` lệch) hoặc khi tiến trình trước bị treo quá hạn (`> 90s`) đã được quy định tường minh không suy diễn chưa? `[Clarity, Spec §FR-006, Research §R3]`
- [x] CHK008 — Khái niệm *"bộ đếm token phù hợp với model"* trong `FR-008` đã được làm rõ cơ chế tính toán tất định cho cả họ OpenAI (`tiktoken`) lẫn họ Gemini (`600` tokens / `100` overlap) mà không gây nghẽn mạng khi nạp tài liệu lớn chưa? `[Clarity, Spec §FR-008, Research §R5]`

## Cross-Tier Consistency & Mathematical Soundness

- [x] CHK009 — Bậc thang thời gian chờ trong `FR-007` (`FE 90s > BE 65s > AI tổng ngân sách <= 45s` cho sinh Case; `FE 40s > BE 30s > AI 22s` cho Phản biện AI; `FE 75s > BE 60s > AI 50s` cho Nạp tài liệu) có đồng nhất 100% giữa `spec.md`, `research.md`, `contracts/` và `ADR-003 §2.1` không? `[Consistency, Spec §FR-007, Contract §4]`
- [x] CHK010 — Toán học ngân sách thời gian retry trong `CaseGenerator` (`monotonic deadline <= 45s` tổng cộng thay vì `3 × 45s = 135s`) có đảm bảo tầng AI luôn kết thúc trước ngưỡng `65s` của Backend Gateway không? `[Consistency, Research §R4]`
- [x] CHK011 — Thiết kế cột `document_chunks.embedding_model` và điều kiện lọc `WHERE dc.embedding_model = $active_model` (`FR-010`) có ngăn chặn triệt để nguy cơ so sánh cosine chéo giữa vector `gemini-embedding-001` (`768d`) và `text-embedding-3-small` (`768d`) không? `[Consistency, Spec §FR-010, Research §R6]`
- [x] CHK012 — Chế độ chuyển riêng `LLM_PROVIDER=openai` trong khi giữ `EMBEDDING_PROVIDER=gemini` có tương thích liền mạch với kho vector hiện có trên `document_chunks` mà không đòi hỏi lập chỉ mục lại không? `[Consistency, Research §R6, Contract §4]`
- [x] CHK013 — Các tệp quy chuẩn `.agents/rules/feature-review-study.md` và `.agents/rules/feature-rag.md` có được đưa vào danh sách cập nhật đồng bộ của `plan.md` để không mâu thuẫn với `OPT-D C7` và `T2` không? `[Consistency, Plan Allowlist]`

## Acceptance Criteria Measurability & Negative Coverage

- [x] CHK014 — Toàn bộ 6 tiêu chí thành công (`SC-001`..`SC-006`) có thể đo kiểm khách quan bằng kiểm thử tự động và thao tác trên trình duyệt thật không? `[Measurability, Spec §Success Criteria]`
- [x] CHK015 — Kịch bản kiểm thử âm tính cho `POST /api/v1/cases/generate` với `learningMode = "REVIEW_STUDY"` đã bao phủ đầy đủ tài liệu rỗng (`400`), không sở hữu khóa học (`403`), tài liệu `FAILED`/`PROCESSING` (`409`), thiếu ngữ cảnh / lệch `embedding_model` (`422`) và quá hạn (`504`) chưa? `[Coverage, Contract §2]`
- [x] CHK016 — Kịch bản kiểm thử của `OpenAIProvider` (`FR-009`) đã kiểm chứng trực tiếp cả `dimensions=768` lẫn ánh xạ `json_mode=True -> response_format={"type": "json_object"}` (không đẩy khóa lạ vào SDK) chưa? `[Coverage, Spec §FR-009]`
- [x] CHK017 — Kịch bản kiểm thử của `GeminiProvider` (`FR-011`) đã xác minh sự tách biệt giữa `task_type="retrieval_document"` khi lập chỉ mục và `task_type="retrieval_query"` khi truy vấn chưa? `[Coverage, Spec §FR-011]`
- [x] CHK018 — Kịch bản kiểm thử migration `V10` đã xác minh tính an toàn với dữ liệu `document_chunks` sẵn có từ `V1..V9` (gán mặc định `'gemini-embedding-001'` và điền ước lượng `token_count` không âm, không làm hỏng chỉ mục HNSW) chưa? `[Coverage, Data-Model §2–§3]`

## Edge Cases, Security, L10N & Scope Boundaries

- [x] CHK019 — Mọi tương tác của trình duyệt cho cả `02.7` lẫn AI Studio `Review Study` có đi qua duy nhất `/api/v1/*` của Backend Gateway và bảo toàn tuyệt đối cô lập mạng nội bộ cho `/internal/v1/*` (`FND §3`) không? `[Security, Plan Constitution Check]`
- [x] CHK020 — Yêu cầu song ngữ (`AGENTS.md Rule 12`) trên màn `02.7` và `AiStudioPage` đã tuân thủ quy trình đăng ký khóa mới ở trạng thái `PROPOSED` trong `shared-copy-review.md` (không tự ý đánh dấu `APPROVED` thay PO) chưa? `[Governance, Spec §FR-012, Contract §5]`
- [x] CHK021 — Hạng mục dọn dẹp `AI-A07` đã liệt kê chính xác việc xóa `DebateAssistantException` (thuật ngữ cấm `FND §1.2`), xóa thư mục trống `ai-service/app/evaluation/` và gỡ các gói Python không dùng mà vẫn giữ `langchain-text-splitters` cần thiết chưa? `[Clarity, Research §R6.5]`
- [x] CHK022 — Tài liệu `ADR-003` đã chỉ đánh dấu phê duyệt cho các phần thuộc `Spec 020` (`§2.1`, `§2.2`, phần `AI Review Study` của `§2.3`) và giữ nguyên nhãn `PROPOSED` cho toàn bộ các phần thuộc `Spec 021–025` chưa? `[Governance, ADR-003]`
- [x] CHK023 — Danh sách tệp cho phép chỉnh sửa trong `plan.md` có khớp 1-1 với các tệp được giao trong `tasks.md` (`T001`–`T032`) và không lấn sang phạm vi của `Spec 021–026` không? `[Scope Boundary, Plan vs Tasks]`
- [x] CHK024 — Kịch bản nghiệm thu `Browser First Acceptance` (`QG3`) trong `quickstart.md` đã yêu cầu kiểm tra đầy đủ luồng đăng nhập thật, tải/xem đoạn trích `02.7`, sinh `Review Study` bằng AI qua 3 bước, chuyển ngữ `VI/EN`, khung nhìn `1440px`/`1024px` và độ bền dữ liệu sau reload chưa? `[Acceptance Readiness, Quickstart]`
