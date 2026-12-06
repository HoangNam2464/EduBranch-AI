# BLOCK 04 / SLICE-06 (Spec 024) — Change Record: Pedagogical Flows (`C1–C5`), AI Feedback Suggest (`C8`) & Feedback Polish

## Discover (`Stage 0`)

- **[DỮ-KIỆN 2026-12-06] Parent Tasks & Findings**:
  - `OPT-D #8` (`C8` / `OPD-010`) — AI gợi ý nháp nhận xét định tính cho Giảng viên (`Zero AI Grading`, không tự ghi DB).
  - `OPT-D C1–C5, E2`, `EBA-54, 56..61, 63, 64, 70, 71, 73` — Xác nhận phương án trước khi chuyển bước (`C1`), bố cục 2 cột desktop (`C2`), điểm quyết định then chốt `is_pivotal` yêu cầu `trim() !== ''` (`C3`/`D6`), trần số lượt `max_attempts` (`C4`), hiển thị nhận xét Giảng viên cho `Branching Study` (`C5` / `BE-A02`) và `lecturerName` ở `06.3`, điều hướng nhận xét 2 chiều (`E2`).
  - `BE-A09` (khóa sửa `reasoning` sau `reflection`), `AI-A05` (ngữ cảnh phản biện), `R05-FA-M01` (focus bàn phím `04.2b`), và `UI-DC-01` (`courseName` trên `PUBLISHED` Case cho direct-link).

## Gate Log (`G0` → `G6`)

| Gate | Trạng thái | Bằng chứng & Ranh giới |
|---|---|---|
| **G0–G2 (Discover, Specify, Clarify)** | **COMPLETED (`0` Open Questions)** | Đã xuất bản [spec.md](spec.md) (`FR-001`..`FR-005`, `SC-001`..`SC-005`) và [requirements.md](checklists/requirements.md). |
| **G3 (Plan)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [plan.md](plan.md), [data-model.md](data-model.md) (`V13` + hợp đồng REST/Internal AI), [quickstart.md](quickstart.md). |
| **G4–G5 (Checklist & Tasks)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [pedagogical-feedback.md](checklists/pedagogical-feedback.md) (`4/4 [ ]`) và [tasks.md](tasks.md) (`T001`–`T008` `[ ]`). |
| **G6 (Analyze)** | **PASS (`0` Critical/High/Medium/Low, `0` Open Clarifications)** | Đối chiếu chéo 6 lượt (A–F) xác nhận độ phủ `100%` và khớp allowlist `49` đường dẫn 1-1. |
| **G7 (Approval)** | **AWAITING PO `G7` AUTHORIZATION** | Cần PO cấp `G7` + phê duyệt phần `AI Feedback Assist` của `ADR-003 §2.3`. |

## Stage 6 (`/speckit-analyze`) — Coverage Matrix `Spec 024`

| Yêu cầu & Tiêu chí | Task IDs Ánh xạ | Kiểm chứng Bắt buộc |
|---|---|---|
| `FR-001` & `SC-001` (`C8` AI Qualitative Feedback Suggest, Zero-Grading, human send) | `T002`, `T003`, `T006`, `T007`, `T008` | Pytest negative grading filter + PG16 E2E + Chrome `04.2b` sinh nháp AI -> sửa -> gửi. |
| `FR-002` & `SC-002` (`C5`/`BE-A02` Branching feedback, `06.3` `lecturerName`, `E2`, `UI-DC-01`) | `T004`, `T005`, `T006`, `T007`, `T008` | PG16 E2E + Chrome SV xem nhận xét ở `05.4`/`05.8`/`05.9` & direct-link `0` log `403`. |
| `FR-003..004` & `SC-003..004` (`C1` confirm button, `C2` 2-col, `V13` `is_pivotal` & `max_attempts`) | `T001`, `T004`, `T005`, `T007`, `T008` | Migration `V13` + PG16 E2E + Chrome `1024–1920px` trải nghiệm `C1–C4`. |
| `FR-005` & `SC-005` (`BE-A09` lock post-reflection, `R05-FA-M01` focus, `AI-A05`) | `T002`, `T004`, `T006`, `T007`, `T008` | Unit + PG16 `409` test + Chrome kiểm tra bàn phím trên `04.2b`. |
