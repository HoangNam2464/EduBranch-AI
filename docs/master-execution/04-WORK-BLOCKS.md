# EDUBRANCH MASTER EXECUTION — 04. SIX WORK BLOCKS & POST-CODE ROADMAP

> - **Document Class**: `[MASTER EXECUTION ORCHESTRATION]`
> - **Mục đích**: Quy hoạch chi tiết 6 Khối công việc (`BLOCK 01` → `BLOCK 06`, ánh xạ `Spec 019` → `Spec 027`, chuỗi Migration `V9` → `V14`) và 6 Giai đoạn đồng bộ – bàn giao – triển khai online hướng tới lễ bảo vệ **15/12/2026**.

---

## 1. Bảng Tổng quan 6 Khối Công việc (`BLOCK 01` → `BLOCK 06`)

| Block | Gói Spec Kit | Migration | Trọng tâm Nghiệp vụ & Kỹ thuật | Trạng thái Hiện tại (`06/12/2026`) |
|---|---|---|---|---|
| **BLOCK 01**<br>*Core Foundation* | **`Spec 019`**<br>`019-core-hardening-db-ci` | **`V9`** | Vá dứt điểm `BE-A01` (`Q19-1 → B`), `BE-A03` (`Q19-2 → A` + `F-01`, `F-07`), `BE-A04` (`Q19-3 → A` + `F-03`, `F-06`), `BE-A05` (`F-04`), `BE-A06` (`F-02`), `BE-A08`, `BE-A09`, `Rule B1`, port `EBA-114` & `EBA-115` từ PR `#103`, dọn 4 bảng V1 legacy + `UNIQUE` index `lecturer_feedback`, chuẩn hóa 4 CI workflows (`T9`). | **`QG1 + QG2 + QG3 PASS` (`L10N Release PASS`)** — Đang chạy live tại `http://127.0.0.1:55175`, sẵn sàng để PO nghiệm thu trực tiếp & cấp quyền `QG4–QG7` (commit, PR, CI, merge `develop`). |
| **BLOCK 02**<br>*AI & RAG Completion* | **`Spec 020`**<br>`020-rag-chunks-and-ai-review-study` | **`V10`** | **(1)** AI sinh `Review Study` bám nguồn tài liệu (`C7`, `T5`); **(2)** API `GET /materials/:id/chunks` & UI màn `02.7` RAG Source Inspector (`B4`); bảng `case_generation_requests` chống sinh Case trùng (`T1`/`DEC-02`); chunking `600/100` tokens phù hợp model (`T2`/`DEC-03`); sửa `OpenAIProvider` `768d` + `json_object` & cột `embedding_model` cấm trộn không gian vector (`T3`/`AI-A01`); đồng bộ bậc thang timeout `FE 90s > BE 65s > AI 45s` (`T4`/`AI-A02`); tách `retrieval_query`, `asyncpg.Pool`, `asyncio.to_thread` & dọn `DebateAssistantException` (`T10`, `AI-A06, 07`). | **`G0–G6 ANALYZE PASS` (`0` lỗi, `0` câu hỏi mở)** — Trọn bộ 10 tệp Spec Kit tại `specs/020-rag-chunks-and-ai-review-study/` sẵn sàng triển khai ngay khi PO cấp **`G7 Authorization`**. |
| **BLOCK 03**<br>*Auth & Course Management* | **`Spec 021`** + **`Spec 022`** | **`V11`** *(Spec 021)*<br>*(0 migration ở Spec 022)* | **`Spec 021`**: **(4)** Google Login & **(5)** Microsoft Login (`A2–A4`); **(6)** Quên & đặt lại mật khẩu qua email (`A6`); **(7)** `Remember Me` `8h`/`30d` có thu hồi phiên (`A7`); màn chờ Admin xác minh giảng viên mới (`A1`/`OPD-008`); lưu thật Mã SV & Khoa (`A5`/`FE-A02`); `ROLE_HOME.LECTURER = '/lecturer/dashboard'` (`E1`); sửa `/admin/*` redirect về `/admin/login` (`RUN-06`).<br>**`Spec 022`**: Mã môn học bắt buộc khi tạo/sửa, giữ đọc bình thường khóa cũ không sinh mã giả (`B1`); lưu trữ & khôi phục khóa học cho cả GV sở hữu & Admin (`B2, B5, B6`); nút *"Tải lên lại"* trên `02.5b` (`B3`) + sửa nhãn lỗi modal upload (`UI-MAT-01`). | **Đã chốt toàn bộ Clarify (`A1, A4, A7, B1`) & Tiền trạm mã nguồn** — Sẵn sàng mở `G0–G6` ngay sau `BLOCK 02` (`Spec 022` không có migration, hoàn toàn độc lập với `V10/V11`). |
| **BLOCK 04**<br>*Learning Experience Completion* | **`Spec 023`** + **`Spec 024`** + **`Spec 025`** | **`V12`** *(023)*<br>**`V13`** *(024)*<br>**`V14`** *(025)* | **`Spec 023`**: **(10)** `Case Versioning` toàn trình (`D1–D4`, quan hệ với `C6`), nút lùi `REVIEWED → DRAFT` (`FE-A04`) & `aria-label` nút icon `03.4` (`RUN-04`).<br>**`Spec 024`**: **(8)** AI gợi ý nháp nhận xét định tính cho GV (`C8`, Zero AI Grading); SV đọc nhận xét Branching ở Journey Review/Lịch sử/Phản tư (`C5`/`BE-A02`, `E2`); xác nhận trước khi chuyển bước & bố cục 2 cột (`C1, C2`); điểm quyết định then chốt bắt buộc lập luận (`C3`); giới hạn số lần Retry (`C4`); trả `lecturerName` ở `06.3`; khóa sửa `reasoning` sau `reflection`; sửa focus `04.2b` (`R05-FA-M01`).<br>**`Spec 025`**: **(3)** Biểu đồ hoạt động Admin `7 ngày` / `30 ngày` bằng dữ liệu thật (`E3`) + sửa KPI `10.3` (`R16`/`FE-A03`); **(9)** Hạn nộp, chính sách nộp muộn & Thông báo nhắc hạn In-App + Email (`E4, E5, E6`). | **Chờ chuỗi Migration `V12 → V13 → V14`**; câu hỏi `Clarify` của cả 3 Spec đã được tổng hợp sẵn trong hồ sơ điều phối để PO chốt sớm. |
| **BLOCK 05**<br>*Synchronization & Cleanup* | **`Spec 026`** + *Phần quản trị `Spec 027`* | *(Không)* | Chuẩn hóa font `Plus Jakarta Sans` + `Inter` (`T7`/`FIG-01`); sửa token màu lỗi Tailwind v4 (`FE-A01`), `ErrorBoundary` + `/500` + `tsx` (`FE-A05`), tràn ngang mobile Landing `390px` (`RUN-01`), `"Lượt làm #1"` & tràn viền thẻ KPI trên Bàn học `EN 1024px` (`UI-SD-01`, `UI-SD-02`), `"AI-assisted"` / `"Simulation"` / `"1 steps"` / `document.title` (`RUN-05`), xóa 3 file mã chết & `30 STALE` keys (`FE-A06`); đồng bộ Figma (`FIG-02..06`), đối chiếu 105 Jira issues (`JR-01..07`), sửa 129 link tài liệu (`DOC-01, 03..06`), xử lý đóng/lưu trữ `PR #102, #103, #111`, dọn worktrees phụ về duy nhất `D:/CAPSTONE_2026/EduBranch-AI`, và khôi phục Docker chính (`localhost:5173`, xử lý lệch checksum `V6` an toàn không xóa DB). | **Chờ sau `BLOCK 04`** (một số mục độc lập như chuẩn bị bản đồ link docs/Jira có thể dọn cuốn chiếu trong từng Block). |
| **BLOCK 06**<br>*Acceptance, Handoff & Release* | *Phần Release `Spec 027`* | *(Không)* | Chạy đủ bộ `QA_LIVE` (`43` BE + `3` AI), đo tải hiệu năng có AI thật (`QA-016`/`EBA-81`), kiểm toán trợ năng WCAG 2.1 AA (`QA-018`/`EBA-83`), kiểm thử cài đặt từ repo sạch (`clean-room`) & diễn tập sao lưu/khôi phục dữ liệu (`QA-019`/`EBA-84`); bàn giao source & kịch bản test cho 5 thành viên + thông tin cuối cập nhật Word/Excel (`QA-024`/`EBA-106`); thực hiện Team Testing & UAT người dùng thật (`QA-017`/`EBA-82`), sửa lỗi cuối theo batch; triển khai Pilot Release online cho Mentor trải nghiệm; mở Release PR `develop → main` (`GH-04`) và hoàn tất bộ hồ sơ bảo vệ **15/12/2026**. | **Giai đoạn đích sau `BLOCK 05`** *(Tuyệt đối không tự ghi nhận hoàn thành UAT hay Mentor Review khi chưa có người thật tham gia)*. |

---

## 2. Mười điều kiện bắt buộc để đóng một Block (`Directive §11`)

1. `100%` nhiệm vụ trong phạm vi đã duyệt của Block được hoàn tất.
2. Toàn bộ findings thuộc Block được khắc phục triệt để (hoặc ghi nhận minh bạch kèm điều kiện được PO chấp thuận).
3. Vượt qua `QG2 — Independent Review` bởi thực thể độc lập với Implementer (`24/24` hoặc `100%` checklist).
4. Đạt toàn bộ kiểm thử kỹ thuật (`lint`, `build`, `unit`, `fail-closed DB E2E`, `pytest`, `l10n-approval-check --release`).
5. Đạt `QG3 — Browser First Acceptance` bằng thao tác thật trên trình duyệt Chrome với 6 dịch vụ Docker chạy khỏe.
6. Xác minh lưu trữ dữ liệu bền vững sau reload/re-login và phân quyền RBAC/ownership/INV-01 chặt chẽ.
7. Đạt đầy đủ chuỗi `QG1 → QG7` (bao gồm GitHub Actions CI xanh trên PR tại `QG5` và retest trên `develop` tại `QG7`).
8. Cập nhật đồng bộ tài liệu kỹ thuật, `record.md`, `06-MASTER-COMPLETION-REGISTER.md` và `07-EXECUTION-STATE.yaml`.
9. Duy trì phiên bản hệ thống đang chạy ổn định kèm URL và tài khoản học thuật để PO kiểm tra trực tiếp.
10. Đã có xác nhận phê duyệt hợp lệ của PO tại các cổng bắt buộc (`G0`, `G7`, `QG4`, `QG6`).

---

## 3. Bản Đồ Tiền Trạm Sẵn Sàng Cho `BLOCK 03` (`Spec 021` & `Spec 022` — Pre-Staged Discover)

- **`Spec 022` (`022-course-archive-restore-materials` — `0` Migration, độc lập CSDL)**:
  - *Backend*: `backend/src/modules/course/{course.controller.ts, course.service.ts, dto/create-course.dto.ts, dto/update-course.dto.ts}` (mở quyền `PATCH /courses/:courseId/archive` cho cả `LECTURER` sở hữu & `ADMIN` theo `B5`, bổ sung `PATCH /courses/:courseId/restore` theo `B6`, bắt buộc `@IsNotEmpty()` cho `courseCode` khi tạo/sửa theo `B1` nhưng giữ đọc bình thường bản ghi cũ thiếu mã) + `backend/src/modules/admin/admin.controller.ts` / `admin.service.ts` (`10.5`).
  - *Frontend*: `CoursesPage.tsx`, `CourseDetailPage.tsx` (`B2` nút lưu trữ/khôi phục + hộp thoại xác nhận), `MaterialsPage.tsx` (`B3` nút *"Tải lên lại"* trên `02.5b` + sửa `UI-MAT-01` thông báo lỗi `400` trên modal upload), `AdminCoursesPage.tsx` (`10.5`).
- **`Spec 021` (`021-auth-oauth-recovery-verification` — Migration `V11`)**:
  - *Migration `V11`*: Thêm cột `lecturer_verified_at` / `verification_status`, `student_code`, `department` trên `users`, bảng `user_oauth_accounts`, `auth_sessions` (hỗ trợ `8h` / `30d` kèm `revoked_at` theo `A7`), `password_reset_tokens` & `oauth_link_verifications` (`A4`, `A6`).
  - *Backend*: `backend/src/modules/auth/*`, `backend/src/common/mail/*` (`nodemailer` + Mailpit dev), `backend/src/modules/admin/*` (duyệt giảng viên `10.3`).
  - *Frontend*: `LoginPage.tsx`, `RegisterPage.tsx` (`A5` `FE-A02`), màn riêng `LecturerPendingVerificationPage.tsx` (`A1`), `OAuthCallbackPage.tsx` / xác minh trùng email (`A4`), `ForgotPasswordPage.tsx` & `ResetPasswordPage.tsx` (`08`), `PrivateRoute.tsx` + Admin logout (`RUN-06` / `UI-ADM-01` chuyển hướng `/admin/login`), `paths.ts` (`E1` `ROLE_HOME.LECTURER = '/lecturer/dashboard'`).

## 4. Bản Đồ Tiền Trạm Sẵn Sàng Cho `BLOCK 04` (`Spec 023`, `Spec 024`, `Spec 025` — Pre-Staged Discover)

- **`Spec 023` (`023-case-versioning` — Migration `V12`)**:
  - *Migration `V12`*: Bổ sung `case_group_id UUID`, `parent_case_id UUID` và `UNIQUE (case_group_id, version)` trên `cases`, giữ nguyên 4 trạng thái `DRAFT → REVIEWED → APPROVED → PUBLISHED` (`D1–D4`), kiểm tra `1` bài nộp `Review Study` / SV / `case_group_id` (`C6`).
  - *Backend & Frontend*: `backend/src/modules/case/*`, `backend/src/modules/review-study/*`, `CaseReviewPage.tsx`, `CaseGovernanceBar.tsx` (thêm nút lùi `REVIEWED → DRAFT` `FE-A04` + thanh phiên bản & lịch sử phiên bản + `aria-label` `RUN-04`).
- **`Spec 024` (`024-pedagogical-flows-ai-feedback` — Migration `V13`)**:
  - *Migration `V13`*: Thêm `is_pivotal BOOLEAN NOT NULL DEFAULT FALSE` trên `case_nodes` (`C3`) và `max_attempts INTEGER NULL` trên `cases` (`C4`).
  - *Backend, AI & Frontend*: `POST /internal/v1/feedback-assist/suggest` + `POST /api/v1/lecturer-feedback/suggest` (`C8` Zero AI Grading), trả `lecturerFeedback` cho `Branching Study` (`BE-A02`/`C5`), trả `lecturerName` ở `06.3`, trả `courseName` cho direct-link `PUBLISHED` (`UI-DC-01`), khóa `PUT /reasoning/*` sau `reflection` (`BE-A09`), chọn rồi xác nhận phương án & bố cục 2 cột (`C1, C2`), sửa focus `04.2b` (`R05-FA-M01`).
- **`Spec 025` (`025-deadlines-notifications-admin-chart` — Migration `V14`)**:
  - *Migration `V14`*: Thêm `due_at TIMESTAMPTZ NULL`, `late_policy VARCHAR(32)` (`ALLOW_LATE_WITH_TAG` | `CLOSE_AFTER_DEADLINE` — `E4, E6`) trên `cases`, bảng `notifications` & `notification_deliveries` chống gửi trùng mốc `24h` & `2h` (`E5`).
  - *Backend & Frontend*: `backend/src/modules/notification/*` (scheduler có `pg_try_advisory_lock`), `backend/src/modules/admin/*` (chuỗi dữ liệu biểu đồ `7 ngày` / `30 ngày` cho `10.2` — `E3`), `AdminDashboardPage.tsx`, `AdminUsersPage.tsx` (sửa KPI nhảy tức thời `R16` / `FE-A03`), khay thông báo In-App trên `HeaderActions.tsx`.
