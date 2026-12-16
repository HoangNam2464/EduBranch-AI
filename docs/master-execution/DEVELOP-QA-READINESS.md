# EDUBRANCH AI — DEVELOP QA READINESS & CONTINUOUS TEAM QA HANDOFF

> - **Document Class**: `[TEAM QA CONTINUOUS HANDOFF — LIVE DEVELOP]`
> - **Cập nhật mới nhất**: `2026-12-07` (`Wave 5` `Spec 026` merged @ `31c438b` + `Spec 027` Live QA / Load / WCAG / Clean-Room verified)
> - **Nhánh tích hợp chuẩn cho Team QA**: `origin/develop` (đã hợp nhất tuần tự **Wave 1** `PR #114` `fa78101`, **Wave 2** `PR #115` `72bee84`, **Wave 3** `PR #116` `ee30250` → `PR #117` `cddc7f3` → `PR #118` `2fb25c1`, **Wave 4** `PR #119` `ebf98d7` → `PR #120` `f63b87e`, và **Wave 5** `PR #121` `31c438b` `Spec 026`, áp dụng tự động `Migrations V1..V15`).
> - **Đối soát Chính xác Số lượng Feature IDs Wave 1 → Wave 5 (`35/35` Phạm vi)**:
>   - **Wave 1 (`Spec 019` — `fa78101`)**: **`4` Feature IDs** (`F08`, `F21`, `F25`, `F26`).
>   - **Wave 2 (`Spec 020` — `72bee84`)**: **`6` Feature IDs** (`F09`, `F10`, `F11`, `F12`, `F19`, `F35`).
>   - **Wave 3 (`Specs 021–023`) + Wave 4 (`Specs 024–025`)**: Mở khóa thêm **`20` Feature IDs** + `4` luồng nền tảng (`F04, F06, F22, F23`) = `34/35`.
>   - **Wave 5 (`Spec 026` `31c438b` + `Spec 027`)**: Hoàn tất **`F32`** (`Plus Jakarta Sans` + `Inter`, `2,329/2,329` khóa `APPROVED` `0` lỗi/cảnh báo `--release`, responsive `390px–1920px`, `ErrorBoundary` `/500`, `WCAG 2.1 AA` `QA-018`) → **Trọn vẹn `35/35` phạm vi chức năng (`F01–F35`) sẵn sàng cho Team QA & Human UAT (`QA-017`) trên `origin/develop`!**
> - **Ranh giới Phân loại Bắt buộc (`Directive §3 & Addendum §1`)**:
>   - Kết quả `QG3` / `QG7` do Antigravity thực hiện là **`AGENT AUTONOMOUS BROWSER QA`** (`BROWSER LIVE PASS`), **tuyệt đối không đánh đồng với `Team QA PASS` hay `Human UAT` (`QA-017`/`EBA-82`)**.
>   - Các tích hợp phụ thuộc khóa dịch vụ đám mây bên ngoài (`OpenAI Cloud`, `Google/Microsoft Cloud OAuth`, `Production SMTP`, `Figma Workspace Quota`) giữ đúng nhãn `BLOCKED` cho đến khi cấu hình khóa thật trên môi trường Pilot.

---

## 1. Hướng dẫn Dựng Môi trường Team QA Từ `origin/develop` Mới Nhất (`V1..V15`)

1. Kiểm tra không có thay đổi dở dang trước khi chuyển nhánh

```powershell
git status --porcelain
```

(Chỉ chạy tiếp khi kết quả rỗng)

```powershell
git fetch origin develop
git checkout -B team-qa-develop origin/develop
git log -n 6 --oneline
```

2. Khởi chạy bộ dịch vụ Docker (Migrations V1..V15 tự chạy qua MigrationRunner khi backend khởi động)

```powershell
docker compose up -d --build
```

3. Nạp dữ liệu học thuật mẫu đại học (idempotent, mật khẩu chung: EduBranch@2026)

```powershell
[System.IO.File]::ReadAllText("D:\CAPSTONE_2026\DOCUMENTATION-SUBMISSION-2026-12-06\seed-demo-academic-data.sql", [System.Text.Encoding]::UTF8) |
  docker exec -i edubranch_postgres psql -v ON_ERROR_STOP=1 -U edubranch -d edubranch_ai
```

### Tài khoản Kiểm thử Chuẩn (`Mật khẩu chung: EduBranch@2026`)
| Vai trò | Email | Cổng đăng nhập | Dữ liệu Học thuật Mẫu |
|---|---|---|---|
| **Admin (`ADMIN`)** | `admin.qtht@vku.udn.vn` | `/admin/login` | Quản trị toàn hệ thống, duyệt GV `10.3`, khóa học `10.4`, KPI & Biểu đồ `7d/30d` `10.2`, Nhật ký `10.5`, Cài đặt `10.6`. |
| **Giảng viên (`LECTURER`)** | `gv.tranminhkhoi@vku.udn.vn` | `/login` | Sở hữu 2 học phần **`BUS302`** (`BUS302VKU`) & **`LAW204`** (`LAW204VKU`), tài liệu mẫu & Case `PUBLISHED` (`v1`). |
| **Sinh viên 1 (`STUDENT`)** | `sv.nguyenminhanh@vku.udn.vn` | `/login` | Đã ghi danh `BUS302`, có sẵn dữ liệu lượt học để kiểm tra Bàn học & Lịch sử. |
| **Sinh viên 2 (`STUDENT`)** | `sv.lethaochi@vku.udn.vn` | `/login` | Dùng kiểm thử nhập mã mời `BUS302VKU`, direct-link, Pivotal Reasoning, hạn nộp & khay chuông thông báo. |

---

## 2. LỊCH SỬ TÍCH HỢP & BẰNG CHỨNG `QG7` THEO TỪNG ĐỢT BÀN GIAO (`WAVE 1 → WAVE 4`)

| Wave / Spec | PR & Merge Commit trên `develop` | Migrations | Các Feature IDs Mở Khóa Team QA | Bằng chứng `QG5 CI` & Hậu kiểm `QG7` (`Technical + Agent Browser Smoke`) | Ranh giới / Điều kiện Đã Biết |
|---|---|---|---|---|---|
| **Wave 1 — `Spec 019`** | `PR #114` → `fa781014e38e4ce3dcdabaff9a9d66069d7b5068` | `V1..V9` | **`4` IDs**: `F08, F21, F25, F26` | `QG5 6/6 GREEN`; `QG7` BE E2E `438/438`, Chrome Smoke `PASS` (`post-merge-qg7-fa78101/`). | `UI-SD-01/02` (`StudentDeskPage` co giãn KPI `EN 1024px`) xử lý tại `Spec 026`. |
| **Wave 2 — `Spec 020`** | `PR #115` → `72bee84ab5d5c503456c8aa2fa0d448e0e9e429f` | `V10` | **`6` IDs**: `F09, F10, F11, F12, F19, F35` | `QG5 6/6 GREEN`; `QG7` AI PG16+MinIO `816 passed`, Chrome + Live Gemini `Review Study` & RAG `02.7` `PASS`. | Cloud OpenAI chờ `OPENAI_API_KEY`; liên kết ngược `UI-CR-01` xử lý tại `Spec 026`. |
| **Wave 3A — `Spec 021`** | `PR #116` → `ee30250d24f5e060d64420882a3464d947aa88f7` | `V11` | **`4` IDs**: `F01, F02, F27, F28` | `QG5 6/6 GREEN`; `QG7` `V1..V11` + `auth-oauth-recovery` E2E `PASS`; Chrome + Mailpit `4/4 PASS` (`/assets/index-CUd74VYf.js`). | Local OIDC + Mailpit `PASS`; Google/Microsoft Cloud OAuth & Production SMTP chờ credentials Pilot. |
| **Wave 3B — `Spec 022`** | `PR #117` → `cddc7f39267ce6ba78c66bde76059609f2803a18` | `V12` | **`4` IDs**: `F05, F06, F07, F29` (nâng cấp `F08`) | `QG5 6/6 GREEN`; `QG7` `V11→V12` live upgrade + E2E `PASS`; Chrome Smoke `5/5 PASS` (`/assets/index-DV8IpWTy.js`, đóng `UI-MAT-01`). | Khóa học lịch sử `course_code = NULL` được bảo toàn nguyên vẹn khi đọc. |
| **Wave 3C — `Spec 023`** | `PR #118` → `2fb25c1eaeff767ab40d3a55e6136e604664c81e` | `V13` | **`3` IDs**: `F13, F14, F30` (nâng cấp `F18`) | `QG5 6/6 GREEN`; `QG7` `V12→V13` live upgrade + `case-versioning` E2E `PASS`; Chrome Smoke `4/4 PASS` (`/assets/index-BgQFWrlE.js`, `0` lộ bản nháp `INV-01`). | Bản `PUBLISHED` là bất biến; chỉnh sửa sâu tạo phiên bản mới `v(N+1) DRAFT`. |
| **Wave 4A — `Spec 024`** | `PR #119` → `ebf98d76de64ddf8ffb19ac47a3917ee108f533b` | `V14` | **`5` IDs**: `F15, F16, F17, F20, F33` | `QG5 6/6 GREEN`; `QG7` `V13→V14` live upgrade + `27/27` AI `feedback_assist` pytest + Chrome & Live Gemini `4/4 PASS` (`/assets/index-BKV3DNjH.js`, đóng `UI-DC-01`). | AI chỉ gợi ý nhận xét nháp định tính (`Zero AI Grading`), giảng viên duyệt & lưu 100%. |
| **Wave 4B — `Spec 025`** | `PR #120` → `f63b87e447360fe659593dcc0de5809f62009ede` | `V15` | **`5` IDs**: `F03, F18, F24, F31, F34` | `QG5 6/6 GREEN`; `QG7` `V14→V15` live upgrade + Chrome/Mailpit `6/6 PASS`. | Nhắc hạn `24H`/`2H` khử trùng tuyệt đối bằng `uq_notification_delivery_once`. |
| **Wave 5A — `Spec 026`** | `PR #121` → `31c438b15eb756b5a65e6ca239ba455ad5a4d9cc` | `None` | **`F32`** + nâng cấp `F04, F10, F21` | `QG5 6/6 GREEN`; `l10n --release` `2,329/2,329 APPROVED` (`0` errors, `0` warnings); Chrome `390–1920px` `VI/EN` `PASS`. | Đóng `FE-A01`, `FE-A05`, `FE-A06`, `UI-SD-01/02`, `UI-CR-01`, `RUN-01`, `RUN-05`. |
| **Wave 5B — `Spec 027`** | `chore/qa-governance-release-consolidation` | `None` (`V1..V15`) | Khép kín `QA_LIVE`, `QA-016`, `QA-018`, `QA-019` & gói `QA-017` | `43/43` BE `QA_LIVE` + `3/3` AI `QA_LIVE` `PASS`; `QA-016` `50` SV + Live AI `PASS`; `QA-019` Clean-Room + `pg_restore` `PASS`; `WCAG 2.1 AA` `PASS`. | **`QA-017` (`Human UAT`) giữ nguyên `PENDING HUMAN EXECUTION` cho Ngọc Đức & người dùng thật.** |

---

## 3. HƯỚNG DẪN KIỂM THỬ TRỌNG TÂM CHO TEAM QA THEO NHÓM NGHIỆP VỤ

1. **Xác thực, Duyệt Giảng viên & Khôi phục Mật khẩu (`F01–F03, F27, F28` — `Spec 021`)**:
   - Đăng ký tài khoản `STUDENT` (kiểm tra lưu thật Mã SV + 29 Khoa song ngữ) và `LECTURER` (kiểm tra chuyển vào `/lecturer/pending-verification`, chặn truy cập API giảng viên `403 LECTURER_NOT_VERIFIED` cho tới khi Admin duyệt trên `/admin/users` `10.3`).
   - Thực hiện **Quên mật khẩu** (`/forgot-password`) → mở Mailpit nhấp liên kết đặt lại mật khẩu hiệu lực `30` phút dùng 1 lần (`/reset-password?token=...`); kiểm tra `Remember Me` (`8h` vs `30d`) và thu hồi phiên tức thời khi Admin khóa tài khoản.
   - Kiểm tra chưa đăng nhập mở `/admin/*` luôn chuyển về `/admin/login` (không hiện nút OAuth trên `/admin/login`).
2. **Quản lý Khóa học, Lưu trữ/Khôi phục & Tải lại Tài liệu Lỗi (`F05–F08, F29` — `Spec 022`)**:
   - Tạo khóa học mới bắt buộc `courseCode` (`2–20` ký tự); bấm **Lưu trữ** → chuyển sang tab **Đã đóng (`Archived`)** → kiểm tra chặn chỉnh sửa `409 COURSE_ARCHIVED_READ_ONLY` → bấm **Khôi phục** trên cả cổng Giảng viên (`01.1`) và cổng Admin (`10.4`), đối chiếu nhật ký `COURSE_ARCHIVED` / `COURSE_RESTORED` trên `/admin/logs` (`10.5`).
   - Kiểm tra dòng tài liệu `FAILED` trên `/lecturer/courses/:id/materials` hiển thị rõ nguyên nhân lỗi và nút **Tải lên lại (`Re-upload`)** thay thế trực tiếp dòng lỗi.
3. **Quản trị Phiên bản Case Bất biến `v1 → v2` (`F13, F14, F30` — `Spec 023`)**:
   - Mở Case `PUBLISHED` (`v1`), bấm **Tạo phiên bản mới (`v2`)** → xác nhận nhân bản nguyên vẹn cây quyết định sang `v2 DRAFT`, thử duyệt `DRAFT → REVIEWED` rồi bấm **Trả về bản nháp (`REVIEWED → DRAFT`)**; kiểm tra Sinh viên không bao giờ nhìn thấy bản `v2 DRAFT` (`INV-01`), lượt làm cũ gắn chặt với `v1`.
4. **Luồng Học 3 Pha, Pivotal Reasoning, Trần Lượt Làm & AI Gợi ý Nhận xét (`F15–F20, F33` — `Spec 024`)**:
   - Sinh viên đi qua Pha 1 `Branching Experience` (`0` form lập luận chặn giữa dòng, `0` lộ hệ quả) → Pha 2 `Journey Review` kiểm tra chặn chuyển sang Phản tư khi nút `is_pivotal` chưa lưu lập luận và mở khóa ngay khi đã lưu → Pha 3 nộp `Reflection`. Kiểm tra trần `max_attempts` (`409 ATTEMPT_LIMIT_REACHED`).
   - Giảng viên mở `/lecturer/feedback` (`04.1`), bấm **AI gợi ý nhận xét nháp** → xác nhận bản nháp 3 phần định tính (`0` điểm số / `0` xếp loại, không tự lưu), chỉnh sửa và bấm Lưu → Sinh viên kiểm tra hiển thị đầy đủ Tên Giảng viên + Nội dung nhận xét trên cả `05.4, 05.8, 05.9` và `06.3`.
5. **Hạn Nộp, Nhắc Hạn Tự Động & Biểu đồ Hoạt động Admin (`F03, F18, F24, F31, F34` — `Spec 025`)**:
   - Giảng viên đặt `due_at` cho Case với 2 chính sách `ALLOW_LATE_WITH_TAG` (gắn nhãn `"Trễ hạn"` khi nộp sau hạn) và `CLOSE_AFTER_DEADLINE` (chặn nộp/bắt đầu mới với `403 DEADLINE_CLOSED`).
   - Kiểm tra khay chuông thông báo In-App trên Header (`HeaderActions`) + email nhắc hạn `24H` / `2H` trong Mailpit (`0` gửi trùng qua nhiều chu kỳ quét); đăng nhập Admin kiểm tra biểu đồ hoạt động `7 ngày` / `30 ngày` thật trên `/admin/dashboard` (`10.2`) và KPI `lockedUsers` cập nhật tức thời trên `/admin/users` (`10.3`).
