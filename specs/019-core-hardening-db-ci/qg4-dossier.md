# Hồ sơ Sẵn sàng Cổng `QG4` & Kế hoạch Tích hợp PR — `BLOCK 01 / Spec 019`

- **Gói công việc**: `specs/019-core-hardening-db-ci` (`fix/core-hardening-backend` từ `origin/develop` @ `33d9aea5bc5af51b060f31c9c699a462c0d67670`)
- **Mã băm bản vá sản phẩm/kiểm thử (`remediation-01`)**: `ed2a4ccb834edcbcf276e3c609dfa038ef00a3bfc380a7804e58351d87d30fe9` (`0` tệp mã sản phẩm/test bị thay đổi sau `QG2`)
- **Phân loại QA (`Addendum §1`)**: **`AGENT AUTONOMOUS BROWSER QA`** *(Thực hiện bởi subagent độc lập trên trình duyệt Chrome thật + Docker 6 dịch vụ; **tuyệt đối không ghi thành `Human UAT` hay `PO trực tiếp nghiệm thu`**)*.

---

## 1. Bảng Kiểm Tra Đủ Điều Kiện Cổng `QG1` → `QG4`

| Cổng Chất lượng | Trạng thái | Bằng chứng Xác minh Thực tế |
|---|---|---|
| **`QG1` (Developer & Fail-Closed DB Tests)** | **`PASS`** | Backend `lint` `0`, `build` (`dist/main.js`) `0`, prod secret guard `exit 1` x3, unit `501/501 PASS`, DB-down fail-closed `exit 1`, E2E PG16 `430/430 PASS` (`0` DB skips; giữ `5` suites / `43` tests `QA_LIVE=1` ở trạng thái `OPEN`); AI `pytest` PG16+MinIO `794 passed, 3 skipped` (`0` infra skips; giữ `3` LLM tests `OPEN`); Frontend `lint`/`build` `0`, unit `373/373 PASS`. |
| **`QG2` (Independent Review)** | **`PASS`** | Phiên độc lập `spec-independent-reviewer` (`6891040a`) xác minh khớp `100%` SHA-256, chạy lại độc lập toàn bộ `QG1` + HTTP/DB boundary probes trên DB riêng `edubranch_qg2_reverify` (`52.428.800 B` → `201`, `52.428.801 B` → `400 "50MB"`, bad magic → `400`, 5x non-UUID → `400`, XFF anti-spoof → `429` & peer khác sau Nginx → `401`); đánh giá đạt **`24/24 [x]`** tại [security-db-ci.md](checklists/security-db-ci.md). |
| **`QG3` (Agent Autonomous Browser QA)** | **`PASS WITH CONDITIONS`** | Phiên `browser` (`344297e2`, `browser-live-qg3/` + `browser-live-qg3-supplement/`) kiểm chứng trực tiếp trên Chrome thật (`http://127.0.0.1:55175`) qua đủ **5 độ rộng `390px` (`/login`, `/admin/login`), `1024px`, `1280px`, `1440px`, `1920px`** (`VI` & `EN`, `overflowPx = 0` toàn bộ trang), đăng nhập/đăng xuất/đăng nhập lại cả 3 vai trò, tải cả **PDF & DOCX thật** (`201` + bền vững sau `F5`), xóa tài liệu qua modal + `F5`, lọc dropdown + phân trang + modal chi tiết `Esc` trên `10.9` (cột `"Mã"` ẩn `<1280px`, hiện `>=1280px`), hiển thị `50 MB` trên `10.10`, và regression đi cây `07.2 → 05.1` trên cả môn ghi danh `BUS302` lẫn direct-link `LAW204` (`0` JS `pageerror`, `0` HTTP `5xx`). |
| **`QG4` (Release L10N & Conditions Gate)** | **`APPROVED BY PO (`PASS WITH CONDITIONS` — `2026-12-06`)`** | `node scripts/l10n-approval-check.mjs --release` đạt **`exit 0` (`2.116/2.116 APPROVED`, `0` lỗi)**. PO chấp thuận `QG4 PASS WITH CONDITIONS` dựa trên `Independent Review` và `Agent Autonomous Browser QA` (ghi rõ không phải `Human UAT` hay `PO trực tiếp thao tác kiểm thử`), giữ `OPEN` các mục ngoài phạm vi ở Mục 2 và cấp quyền tích hợp PR `Spec 019` về `develop`. |

---

## 2. Danh sách Hạng mục Ngoài Phạm vi `Spec 019` Giữ Trạng thái `OPEN` Minh bạch

1. **`UI-SD-01` (`OPEN` → `Spec 026`)**: Huy hiệu `"Lượt làm #1"` chưa qua khóa i18n trên `StudentDashboardPage` (`07.2` chế độ `EN`).
2. **`UI-SD-02` (`OPEN` → `Spec 026`)**: Nhãn thẻ KPI trên `StudentDashboardPage` (`07.2`) tràn viền thẻ `+14..19px` riêng tại `EN 1024px` (đã xác nhận **không tràn** tại `EN 1280px`, `1440px`, `1920px`).
3. **`UI-MAT-01` (`OPEN` → `Spec 022`)**: Dòng gợi ý phụ trên modal upload khi nhận HTTP `400` vẫn hiển thị thông điệp chung về kết nối.
4. **Ghi nhận bổ sung từ lượt Browser QA mở rộng** (đã ánh xạ vào gói đích để xử lý dứt điểm):
   - Mở rộng `RUN-06` (`UI-ADM-01`, `OPEN` → `Spec 021`): Nút **Đăng xuất** từ `/admin/*` hiện chuyển về `/login` thay vì `/admin/login` (sửa chung với guard `/admin/*` ở `Spec 021`).
   - `UI-DC-01` (`OPEN` → `Spec 024`, Low): Khi Sinh viên mở `BranchingPlayPage` qua direct-link chưa ghi danh (`Q19-1 → B`), lời gọi phụ `GET /api/v1/courses/:courseId` trả `403` đúng ranh giới bảo mật (UI xử lý an toàn hiện `Học phần: —`, sinh 1 dòng log `403` trên Console; sẽ trả `courseName` trực tiếp từ `GET /cases/:id` cho case `PUBLISHED` ở `Spec 024`).
5. **Kiểm thử Live Opt-in chưa đóng (`Addendum §6`)**: Giữ nguyên **`43` Backend `QA_LIVE=1` tests** (`5` suites) và **`3` AI Service `QA_LIVE=1` LLM tests** ở trạng thái `OPEN`.

---

## 3. Kế hoạch Tách 2 Commit Sạch & Tích hợp (Đã Xác minh Chính xác Danh tính Tác giả Git)

- **Xác minh danh tính tác giả trên PR `#103` (`gh pr view 103` & `git log 6260d85`)**: Toàn bộ 4 commits trên PR `#103` (`ff5252d`, `36ee14b`, `e985dcd`, `6260d85`) đều do chính tài khoản **`HoangNam2464 <hoangnam01012005@gmail.com>`** (`Nguyễn Hoàng Nam`) thực hiện; trong khi Jira assignee của `EBA-85` (`OPS-001`) và `EBA-99` (`BE-032`) là **Đức Anh Nguyễn** (các commit lịch sử của Đức Anh trên nhánh khác dùng placeholder `<EMAIL_GITHUB_CUA_BAN>`). Do đó, không chèn địa chỉ email giả `.local` vào lịch sử Git; ghi rõ SHA nguồn `ff5252d` & `36ee14b` (PR `#103`) trong thân commit và giữ nguyên Jira assignee của thành viên.
1. **Commit 1 — Mã sản phẩm, Kiểm thử, Migration `V9`, Docker & CI Workflows (`Spec 019`)**:
   - Stage đúng các tệp thuộc allowlist `Spec 019` (`docs/database/DATA-MODEL.md` đi cùng `V9`) + hồ sơ `specs/019-core-hardening-db-ci/`.
   - Commit message chuẩn `FND §7.3`:
     ```text
     fix(backend): harden core security, v9 schema cleanup and fail-closed ci gates [BE-001][BE-005][BE-029][BE-032][OPS-001][QA-020]

     Selective-ports clean EBA-114 (VI/EN admin log search) and EBA-115
     (MigrationRunner PoolClient error listener) hunks from PR #103
     (commits ff5252d, 36ee14b by HoangNam2464) while preserving Terminal A.
     ```
2. **Commit 2 — `AGENTS.md` Pointer, Hồ sơ Điều phối Phương án D, Bàn giao `06/12` & Đặc tả `Spec 020` (`G0–G6`)**:
   - Stage `AGENTS.md`, `docs/DOCUMENTATION-HANDOFF.md`, `docs/mvp-scope/PO-SCOPE-DECISIONS.md`, `docs/architecture/ADR-003-FULL-COMPLETION-EXTENSIONS.md`, `docs/README.md`, `docs/master-execution/*` và `specs/020-rag-chunks-and-ai-review-study/*`:
     ```text
     docs(docs): add option-d master execution suite, 06-12 handoff and spec-020 plan
     ```
3. **Push → Mở PR về `develop` → Theo dõi `QG5` GitHub Actions CI xanh 100% → Thực thi `QG6` Merge (theo lệnh trực tiếp của PO) → Chạy `QG7` Retest trên `develop`**.
