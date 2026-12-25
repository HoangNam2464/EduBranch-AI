# Reviewer Requirements Quality Checklist: `SLICE-05 / Spec 023`

- [x] CHK001 — `V13` giữ nguyên 4 trạng thái `DRAFT → REVIEWED → APPROVED → PUBLISHED` không sinh thêm trạng thái thứ 5 (`D1–D4`)?
- [x] CHK002 — Nhân bản cây `BRANCHING_STUDY` ánh xạ lại toàn bộ `root_node_id` và `next_node_id` sang UUID mới mà không trỏ chéo về `v1`?
- [x] CHK003 — Ràng buộc `C6` chặn nộp bài `Review Study` lần 2 trong cùng `case_group_id` kể cả khi `v2` đã `PUBLISHED`?
- [x] CHK004 — `FE-A04` (nút `REVIEWED → DRAFT`) và `RUN-04` (`aria-label` nút icon `03.4`) đều có task triển khai và kiểm thử?
