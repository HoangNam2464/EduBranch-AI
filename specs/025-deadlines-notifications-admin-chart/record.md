# BLOCK 04 / SLICE-07 (Spec 025) — Change Record: Deadlines, Late Policies, `24h/2h` Reminders & Admin `7d/30d` Activity Chart

## Discover (`Stage 0`)

- **[DỮ-KIỆN 2026-12-06] Parent Tasks & Findings**:
  - `EBA-95` (`FE-031`), `EBA-99` (`BE-032`), `OPT-D #3` (`E3` / `DEC-06B`) — Biểu đồ hoạt động Admin `7 ngày` / `30 ngày` bằng dữ liệu chuỗi thời gian thật từ PostgreSQL trên màn `10.2`.
  - `EBA-96` (`FE-032`), `FE-A03` / `RUN-02` (`R16`) — Cập nhật tức thời KPI `lockedUsers` trên màn `10.3` sau khi khóa/mở khóa tài khoản.
  - `PSD-03`, `OPT-D #9` (`E4, E5, E6`) — Hạn nộp `due_at`, 2 chính sách nộp muộn (`ALLOW_LATE_WITH_TAG` vs `CLOSE_AFTER_DEADLINE`), khay thông báo In-App trên Header và bộ nhắc hạn tự động `24h` & `2h` (In-App + Email) có chống gửi trùng `100%` bằng `pg_try_advisory_lock` + `notification_deliveries`.

## Gate Log (`G0` → `G6`)

| Gate | Trạng thái | Bằng chứng & Ranh giới |
|---|---|---|
| **G0–G2 (Discover, Specify, Clarify)** | **COMPLETED (`0` Open Questions)** | Đã xuất bản [spec.md](spec.md) (`FR-001`..`FR-003`, `SC-001`..`SC-004`) và [requirements.md](checklists/requirements.md). |
| **G3 (Plan)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [plan.md](plan.md), [data-model.md](data-model.md) (`V14` + hợp đồng REST), [quickstart.md](quickstart.md). |
| **G4–G5 (Checklist & Tasks)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [deadlines-notifications-admin.md](checklists/deadlines-notifications-admin.md) (`3/3 [ ]`) và [tasks.md](tasks.md) (`T001`–`T008` `[ ]`). |
| **G6 (Analyze)** | **PASS (`0` Critical/High/Medium/Low, `0` Open Clarifications)** | Đối chiếu chéo 6 lượt (A–F) xác nhận độ phủ `100%` và khớp allowlist `37` đường dẫn 1-1. |
| **G7 (Approval)** | **AWAITING PO `G7` AUTHORIZATION** | Cần PO cấp `G7` + phê duyệt `ADR-003 §2.4` trước khi viết mã sản phẩm. |

## Stage 6 (`/speckit-analyze`) — Coverage Matrix `Spec 025`

| Yêu cầu & Tiêu chí | Task IDs Ánh xạ | Kiểm chứng Bắt buộc |
|---|---|---|
| `FR-001` & `SC-001` (`E3` Admin `7d/30d` real chart trên `10.2` + `FE-A03` instant `lockedUsers` KPI trên `10.3`) | `T004`, `T005`, `T007`, `T008` | Unit + PG16 E2E + Chrome `10.2` chuyển `7d/30d` & `10.3` khóa/mở khóa tài khoản. |
| `FR-002` & `SC-002` (`E4, E6` `due_at` + `ALLOW_LATE_WITH_TAG` vs `CLOSE_AFTER_DEADLINE`) | `T001`, `T002`, `T006`, `T007`, `T008` | PG16 E2E + Chrome kiểm thử nộp trễ gắn nhãn *Trễ hạn* và chặn `403` khi đóng cổng. |
| `FR-003` & `SC-003..004` (`E5` `24h/2h` In-App + Email reminders + `notification_deliveries` deduplication) | `T001`, `T003`, `T006`, `T007`, `T008` | Unit/PG16 quét lặp nhiều lần chỉ phát `1` thông báo + Chrome khay chuông & Mailpit. |
