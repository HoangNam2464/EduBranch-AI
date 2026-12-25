# Hồ sơ Nghiệm thu `QG4` — `BLOCK 04 / SLICE-07 / Spec 025` (`025-deadlines-notifications-admin-chart`)

- **Spec / Slice**: `SLICE-07 / Spec 025` (`025-deadlines-notifications-admin-chart`)
- **Migration**: `backend/migrations/V15__case_deadlines_and_notifications.sql` (`cases.due_at`, `cases.late_policy`, `is_late` trên `branching_attempts` & `review_study_submissions`, bảng `notifications`, và sổ cái chống trùng `notification_deliveries`)
- **Phạm vi đóng**: `EBA-95` (`FE-031`), `EBA-96` (`FE-032`), `EBA-99` (`BE-032`), `PSD-03`, `OPT-D E3, E4, E5, E6`, `FE-A03` / `RUN-02` (`R16`)
- **Số tệp trong Allowlist**: `57 / 57` đường dẫn khớp 1-1 với `plan.md` (`170 / 170` đường dẫn tích lũy `Specs 021..025`, `0` tệp ngoài phạm vi)
- **Canonical `57`-Path SHA-256 (`qg1/10-sha256-manifest.txt` & `qg2/00-allowlist-sha256-manifest-qg2.txt`)**:
  - **Line-sorted**: `251d94632fa3f242816c1e15a37b1d5155cd38f8dc4a3f56a31e88b5452b1526`
  - **Path-sorted**: `b1d7dbecfe14eab1d704325063571f2fda85395bd51f719865ea7b5aa35e9b81`
- **Gói Snapshot Bất biến**: `D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-025-2026-12-06\spec-025-verified-snapshot.zip`

---

## 1. Bảng Tổng hợp Cổng Chất lượng (`QG1–QG3`)

| Cổng | Trạng thái | Tóm tắt Bằng chứng Thực chứng |
|---|---|---|
| **`QG1` (Technical Gate)** | **PASS (`8/8`)** | `l10n --strict` (`0` lỗi, `2332` EN keys); Backend `lint` + `build` + `unit` (`46/46` suites, `587/587` tests) + Cold-DB PG16 E2E (`V1..V15`, `21/21` suites, `459/459` tests, `25` bảng `public`); Frontend `lint` + `unit` (`106/106` suites, `411/411` tests) + `build` (`2747` modules). |
| **`QG2` (Independent Review — `dd534a37`)** | **PASS (`4/4 [x]`)** | Kiểm định độc lập `57` tệp (`170` tệp hợp nhất `021..025`) + `5` probes bảo mật/đồng thời trên PostgreSQL 16 (`pg_try_advisory_lock` đua đồng thời `Promise.all` `skipped=2`, `uq_notification_delivery_once`, giả lập lỗi SMTP `451` rollback kênh `EMAIL` rồi gửi bù `0` bản trùng, mã hóa XSS `&lt;script&gt;`, chặn `404` đọc thông báo chéo user, đồng bộ `CLOSE_AFTER_DEADLINE` vs `ALLOW_LATE_WITH_TAG` và bảng màu `R01 §2`). Biên bản: `D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-025-2026-12-06\qg2\qg2-independent-review-report.md`. |
| **`QG3` (`Agent Autonomous Browser QA` — `9d1be0af`)** | **PASS (`6/6`)** | *(Không ghi nhận là Human UAT / PO trực tiếp nghiệm thu).* Kiểm thử tương tác thật trên Chrome (`http://127.0.0.1:55175`, bundle `index-CSBvDVZA.js`) + Mailpit (`http://127.0.0.1:58025`): biểu đồ `10.2` `7d`/`30d` dữ liệu thật, KPI `10.3` nhảy số tức thời `0 → 1 → 0` không cần reload, chuông thông báo In-App + thư nhắc hạn Mailpit `2H` đúng `1` bản/sinh viên sau `12+` chu kỳ quét `10s` liên tiếp (`0` trùng lặp), huy hiệu `"Trễ hạn"`/`"Late"` trên màn Sinh viên & Giảng viên (`04.1/04.2b`), chặn `403 DEADLINE_CLOSED` giữ mở bài cũ đã nộp, `0px` tràn ngang (`1024px–1920px`), `VI/EN` chuẩn xác. `11` ảnh chụp lưu tại `D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-025-2026-12-06\qg3-browser\`. |
| **`QG4` & `L10N Release`** | **AWAITING PO APPROVAL** | Chờ Product Owner phê duyệt `31` khóa tiếng Anh `PROPOSED` bên dưới và cấp `QG4 + QG6` cho lô `Spec 021–025`. |

---

## 2. Bảng `31` Khóa Tiếng Anh Mới (`PROPOSED`) Trình PO Phê duyệt (`Spec 025`)

| Key | Tiếng Việt (`vi.json`) | Tiếng Anh đề xuất (`en.json` — `PROPOSED`) |
|---|---|---|
| `shell.notificationTray.title` | Thông báo | Notifications |
| `shell.notificationTray.markAllRead` | Đánh dấu đã đọc tất cả | Mark all as read |
| `shell.notificationTray.empty` | Bạn chưa có thông báo mới nào. | You have no notifications yet. |
| `shell.notificationTray.loading` | Đang tải thông báo… | Loading notifications… |
| `shell.notificationTray.error` | Không tải được thông báo. | Could not load notifications. |
| `shell.notificationTray.unreadBadge` | Chưa đọc | Unread |
| `caseReview.deadline.cardTitle` | Hạn nộp bài & chính sách quá hạn | Submission deadline & late policy |
| `caseReview.deadline.dueAtLabel` | Hạn hoàn thành (tùy chọn) | Due date & time (optional) |
| `caseReview.deadline.clear` | Xóa hạn nộp | Clear deadline |
| `caseReview.deadline.noneSet` | Chưa đặt hạn nộp | No deadline set |
| `caseReview.deadline.latePolicyLabel` | Chính sách khi quá hạn | Late submission policy |
| `caseReview.deadline.policyAllowLate` | Cho phép nộp muộn (gắn nhãn Trễ hạn) | Allow late submissions (tagged Late) |
| `caseReview.deadline.policyCloseAfter` | Đóng cổng nộp bài khi quá hạn | Close submissions after deadline |
| `caseReview.deadline.help` | Hệ thống tự động gửi nhắc hạn trước 24 giờ và trước 2 giờ cho sinh viên ghi danh chưa hoàn thành tình huống. | Enrolled students who have not completed this case receive automatic reminders 24 hours and 2 hours before the deadline. |
| `caseReview.validation.dueAtInvalid` | Thời gian hạn nộp không hợp lệ. | Please enter a valid deadline date and time. |
| `g4.queue.badges.late` | Trễ hạn | Late |
| `g5.deadline.label` | Hạn hoàn thành | Deadline |
| `g5.deadline.none` | Không giới hạn thời gian | No deadline |
| `g5.deadline.policyAllowLate` | Cho phép làm muộn (gắn nhãn Trễ hạn) | Late work allowed (tagged Late) |
| `g5.deadline.policyCloseAfter` | Đóng cổng khi quá hạn | Closes after deadline |
| `g5.deadline.closedTitle` | Đã đóng cổng nộp bài khi quá hạn | Submissions closed after deadline |
| `g5.deadline.closedBody` | Tình huống này đã qua hạn hoàn thành ({{dueAt}}) và áp dụng chính sách đóng cổng. Các lượt làm hoặc bài nộp đã hoàn thành trước đó vẫn mở để xem lại. | This case passed its deadline ({{dueAt}}) and no longer accepts new attempts or submissions. Previously completed work remains available to review. |
| `g5.deadline.lateBadge` | Trễ hạn | Late |
| `g6.dashboard.activity.range7d` | 7 ngày | 7 days |
| `g6.dashboard.activity.range30d` | 30 ngày | 30 days |
| `g6.dashboard.activity.rangeGroupAria` | Chọn khoảng thời gian biểu đồ hoạt động | Select activity chart date range |
| `g6.dashboard.activity.chartAria` | Biểu đồ hoạt động hệ thống {{range}} qua | System activity chart over the last {{range}} |
| `g6.dashboard.activity.seriesLogins` | Lượt đăng nhập | Sign-ins |
| `g6.dashboard.activity.seriesCompletions` | Lượt hoàn thành học tập | Completed learning items |
| `g6.dashboard.activity.seriesPublished` | Case xuất bản | Published cases |
| `g6.dashboard.activity.emptyRange` | Chưa có hoạt động nào phát sinh trong khoảng thời gian này. | No activity recorded in this time window. |

---

## PO QG4 Approval Record (2026-12-07)
- **PO L10N Approval**: Approved all 31 Spec 025 English keys (APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025).
- **PO QG4 Verdict**: PASS WITH CONDITIONS (consolidated batch authorization on 2026-12-07; Figma live comparison remains BLOCKED on workspace quota; production SMTP provider remains BLOCKED pending cloud SMTP credentials [Mailpit verified locally]; Agent Autonomous Browser QA is strictly recorded separately from Team QA and Human UAT).