# KẾ HOẠCH TỔNG THỂ PHƯƠNG ÁN D — FULL PRODUCT COMPLETION (PHIÊN BẢN ĐÃ PHÊ DUYỆT & ĐIỀU CHỈNH)

- **Ngày phê duyệt & cập nhật**: `06/12/2026`
- **Product Owner**: Nguyễn Hoàng Nam — **`[PO-ĐÃ-XÁC-NHẬN 2026-12-06]`**
- **Baseline xuất phát**: `origin/develop` @ `33d9aea5bc5af51b060f31c9c699a462c0d67670`
- **Tài liệu gốc chuẩn (`Q5`)**: [C1SE_65-EduBranch-AI-Proposal_V1.2.docx](file:///D:/CAPSTONE_2026/EduBranch-AI/docs/C1SE_65-EduBranch-AI-Proposal_V1.2.docx) (`SHA256: a85279c6a227345dee5d29bd7077e751eddfe92d557909e378ce44f309fac917`)
- **Định danh `THT154` (`Q6`)**: Giữ trạng thái `UNKNOWN` cho đến khi xác minh được danh tính thành viên thực tế.
- **Nguyên tắc kiểm soát phạm vi**:
  1. **Không chạy lại Full Product Audit** — kế thừa trực tiếp bằng chứng đã xác minh tại `33d9aea`.
  2. **Không refactor diện rộng ngoài yêu cầu đã duyệt** — không đổi tên hàng loạt thư mục (`components/ds/` → `ui/` hay di chuyển hàng loạt `pages/*` → `features/*`), không tách boilerplate repository tràn lan; chỉ chạm đúng các tệp phục vụ 10 chức năng Phương án D, `A1–E6`, `T1–T10`, 38 findings đã xác nhận và xóa đúng các tệp mã chết (`0` nơi import).
  3. **Đối chiếu Figma ngay trong từng Slice có giao diện** (tại Stage 0 Discover và cổng QG3 của chính Slice đó, sau khi kết nối Figma được khôi phục theo `Q7`), không dồn toàn bộ thiết kế về `SLICE-08`.
  4. **Đưa mọi chi tiết nghiệp vụ chưa chốt vào `/speckit-clarify`** của từng Slice (đặc biệt quy tắc bài nộp `Review Study` đối với `Case Versioning`), tuyệt đối không tự suy diễn.

---

## 1. Sơ đồ Phụ thuộc & Chuỗi Migration Tuần tự Thống nhất (`V9` → `V14`)

Để đảm bảo `MigrationRunner` không bao giờ gặp xung đột số thứ tự phiên bản (`V<n>`) giữa các nhánh phát triển, toàn bộ các gói có thay đổi schema CSDL được xếp theo **một trục phụ thuộc tuần tự duy nhất từ `V9` đến `V14`**, khớp 100% giữa sơ đồ và bảng đặc tả bên dưới:

```mermaid
flowchart TD
    S0["SLICE-00 (Không đổi DB): Sao lưu Toàn diện + Handoff 06/12 + Cập nhật PO-SCOPE-DECISIONS & Dự thảo ADR-003"] --> S1["SLICE-01 · Spec 019 [Migration V9]: Vá lỗi High Backend/Infra, Khóa bảo mật, Dọn bảng V1 legacy & Chuẩn bị CI (T6, T9)"]
    S1 --> S2["SLICE-02 · Spec 020 [Migration V10]: Token Chunking (T2), API/UI Đọc Chunks 02.7 (#2), Idempotency DB (T1), OpenAI Fallback (T3) & AI Sinh Review Study (#1)"]
    S1 --> S4["SLICE-04 · Spec 022 [Không thêm Migration]: Mã môn bắt buộc (B1), Lưu trữ & Khôi phục Khóa học GV/Admin (B2,B5,B6) & Tải lên lại 02.5b (B3)"]
    S2 --> S3["SLICE-03 · Spec 021 [Migration V11]: Admin duyệt GV (A1), Google/MS Login (#4,#5), Quên MK (#6), Remember Me (#7) & Mã SV/Khoa (A5)"]
    S3 --> S5["SLICE-05 · Spec 023 [Migration V12]: Case Versioning toàn trình (#10: D1–D4, Clarify C6) & Nút lùi REVIEWED->DRAFT"]
    S4 --> S5
    S5 --> S6["SLICE-06 · Spec 024 [Migration V13]: Điểm quyết định then chốt (C3), Trần Retry (C4), Feedback Branching cho SV (C5) & AI Gợi ý Nhận xét (#8: C8)"]
    S6 --> S7["SLICE-07 · Spec 025 [Migration V14]: Hạn nộp & Nộp muộn (E4,E6), Nhắc hạn In-App + Email (#9: E5) & Biểu đồ Admin 7d/30d (#3: E3)"]
    S7 --> S8["SLICE-08 · Spec 026 [Không thêm Migration]: Font Plus Jakarta Sans + Inter (T7), ErrorBoundary /500, Mobile Landing 390px, Xóa mã chết & Visual Baseline"]
    S8 --> S9["SLICE-09 · Spec 027 [Không thêm Migration]: WCAG 2.1 AA, Load Test, Chuẩn hóa Jira/Docs, Dọn Worktrees/PRs, Clean-Room Test, UAT & Pilot Release -> main"]
```

---

## 2. Bảng Đặc tả Thống nhất 10 Gói Triển khai (`SLICE-00` → `SLICE-09`)

| Gói / Spec Kit | Migration DB | Đối chiếu Figma trong Gói (`Q7`) | Phạm vi Nghiệp vụ, Kỹ thuật & Sửa lỗi (Không refactor tràn lan) |
|---|---|---|---|
| **`SLICE-00`**<br>*Sao lưu, Handoff `06/12` & Quy chuẩn* | *(Không)* | *(Không thay đổi UI)* | • Sao lưu `git bundle --all` + nén 19 worktrees (bảo mật `.env*`) + kiểm chứng khôi phục.<br>• Hoàn thành `DOCUMENTATION-HANDOFF.md` cho hạn `06/12` trên `33d9aea`.<br>• Ghi nhận quyết định Phương án D vào `PO-SCOPE-DECISIONS.md` (giữ nguyên lịch sử cũ) & soạn dự thảo `ADR-003`. |
| **`SLICE-01`**<br>`specs/019-core-hardening-db-ci`<br>*(Đang mở `G0–G6`)* | **`V9`**<br>`V9__legacy_cleanup_and_constraints.sql` | Đối chiếu frame `10.9` (`536:9348` Nhật ký hệ thống) cho hành vi tìm kiếm nhãn VI/EN (`EBA-114`); không đổi giao diện. | • Vá `BE-A01` (SQL fan-out Student Desk `07.2`), `BE-A03` (`FileInterceptor` `limits.fileSize` + magic bytes + `ParseUUIDPipe` + ingestion timeout), `BE-A04` (ẩn cổng `8000` AI khỏi host mặc định, chặn secret mẫu ở `production`, bảo toàn volume `casetree-ai_postgres_data`), `BE-A05` (fail-closed DB E2E), `BE-A06` (`RateLimiter` chống giả mạo `X-Forwarded-For`).<br>• Port chọn lọc 2 hunk từ PR #103: `EBA-115` (`MigrationRunner` error listener) & `EBA-114` (tìm kiếm log Admin `10.9` theo nhãn VI/EN).<br>• `T6` & `BE-A08`: Kiểm chứng 0 dòng rồi `DROP` 4 bảng V1 legacy (`simulation_sessions`, `student_arguments`, `debate_sessions`, `debate_messages`), thêm `UNIQUE` partial indexes cho `lecturer_feedback`, xóa thư mục thừa `infrastructure/postgres/migrations/`.<br>• `T9`, `GH-06` & `AI-A04`: Chuẩn bị sửa `.github/workflows/{ai-service-ci,frontend-ci,ci}.yml` (thêm `pgvector:pg16`, cổng `QA_LIVE` cho `test_live_flow2.py`, `l10n-approval-check --release`) và `eslint` Backend (`BE-A09`). |
| **`SLICE-02`**<br>`specs/020-rag-chunks-and-ai-review-study` | **`V10`**<br>`V10__generation_idempotency_and_chunk_meta.sql` | Đối chiếu & đồng bộ **`02.7`** (`483:15255` RAG Source Inspector) và **`07.5–07.7` / `03.1–03.3`** (AI Studio chọn sinh `REVIEW_STUDY`). | • **#1 (`C7`)**: AI tự động sinh `REVIEW_STUDY` bám nguồn tài liệu (`T5`) + giữ tạo thủ công.<br>• **#2 (`B4`)**: API `GET /api/v1/materials/:id/chunks` (chỉ Lecturer sở hữu) & giao diện xem đoạn trích thật trên màn `02.7`.<br>• **`T1` (`DEC-02`)**: Bảng `case_generation_requests` trong PostgreSQL chống tạo Case trùng.<br>• **`T2` (`DEC-03` / `AI-A03`)**: Chuẩn hóa chunking theo token (`tiktoken`) có overlap.<br>• **`T3` (`AI-A01`), `T4` (`AI-A02`), `T10` (`AI-A06, 07`)**: Sửa `OpenAIProvider` (`dimensions=768` + `json_object`), lưu `embedding_model` trên `document_chunks`, đồng bộ bậc thang timeout FE > BE > AI, tách `retrieval_query`, xóa `DebateAssistantException` & gói thừa. |
| **`SLICE-03`**<br>`specs/021-auth-oauth-recovery-verification` | **`V11`**<br>`V11__auth_verification_oauth_and_recovery.sql` | Đối chiếu & đồng bộ **`00.3–00.5`** (Login/Register/OAuth/Lecturer Pending), **`08`** (`483:20016..22430` 4 màn Quên/Đặt lại MK), **`09.1–09.2`** (Profile Mã SV/Khoa), **`10.3`** (Admin duyệt GV). | • **#4 & #5 (`A2, A3, A4`)**: Google Login & Microsoft Login; chọn `STUDENT` hoặc đăng ký `LECTURER` chờ duyệt; mọi email hợp lệ; trùng email bắt buộc xác minh quyền sở hữu trước khi liên kết.<br>• **#6 (`A6`)**: Quên & đặt lại mật khẩu qua liên kết email có thời hạn.<br>• **#7 (`A7`)**: `Remember Me` với thời hạn phiên và lưu trữ FE phù hợp.<br>• **`A1`**: Giảng viên mới đăng ký chờ Admin xác minh trước khi dùng quyền giảng viên.<br>• **`A5` (`FE-A02`), `E1`, `RUN-06`**: Lưu thật `student_code` & `department`; `ROLE_HOME.LECTURER = '/lecturer/dashboard'`; `/admin/*` đẩy đúng về `/admin/login`. |
| **`SLICE-04`**<br>`specs/022-course-archive-restore-materials` | *(Không thêm migration — dùng cột `courses` sẵn có)* | Đối chiếu & đồng bộ **`02.1–02.3`** (Form Mã môn học bắt buộc & hộp thoại lưu trữ/khôi phục), **`02.5b`** (`681:8904` nút *"Tải lên lại"*), **`10.5`** (Admin lưu trữ/khôi phục khóa học). | • **`B1`**: Mã môn học (`courseCode`) bắt buộc.<br>• **`B2` & `B3`**: Lưu trữ khóa học dùng nút thông thường + hộp thoại xác nhận; nhãn *"Tải lên lại"* cho tài liệu `FAILED`.<br>• **`B5` & `B6`**: Cả Giảng viên sở hữu và Admin đều lưu trữ & khôi phục được khóa học đã lưu trữ; chặn sửa khóa học khi đang lưu trữ. |
| **`SLICE-05`**<br>`specs/023-case-versioning` | **`V12`**<br>`V12__case_versioning_lineage.sql` | Đối chiếu & bổ sung thiết kế Figma cho **`03.4–03.7`** (Thanh phiên bản `v1, v2...`, lịch sử phiên bản, nút tạo phiên bản mới & nút lùi `REVIEWED → DRAFT`). | • **#10 (`D1–D4` & `C6`)**: Sửa Case đã có sinh viên học bắt buộc tạo phiên bản mới (`version + 1` ở `DRAFT`); sinh viên đang học tiếp tục trên phiên bản cũ; phiên bản mới phải qua đủ 4 bước duyệt trước khi xuất bản; lưu trữ & xem lại lịch sử phiên bản; giải quyết quan hệ với `C6` qua cổng Clarify.<br>• **`FE-A04` & `RUN-04`**: Thêm nút lùi `REVIEWED → DRAFT` trên `CaseGovernanceBar` và `aria-label` cho nút icon trên `03.4`. |
| **`SLICE-06`**<br>`specs/024-pedagogical-flows-ai-feedback` | **`V13`**<br>`V13__pivotal_nodes_and_attempt_limits.sql` | Đối chiếu & đồng bộ **`03.4`** (cờ điểm quyết định then chốt & giới hạn lượt làm), **`04.1–04.2b`** (nút AI gợi ý nhận xét), **`05.1–05.10`** (`C1, C2, C5` nhận xét GV trong Journey Review/Lịch sử/Phản tư), **`06.3`** (tên GV). | • **#8 (`C8`)**: AI gợi ý nháp nhận xét định tính cho Giảng viên (Zero AI Grading; giảng viên sửa, xác nhận và gửi).<br>• **`C1, C2`**: Chọn phương án rồi xác nhận trước khi chuyển bước; bố cục 2 cột desktop / 1 cột màn nhỏ.<br>• **`C3, C4`**: Lập luận bắt buộc ở điểm quyết định then chốt trong `Journey Review`; giới hạn số lần làm lại `Branching Study`.<br>• **`C5` (`BE-A02`) & `E2`**: Sinh viên xem nhận xét Branching trong `Journey Review` và mở lại từ Lịch sử/Phản tư; truy cập nhận xét từ trang tổng hợp và từng Case; trả `lecturerName` ở `06.3`; khóa sửa `reasoning` sau khi nộp `reflection`. |
| **`SLICE-07`**<br>`specs/025-deadlines-notifications-admin-chart` | **`V14`**<br>`V14__case_deadlines_and_notifications.sql` | Đối chiếu & thiết kế Figma cho **`10.2`** (Biểu đồ 7 ngày / 30 ngày), **`10.3`** (`R16`), **`03.4/03.6`** (cấu hình hạn nộp & chính sách nộp muộn), và **Khay thông báo In-App** trên `HeaderActions`. | • **#3 (`E3` & `FE-A03`)**: Biểu đồ hoạt động Admin `10.2` hỗ trợ `7 ngày` và `30 ngày` bằng dữ liệu thật; sửa `R16` cập nhật KPI tức thời trên `10.3`.<br>• **#9 (`E4, E5, E6`)**: Giảng viên đặt hạn nộp & cấu hình chính sách nộp muộn theo Case; thông báo nhắc hạn trong ứng dụng và qua Email. |
| **`SLICE-08`**<br>`specs/026-design-typography-figma-polish` | *(Không)* | Đồng bộ toàn cục Typography `Plus Jakarta Sans` + `Inter` trên Figma Design System (`445:239`), gỡ icon Dark Mode còn sót (`FIG-03`), cập nhật `MVP-FIGMA-REGISTER.md` (`FIG-04`) và bộ PNG Visual QA (`FIG-02`). | • **`T7, T8`**: Chuẩn hóa font `Plus Jakarta Sans` + `Inter` và giữ Light Theme Navy/Sky.<br>• **Sửa dứt điểm lỗi UI/L10N/Dead-code nhỏ**: `FE-A01` (3 class màu lỗi Tailwind v4), `FE-A05` (`ErrorBoundary` + `/500` + `tsx` devDep), `FE-A06` (xóa đúng 3 file mã chết `0` imports), `RUN-01` (tràn ngang `458px` Landing mobile `390px`), `RUN-05` (`"AI-assisted"` trên màn VI, từ cấm `"Simulation"`, `"1 steps"`, `document.title` đa ngôn ngữ, `30 STALE` L10N keys). |
| **`SLICE-09`**<br>`specs/027-qa-cleanup-pilot-release` | *(Không)* | Kiểm tra chéo lần cuối toàn bộ Frames Figma ↔ Web Runtime trước khi đóng băng Release. | • **QA tồn đọng**: `EBA-83` (`QA-018` WCAG 2.1 AA & đa trình duyệt), `EBA-81` (`QA-016` chiến dịch đo tải mới), chạy đủ `QA_LIVE` suites.<br>• **Quản trị, Cleanup & Bàn giao (`Q1..Q9`)**: Cập nhật 105 Jira issues đúng thực tế (`Q1, Q2`), xử lý đóng/lưu trữ `PR #102, #103, #111` (`Q3`), dọn 18 worktrees phụ về duy nhất `EduBranch-AI` (`Q4`), đồng bộ toàn bộ `README.md` & `docs/**` (`Q9`), bật Required Status Checks (`T9`), kiểm tra cài đặt từ kho sạch (`clean-room`), bàn giao Team Testing / UAT (`EBA-82`, `EBA-106`), triển khai Pilot Release cho Mentor (`EBA-84`) và mở Release PR `develop → main` (`Q8`). |

---

## 3. Danh mục Chi tiết Nghiệp vụ Đã Được PO Chốt Sớm Qua Batch Clarify (`06/12/2026`) Cho `SLICE-03` → `SLICE-07`

Toàn bộ 10 điểm làm rõ nghiệp vụ dưới đây đã được chốt ngày `06/12/2026` và phải được mã hóa thẳng vào các gói `Spec 021`–`Spec 025` mà không cần hỏi lại:

1. **`SLICE-05` (`Spec 023` — `Case Versioning` & `C6`)**:
   - **`C6 × Case Versioning`**: Áp dụng **1 bài nộp `Review Study` trên mỗi sinh viên cho mỗi tình huống gốc (`case_group_id`)**; việc giảng viên xuất bản phiên bản mới (`v2`) không tự động mở thêm lượt nộp mới.
   - **`D1–D4`**: Khi `v2` được xuất bản (`PUBLISHED`), sinh viên đã bắt đầu hoặc đã nộp bài trên `v1` tiếp tục học/xem lại trên `v1`, còn sinh viên mới bắt đầu sẽ vào `v2`. **Giữ nguyên quy trình duyệt Case 4 trạng thái (`DRAFT → REVIEWED → APPROVED → PUBLISHED`), tuyệt đối không thêm trạng thái vòng đời thứ 5** (dùng trường quan hệ dòng phiên bản để xác định bản xuất bản hiện hành).
2. **`SLICE-03` (`Spec 021` — `Auth, OAuth & Xác minh Giảng viên`)**:
   - **`A1`**: Giảng viên mới đăng ký thấy màn hình *"Pending Admin Verification"* riêng biệt; mọi quyền nghiệp vụ của giảng viên bị khóa cho đến khi được Admin xác minh.
   - **`A4` (Trùng email OAuth)**: Bắt buộc xác minh quyền sở hữu bằng mật khẩu hiện tại của tài khoản đó HOẶC liên kết xác nhận gửi qua email; tuyệt đối không tự động liên kết chỉ vì trùng địa chỉ email.
   - **`A7` (`Remember Me`)**: Không chọn = phiên `8 giờ`; có chọn = tối đa `30 ngày`, bắt buộc có cơ chế thu hồi phiên (`session revocation`) phía máy chủ.
3. **`SLICE-04` (`Spec 022` — `Courses & Materials — B1`)**:
   - **`B1`**: Các khóa học cũ đang thiếu `course_code` vẫn đọc và hiển thị bình thường; bắt buộc nhập `course_code` khi tạo mới khóa học hoặc khi bấm lưu chỉnh sửa khóa học; không tự ý sinh mã môn học giả cho dữ liệu cũ.
4. **`SLICE-06` (`Spec 024` — `Pedagogical Flows — C3, C4`)**:
   - **`C3`**: Lập luận tại điểm quyết định then chốt (`is_pivotal = true`) chỉ yêu cầu có nội dung khác rỗng sau khi `trim()` (tuân thủ `D6`, không đặt ngưỡng số ký tự tối thiểu tùy ý).
   - **`C4`**: Khi giảng viên giảm `max_attempts` xuống thấp hơn số lượt một sinh viên đã thực hiện, chỉ chặn tạo thêm lượt làm mới (`Retry`), bảo toàn nguyên vẹn lịch sử đã làm.
5. **`SLICE-07` (`Spec 025` — `Deadlines, Late Policy & Reminders — E5, E6`)**:
   - **`E5`**: Gửi thông báo nhắc hạn tự động (In-App + Email) tại hai mốc **trước `24 giờ`** và **trước `2 giờ`** so với `due_at`, bắt buộc có chống gửi trùng ở scheduler (`UNIQUE` delivery tracking).
   - **`E6`**: Giảng viên cấu hình theo từng Case một trong hai chính sách chuẩn: `ALLOW_LATE_WITH_TAG` (*Cho phép nộp muộn có nhãn Trễ hạn*) hoặc `CLOSE_AFTER_DEADLINE` (*Đóng cổng khi quá hạn*).

---

## 4. Ma trận Truy vết Khép kín 100% (38 Findings + Tasks Sai/Thiếu + Chức năng Hoãn + Điều kiện Kiểm thử)

### 4.1. Toàn bộ 38 Findings Kiểm toán → Gói Xử lý Đích danh
- **`SLICE-00`**: `DOC-02` (Handoff `06/12`), `DOC-07` (`Q5` chốt Proposal gốc), `GH-05` (sao lưu worktrees), `GH-08` (`Q6` `THT154` `UNKNOWN`).
- **`SLICE-01` (`Spec 019`)**: `BE-A01`, `BE-A03`, `BE-A04`, `BE-A05`, `BE-A06`, `BE-A08`, `BE-A09` (`eslint` & gói thừa BE), `GH-02` (port `EBA-114/115` từ PR #103), `GH-06` (CI workflows), `AI-A04` (`test_live_flow2.py`).
- **`SLICE-02` (`Spec 020`)**: `AI-A01` (OpenAI fallback), `AI-A02` (`F-RCV01-M1` timeout & `DEC-02` idempotency), `AI-A03` (`DEC-03` token chunking), `AI-A06` (`retrieval_query` & async parser/pool), `AI-A07` (xóa `DebateAssistantException` & gói thừa AI).
- **`SLICE-03` (`Spec 021`)**: `BE-A07` (OAuth, Forgot/Reset Password, `rememberMe`, duyệt GV), `FE-A02` (`RegisterPage` `studentId`/`department`), `RUN-06` (`/admin/login` redirect).
- **`SLICE-05` (`Spec 023`)**: `FE-A04` & `RUN-04` (nút `REVIEWED → DRAFT` & `aria-label` nút icon `03.4`).
- **`SLICE-06` (`Spec 024`)**: `BE-A02` (Student đọc feedback Branching), `AI-A05` (ghi rõ giới hạn/kiểm chứng phản biện AI), khóa sửa `reasoning` sau khi nộp `reflection` (`BE-A09` phần logic), `R05-FA-M01` (focus sau lỗi mạng trên `04.2b`).
- **`SLICE-07` (`Spec 025`)**: `FE-A03` / `RUN-02` (`R16` Admin Users KPI).
- **`SLICE-08` (`Spec 026`)**: `FIG-01` (`T7` font `Plus Jakarta Sans` + `Inter`), `FIG-02` (Visual QA baseline + màn Student), `FIG-03` (gỡ icon Dark Mode & copy cũ trên Figma), `FIG-04` (cập nhật Node ID `MVP-FIGMA-REGISTER.md`), `FIG-05` & `FIG-06` (`Q7` kết nối lại Figma), `FE-A01` (token màu lỗi Tailwind v4), `FE-A05` (`ErrorBoundary`, `/500`, `tsx` devDep), `FE-A06` (xóa 3 file mã chết & `30 STALE` keys), `RUN-01` (tràn ngang `458px` mobile Landing), `RUN-03` (xác minh UI Student Desk sau `BE-A01`), `RUN-05` (`"AI-assisted"`, `"Simulation"`, `"1 steps"`, `document.title`), `DOC-01` (sửa script chụp visual VI/EN & `/history`).
- **`SLICE-09` (`Spec 027`)**: `GH-01` (bật Required Status Checks trên GitHub Ruleset cùng PO), `GH-03` (lưu trữ/đóng PR #111), `GH-04` (Release PR `develop → main`), `GH-07` & `GH-09` (ghi nhận kiểm toán lịch sử), `JR-01..07` (chuẩn hóa toàn bộ 105 Jira issues, `review` category, `JIRA-KEY-MAP.md`, Defect Log), `DOC-03, 04, 05, 06` (sửa toàn bộ 129 link thoát/gãy, đồng bộ `PROJECT_OVERVIEW.md`, `README.md`, `DATA-FLOW.md`, `REQUIREMENT-TRACEABILITY.md`, `specs/001..027`).

### 4.2. Toàn bộ Các Task Thành viên Làm Sai/Thiếu & Điều kiện Kiểm thử Tồn đọng
1. **Nhóm 11 task FE chuyển `Done` thiếu QG7 (`JR-01`)**: `EBA-95` hoàn thiện biểu đồ thật ở `SLICE-07`; `EBA-92` sửa `BE-A01` ở `SLICE-01`; `EBA-94` sửa `FE-A01` ở `SLICE-08`; `EBA-56..61, 65, 93` rà soát từng AC qua `SLICE-06`/`08` và đối chiếu đóng chuẩn ở `SLICE-09` (`Q1`).
2. **Nhóm task đang `review` / `In Progress` / `To Do` (`39` issues)**:
   - Auth & OAuth (`EBA-3, 4, 5, 87, 101, 105`) → hoàn thiện trọn vẹn tại `SLICE-03` & `SLICE-08`.
   - Courses, Materials & RAG (`EBA-12, 15, 16, 17, 22, 23, 29, 30, 89`) → hoàn thiện tại `SLICE-01`, `SLICE-02`, `SLICE-04`.
   - Case Studio, Tree & Versioning (`EBA-35..39, 41, 43, 46, 47`) → hoàn thiện tại `SLICE-02` & `SLICE-05`.
   - Enrollment, Admin & Ops (`EBA-85, 90, 91, 96, 97, 99, 103, 104`) → hoàn thiện tại `SLICE-01`, `SLICE-04`, `SLICE-07`.
   - Learning Flows, Load, WCAG, UAT, Release & User Guide (`EBA-76, 77, 81, 82, 83, 84, 106`) → hoàn thiện tại `SLICE-06` & `SLICE-09`.
3. **Điều kiện kiểm thử tồn đọng từ RCV-01..05**: `43` bài Backend `QA_LIVE`, `12` bài AI live-stack, đo tải `QA-016` hiện hành, chi phí/token LLM thực tế, `R04-QG3-M02/M03`, `R05-FA-M01`, `F-RCV01-M1/L1/L2` và `5` điều kiện ẩn danh CSV Rubric → kiểm chứng và đóng bằng bằng chứng thực thi trong `SLICE-02`, `SLICE-06`, `SLICE-08` và `SLICE-09`.
