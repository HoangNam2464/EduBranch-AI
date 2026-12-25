# Feature Specification: Hạn Nộp Bài, Chính sách Nộp Muộn (`E4, E6`), Thông báo Nhắc Hạn Chống Trùng (`#9` `E5`) & Biểu đồ Hoạt động Quản trị `7/30 Ngày` (`#3` `E3`) (SLICE-07 / Spec 025)

**Feature Branch**: `feature/deadlines-notifications-admin-chart`

**Created**: `2026-12-06`

**Status**: `G7 Authorized` — Implementing with Migration `V15` (`backend/migrations/V15__case_deadlines_and_notifications.sql`)

**Input**: User description: "BLOCK 04 / SLICE-07 / Spec 025 thuộc Phương án D — Full Product Completion: Biểu đồ hoạt động Admin 7 ngày và 30 ngày bằng dữ liệu chuỗi thời gian thật trên màn 10.2 (#3, E3 / DEC-06B) + sửa KPI nhảy số tức thời sau khi khóa/mở khóa tài khoản trên màn 10.3 (FE-A03 / R16); Giảng viên thiết lập hạn nộp due_at và chọn chính sách nộp muộn (ALLOW_LATE_WITH_TAG vs CLOSE_AFTER_DEADLINE) theo từng Case (#9, E4, E6); và hệ thống gửi thông báo nhắc hạn tự động trong ứng dụng (In-App Bell Tray) + qua Email tại mốc trước 24 giờ và trước 2 giờ có chống gửi trùng ở scheduler (E5 / PSD-03)."

## Clarifications

### Session 2026-12-06 (Confirmed by Product Owner in Option D & Batch Clarify — `0` Open Clarifications Remain)

- **Q**: Các mốc thời gian gửi thông báo nhắc hạn tự động trước `due_at` (`E5`) và cơ chế chống gửi lặp là gì? → **A**: Gửi tự động (cả **In-App** và **Email**) tại đúng **2 mốc chuẩn: trước hạn `24 giờ` và trước hạn `2 giờ`** cho các sinh viên đã ghi danh khóa học mà chưa hoàn thành tình huống đó, bắt buộc có bảng đối soát khóa duy nhất `(case_id, user_id, reminder_window, channel)` và khóa tư vấn `pg_try_advisory_lock` ở scheduler để **tuyệt đối không gửi trùng thông báo**. `[PO-ĐÃ-XÁC-NHẬN: OPT-D E5, Batch Clarify 2026-12-06]`
- **Q**: Các lựa chọn chính sách nộp bài muộn trên từng tình huống (`E6`) là gì? → **A**: Giảng viên chọn 1 trong 2 chính sách chuẩn cho mỗi Case có đặt hạn nộp:
  1. **`ALLOW_LATE_WITH_TAG`** (*Cho phép nộp muộn có nhãn Trễ hạn* — ghi nhận `is_late = TRUE` trên lượt hoàn thành / bài nộp để hiển thị huy hiệu *Trễ hạn* cho Giảng viên và Sinh viên);
  2. **`CLOSE_AFTER_DEADLINE`** (*Đóng cổng khi quá hạn* — từ chối bắt đầu/nộp mới sau `due_at` với HTTP `403 DEADLINE_CLOSED`). `[PO-ĐÃ-XÁC-NHẬN: OPT-D E6, Batch Clarify 2026-12-06]`

---

## Requirements & Measurable Outcomes

### Functional Requirements

- **FR-001 (`Admin 7d / 30d Real Activity Chart & Instant KPI` — `#3`, `E3`, `FE-A03` / `R16`)**:
  - Mở rộng `GET /api/v1/admin/overview?range=7d|30d` trả về chuỗi dữ liệu hoạt động hàng ngày thật từ PostgreSQL (`logins`, `completedAttemptsAndSubmissions`, `publishedCases` trên đủ `7` hoặc `30` ngày liên tục bằng `generate_series`, tuân thủ bảng màu tối đa 3 chuỗi của `R01 §2`).
  - Hiển thị biểu đồ tương tác chuyển đổi mượt giữa **`7 ngày`** và **`30 ngày`** trên `AdminDashboardPage.tsx` (`10.2`, hoàn tất điều kiện còn thiếu của `EBA-95`).
  - Trên `AdminUsersPage.tsx` (`10.3`), cập nhật tức thời `metrics.lockedUsers` (và đồng bộ lại từ server) ngay khi khóa/mở khóa tài khoản (`FE-A03` / `R16`).
- **FR-002 (`Case Deadlines & Late Submission Policy` — `E4, E6`, Migration `V15`)**:
  - Migration `V15` bổ sung `due_at TIMESTAMPTZ NULL`, `late_policy VARCHAR(32) NOT NULL DEFAULT 'ALLOW_LATE_WITH_TAG' CHECK (late_policy IN ('ALLOW_LATE_WITH_TAG', 'CLOSE_AFTER_DEADLINE'))` trên `cases`, và `is_late BOOLEAN NOT NULL DEFAULT FALSE` trên `branching_attempts` & `review_study_submissions`.
  - Giảng viên cấu hình `due_at` và `late_policy` trên màn biên tập `CaseReviewPage.tsx`; hệ thống kiểm tra thời điểm hoàn thành/nộp bài so với `due_at`: nếu `CLOSE_AFTER_DEADLINE` và `NOW() > due_at` thì chặn `403 DEADLINE_CLOSED`, nếu `ALLOW_LATE_WITH_TAG` và `NOW() > due_at` thì gắn `is_late = TRUE` và hiển thị nhãn *Trễ hạn* (`Late`).
- **FR-003 (`In-App & Email Deadline Reminders 24h & 2h` — `#9`, `E5`)**:
  - Migration `V15` tạo bảng `notifications` (In-App cho người dùng, có `read_at`) và `notification_deliveries` với `UNIQUE (case_id, user_id, reminder_window, channel)` (`reminder_window ∈ {'24H', '2H'}`, `channel ∈ {'IN_APP', 'EMAIL'}`).
  - Bộ lập lịch trong `NotificationModule` (dùng `pg_try_advisory_lock`) quét định kỳ các Case `PUBLISHED` của khóa học đang hoạt động sắp tới hạn trong khung `24h` / `2h`, tạo thông báo In-App và gửi Email qua `MailService` cho sinh viên ghi danh chưa hoàn thành.
  - Cung cấp `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`, `POST /api/v1/notifications/read-all` và khay chuông thông báo thật trên `HeaderActions.tsx` (`unreadCount` thật, bấm mở danh sách & điều hướng tới Case).

### Success Criteria (`SC-001`..`SC-004`)
- Biểu đồ `7 ngày` / `30 ngày` trên `10.2` khớp 100% số liệu thật trong CSDL, KPI `10.3` nhảy số tức thời khi khóa/mở khóa user; chính sách `ALLOW_LATE_WITH_TAG` vs `CLOSE_AFTER_DEADLINE` thực thi chính xác ở cả UI và Backend; và scheduler nhắc hạn `24h`/`2h` phát đúng `1` thông báo In-App + `1` Email (Mailpit/SMTP) không trùng lặp dù chạy quét nhiều lần liên tiếp.
