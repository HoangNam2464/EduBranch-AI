# Reviewer Requirements Quality Checklist: `SLICE-07 / Spec 025`

- [x] CHK001 — Biểu đồ `10.2` truy vấn chuỗi ngày thật từ PostgreSQL (`7d` & `30d`), tuân thủ bảng màu tối đa 3 chuỗi của `R01 §2`?
- [x] CHK002 — Scheduler nhắc hạn `24h` & `2h` có cả `pg_try_advisory_lock` lẫn ràng buộc `UNIQUE (case_id, user_id, reminder_window, channel)` chống gửi lặp 100%?
- [x] CHK003 — Hai chính sách `ALLOW_LATE_WITH_TAG` và `CLOSE_AFTER_DEADLINE` thực thi đồng bộ cho cả `Branching Study` lẫn `Review Study`?
- [x] CHK004 — Màn `10.3` cập nhật tức thời KPI `lockedUsers` ngay sau thao tác khóa/mở khóa (`FE-A03` / `R16`)?
