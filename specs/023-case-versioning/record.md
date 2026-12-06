# BLOCK 04 / SLICE-05 (Spec 023) — Change Record: Case Versioning (`v1, v2...`), `C6` Lineage & Governance Bar

## Discover (`Stage 0`)

- **[DỮ-KIỆN 2026-12-06] Parent Tasks & Findings**:
  - `OPD-007` → thay thế bởi `OPT-D #10` (`D1–D4`): Phiên bản hóa tình huống học tập (`v1, v2...`), bắt buộc nhân bản sang `v2 DRAFT` khi sửa Case đã có sinh viên tham gia, giữ nguyên 4 trạng thái chuẩn, bảo toàn lịch sử `v1` cho sinh viên đang học và đưa sinh viên mới vào `v2`.
  - `OPT-D C6`: Áp dụng 1 bài nộp `Review Study` / sinh viên / `case_group_id` xuyên suốt các phiên bản.
  - `EBA-36, 39, 43, 44` (`FE-008, FE-011, BE-017, BE-018`), `FE-A04` (nút lùi `REVIEWED → DRAFT` trên `CaseGovernanceBar.tsx`), `RUN-04` (`aria-label` nút icon trên `03.4`).

## Gate Log (`G0` → `G6`)

| Gate | Trạng thái | Bằng chứng & Ranh giới |
|---|---|---|
| **G0–G2 (Discover, Specify, Clarify)** | **COMPLETED (`0` Open Questions)** | Đã xuất bản [spec.md](spec.md) (`FR-001`..`FR-005`, `SC-001`..`SC-004`) và [requirements.md](checklists/requirements.md). |
| **G3 (Plan)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [plan.md](plan.md), [data-model.md](data-model.md) (`V12` + hợp đồng REST), [quickstart.md](quickstart.md). |
| **G4–G5 (Checklist & Tasks)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [case-versioning.md](checklists/case-versioning.md) (`4/4 [ ]`) và [tasks.md](tasks.md) (`T001`–`T008` `[ ]`). |
| **G6 (Analyze)** | **PASS (`0` Critical/High/Medium/Low, `0` Open Clarifications)** | Đối chiếu chéo 6 lượt (A–F) xác nhận độ phủ `100%` và khớp allowlist `21` đường dẫn 1-1. |
| **G7 (Approval)** | **AWAITING PO `G7` AUTHORIZATION** | Cần PO cấp `G7` + phê duyệt `ADR-003 §2.6` trước khi viết mã sản phẩm. |

## Stage 6 (`/speckit-analyze`) — Coverage Matrix `Spec 023`

| Yêu cầu & Tiêu chí | Task IDs Ánh xạ | Kiểm chứng Bắt buộc |
|---|---|---|
| `FR-001..002` & `SC-001` (`V12` lineage + deep clone `POST /cases/:id/versions` giữ DAG `Terminal A` & 4 trạng thái) | `T001`, `T002`, `T004`, `T007`, `T008` | Migration `V12` test + PG16 E2E + Chrome tạo `v2` từ `v1` đã có SV học -> duyệt 4 bước lên `PUBLISHED`. |
| `FR-003..004` & `SC-002..003` (Phân luồng SV cũ `v1` vs SV mới `v2` + `C6` `1` bài `Review Study` / `case_group_id`) | `T002`, `T003`, `T007`, `T008` | PG16 HTTP E2E + Chrome kiểm chứng SV A trên `v1`, SV B vào `v2`, và `409` khi SV A nộp lần 2 ở `v2`. |
| `FR-005` & `SC-004` (`FE-A04` nút `REVIEWED → DRAFT`, bộ chọn phiên bản & `RUN-04` `aria-label`) | `T005`, `T006`, `T008` | Vitest + `l10n --strict` + Chrome `03.4–03.7` kiểm tra bàn phím & `aria-label`. |
