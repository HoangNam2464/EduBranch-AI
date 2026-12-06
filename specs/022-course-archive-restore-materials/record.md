# BLOCK 03 / SLICE-04 (Spec 022) — Change Record: Course Code, Archive/Restore & Material Re-upload

## Discover (`Stage 0`)

- **[DỮ-KIỆN 2026-12-06] Parent Tasks & Findings**:
  - `EBA-7` (`BE-003`), `EBA-89` (`FE-026`), `OPT-D B1` — Bắt buộc `courseCode` khi tạo mới/sửa khóa học, giữ nguyên đọc/hiển thị khóa học cũ `course_code IS NULL` không sinh mã giả.
  - `EBA-89` (`FE-026`), `EBA-96` (`FE-032`), `EBA-99` (`BE-032`), `OPT-D B2, B5, B6` — Lưu trữ mềm và khôi phục khóa học cho cả Giảng viên sở hữu (`02.1`) và Quản trị viên (`10.5`) bằng hộp thoại xác nhận thông thường.
  - `EBA-12, 16` (`FE-003, FE-005`), `OPT-D B3`, `UI-MAT-01` — Nút *"Tải lên lại"* (`"Re-upload"`) cho tài liệu `FAILED` trên `02.5b` và sửa thông báo phụ trên modal tải tài liệu khi HTTP `400`.

## Gate Log (`G0` → `G6`)

| Gate | Trạng thái | Bằng chứng & Ranh giới |
|---|---|---|
| **G0 (Discover)** | **APPROVED (`2026-12-06`)** | Đã kiểm tra `course/`, `admin/`, `CoursesPage.tsx`, `AdminCoursesPage.tsx`, `MaterialsPage.tsx` (`0` migration mới cần thêm). |
| **G1–G2 (Specify & Clarify)** | **COMPLETED (`0` Open Questions)** | Đã xuất bản [spec.md](spec.md) (`FR-001`..`FR-004`, `SC-001`..`SC-003`) và [requirements.md](checklists/requirements.md). |
| **G3 (Plan)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [plan.md](plan.md), [research.md](research.md), [course-and-material-contracts.md](contracts/course-and-material-contracts.md), [quickstart.md](quickstart.md). |
| **G4–G5 (Checklist & Tasks)** | **COMPLETED (Batched `G1–G6`)** | Đã xuất bản [course-materials.md](checklists/course-materials.md) (`[ ]`) và [tasks.md](tasks.md) (`T001`–`T008` `[ ]`). |
| **G6 (Analyze)** | **PASS (`0` Critical/High/Medium/Low, `0` Open Clarifications)** | Đối chiếu chéo 6 lượt (A–F) xác nhận độ phủ `100%` và khớp allowlist `21` đường dẫn 1-1. |
| **G7 (Approval)** | **AWAITING PO `G7` AUTHORIZATION** | Dừng trước `G7` theo đúng chỉ thị Batch `2026-12-06 §3`. |

## Stage 6 (`/speckit-analyze`) — Coverage Matrix `Spec 022`

| Yêu cầu & Tiêu chí | Task IDs Ánh xạ | Kiểm chứng Bắt buộc |
|---|---|---|
| `FR-001` & `SC-001` (`B1` mandatory `courseCode` create/edit + legacy `NULL` read safety) | `T001`, `T005`, `T007`, `T008` | DTO unit + PG16 E2E + Chrome tạo/sửa khóa học trống mã bị chặn. |
| `FR-002..003` & `SC-002` (`B2, B5, B6` Lecturer & Admin archive/restore + `409` archived lock) | `T002`, `T003`, `T004`, `T005`, `T007`, `T008` | PG16 HTTP E2E + Chrome `02.1` & `10.5` archive/restore + reload `F5`. |
| `FR-004` & `SC-003` (`B3` *"Tải lên lại"* `FAILED` + đóng `UI-MAT-01` HTTP `400` hint) | `T006`, `T008` | Vitest + `l10n --strict` + Chrome `02.5` kiểm thử lại kịch bản `UI-MAT-01`. |
