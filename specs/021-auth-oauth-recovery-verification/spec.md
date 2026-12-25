# Feature Specification: Xác thực Google/Microsoft OAuth, Khôi phục Mật khẩu, `Remember Me` Có Thu hồi Phiên, Admin Xác minh Giảng viên & Hồ sơ Học thuật (SLICE-03 / Spec 021)

**Feature Branch**: `feature/auth-oauth-recovery-verification`

**Created**: `2026-12-06`

**Status**: `G0–G6 Completed (Analyze PASS)` — Awaiting Product Owner `G7` Implementation Authorization

**Input**: User description: "BLOCK 03 / SLICE-03 / Spec 021 thuộc Phương án D — Full Product Completion: hoàn thiện Google Login (#4), Microsoft Login (#5) kèm chọn vai trò (A2), chấp nhận mọi email hợp lệ (A3) và bắt buộc xác minh quyền sở hữu khi trùng email (A4); Quên & đặt lại mật khẩu qua liên kết email có thời hạn (#6, A6); Remember Me 8h/30d có thu hồi phiên (#7, A7); màn chờ Admin xác minh tài khoản Giảng viên mới khóa toàn bộ quyền nghiệp vụ GV cho đến khi được duyệt (A1 / OPD-008); lưu thật Mã sinh viên & Khoa kèm dịch danh mục Khoa sang EN (A5 / D-04 / FE-A02); chốt ROLE_HOME.LECTURER = '/lecturer/dashboard' (E1); và sửa điều hướng /admin/* chưa đăng nhập & nút Đăng xuất Admin về đúng /admin/login (RUN-06 + UI-ADM-01)."

## Clarifications

### Session 2026-12-06 (Confirmed by Product Owner in Option D & Batch Clarify — `0` Open Clarifications Remain)

- **Q**: Trải nghiệm và ranh giới quyền của Giảng viên mới tự đăng ký (`A1` / `OPD-008`) trước khi được Quản trị viên xác minh là gì? → **A**: Hiển thị **màn hình riêng biệt *"Pending Admin Verification"* (`/lecturer/pending-verification`)** ngay sau khi đăng ký/đăng nhập; **khóa cứng `100%` quyền nghiệp vụ giảng viên ở cả Giao diện lẫn Backend Guard (`403 LECTURER_NOT_VERIFIED`)** cho đến khi Admin xác minh trên màn `10.3`. Các tài khoản Giảng viên đã tồn tại trước Migration `V11` được giữ trạng thái `VERIFIED` để không gián đoạn dữ liệu hiện có. `[PO-ĐÃ-XÁC-NHẬN: OPT-D A1, Batch Clarify 2026-12-06]`
- **Q**: Khi người dùng đăng nhập Google hoặc Microsoft mà địa chỉ email trùng với một tài khoản đã tồn tại trên hệ thống nhưng chưa từng liên kết provider đó (`A4`), hệ thống xử lý thế nào? → **A**: **Tuyệt đối không tự động gộp/đăng nhập chỉ vì trùng email.** Hệ thống trả trạng thái `LINK_VERIFICATION_REQUIRED` và cho phép người dùng xác minh quyền sở hữu bằng **một trong hai cách**: (1) nhập mật khẩu hiện tại của tài khoản đó, **HOẶC** (2) nhận liên kết xác nhận một lần có thời hạn gửi tới chính hộp thư đó (hỗ trợ cả tài khoản ban đầu tạo từ provider OAuth kia không có mật khẩu). `[PO-ĐÃ-XÁC-NHẬN: OPT-D A4, Batch Clarify 2026-12-06]`
- **Q**: Thời hạn phiên đăng nhập của tùy chọn `Remember Me` (`A7`) và cơ chế thu hồi phiên được quy định như thế nào? → **A**: Không chọn `Remember Me` = **`8 giờ`**; có chọn `Remember Me` = tối đa **`30 ngày`**, **bắt buộc đi kèm cơ chế thu hồi phiên (`session revocation`) ở phía máy chủ** (đăng xuất, đổi/đặt lại mật khẩu hoặc bị Admin khóa tài khoản đều vô hiệu hóa phiên ngay lập tức). `[PO-ĐÃ-XÁC-NHẬN: OPT-D A7, Batch Clarify 2026-12-06]`
- **Q**: Phạm vi chấp nhận tên miền email khi đăng ký và đăng nhập OAuth (`A3` / `PSD-09`)? → **A**: Chấp nhận **mọi địa chỉ email hợp lệ** (tài khoản Google cá nhân/tổ chức và Microsoft cá nhân/tổ chức `common` tenant); riêng cổng `/admin/login` giữ nguyên chỉ đăng nhập bằng mật khẩu, không có tự đăng ký hay nút mạng xã hội. `[PO-ĐÃ-XÁC-NHẬN: OPT-D A3, PSD-09]`

---

### User Story 1 - Đăng nhập / Đăng ký bằng Google & Microsoft Kèm Chống Chiếm đoạt Tài khoản Trùng Email (Priority: P1)

Người học và Giảng viên trên trang Đăng nhập (`00.3`) và Đăng ký (`00.4–00.5`) có thể bấm nút **Google** hoặc **Microsoft** để xác thực nhanh. Nếu là người dùng mới, hệ thống cho phép chọn vai trò (`Sinh viên` nhập Mã SV hoặc `Giảng viên` chọn Khoa và chuyển vào trạng thái chờ Admin xác minh). Nếu email từ Google/Microsoft trùng với một tài khoản đã có sẵn mà chưa liên kết provider đó, hệ thống chặn tự động gộp và yêu cầu xác minh quyền sở hữu bằng mật khẩu hiện tại hoặc liên kết xác nhận qua email trước khi nối tài khoản.

**Why this priority**: Hoàn thiện 2 chức năng bắt buộc `#4` và `#5` của Phương án D (`BE-034`/`EBA-101`, `QA-023`/`EBA-105`, `BE-A07`) với chuẩn an ninh chống chiếm đoạt tài khoản (`Account Pre-hijacking Defense`).

**Independent Test**: Bấm đăng nhập Google/Microsoft trên trình duyệt → hoàn tất luồng OIDC → chọn vai trò mới và kiểm tra tạo tài khoản thành công; tạo trước 1 tài khoản mật khẩu `a@vku.udn.vn`, sau đó đăng nhập OAuth cùng email `a@vku.udn.vn` → xác nhận bị dừng ở màn xác minh sở hữu (`LINK_VERIFICATION_REQUIRED`), thử sai mật khẩu bị từ chối `401`, nhập đúng mật khẩu (hoặc bấm link xác nhận trong email/Mailpit) thì liên kết thành công vào `user_oauth_accounts` và các lần sau đăng nhập thẳng.

**Acceptance Scenarios**:

1. **Given** người dùng chưa có tài khoản bấm nút Google hoặc Microsoft và xác thực OIDC hợp lệ, **When** người dùng chọn vai trò `STUDENT` (nhập `studentCode`) hoặc `LECTURER` (chọn `department`) ở bước hoàn tất đăng ký OAuth, **Then** hệ thống tạo bản ghi `users` + `user_oauth_accounts`, cấp phiên JWT hợp lệ và đưa `STUDENT` tới `/student/desk` hoặc đưa `LECTURER` mới tới màn `/lecturer/pending-verification`. `[PO-ĐÃ-XÁC-NHẬN: OPT-D A1, A2, A3, A5]`
2. **Given** tài khoản `sv@vku.udn.vn` đã tồn tại (tạo bằng mật khẩu hoặc bằng provider OAuth khác) nhưng chưa liên kết Google, **When** người dùng đăng nhập Google với email `sv@vku.udn.vn`, **Then** hệ thống không cấp JWT ngay mà trả yêu cầu xác minh sở hữu; chỉ sau khi xác minh thành công bằng mật khẩu hiện tại hoặc liên kết xác nhận gửi tới `sv@vku.udn.vn`, dòng liên kết mới được ghi vào `user_oauth_accounts`. `[PO-ĐÃ-XÁC-NHẬN: OPT-D A4]`

---

### User Story 2 - Quên & Đặt lại Mật khẩu Qua Email Có Thời hạn và `Remember Me` Có Thu hồi Phiên (Priority: P1)

Người dùng quên mật khẩu có thể nhập email tại `/forgot-password` (`08` — `483:20016`) để nhận liên kết đặt lại mật khẩu một lần có hiệu lực `30 phút` và đặt mật khẩu mới tại `/reset-password` (`483:22430`), tự động thu hồi toàn bộ phiên cũ. Khi đăng nhập tại `/login` (`00.3`), người dùng không tích `Remember Me` nhận phiên `8 giờ` (lưu `sessionStorage`), tích `Remember Me` nhận phiên `30 ngày` (lưu `localStorage`), và khi bấm **Đăng xuất** phiên đó bị thu hồi ngay trên máy chủ.

**Why this priority**: Hoàn thiện chức năng `#6` và `#7` của Phương án D (`OPT-D A6, A7`, `BE-A07`), thay thế hoàn toàn thông báo tạm *"Chưa khả dụng"* hiện tại trên màn `08`.

**Independent Test**: Nhập email hợp lệ ở `/forgot-password` → kiểm tra nhận được thư đặt lại mật khẩu (qua SMTP/Mailpit) → mở liên kết `/reset-password?token=...`, đặt mật khẩu mới → xác nhận token cũ dùng lại lần 2 bị từ chối `400`, phiên cũ bị thu hồi `401`, đăng nhập bằng mật khẩu mới thành công; kiểm tra đăng nhập có/không tích `Remember Me` (`expiresIn = 28800` vs `2592000`) và bấm Đăng xuất làm token cũ mất hiệu lực ngay trên API `GET /api/v1/auth/me`.

**Acceptance Scenarios**:

1. **Given** người dùng gửi yêu cầu tại `/forgot-password` với bất kỳ email nào (tồn tại hoặc không tồn tại), **When** hệ thống xử lý, **Then** API luôn trả phản hồi thành công đồng nhất (chống dò email), chỉ gửi thư chứa liên kết token một lần (`30 phút`, lưu băm `SHA-256` trong DB) nếu tài khoản tồn tại và đang hoạt động; khi đặt lại mật khẩu thành công, toàn bộ phiên đang mở của người dùng đó bị thu hồi ngay lập tức. `[PO-ĐÃ-XÁC-NHẬN: OPT-D A6, A7]`
2. **Given** người dùng đăng nhập với `rememberMe = false` hoặc `rememberMe = true`, **When** xác thực thành công, **Then** Backend tạo bản ghi `auth_sessions` với thời hạn tương ứng `8 giờ` hoặc `30 ngày`, gắn `sid` vào JWT, và khi người dùng gọi `POST /api/v1/auth/logout` (hoặc bị Admin khóa), mọi lời gọi API tiếp theo mang JWT đó đều bị từ chối `401 Unauthorized`. `[PO-ĐÃ-XÁC-NHẬN: OPT-D A7]`

---

### User Story 3 - Cổng Admin Xác minh Giảng viên Mới, Lưu Mã SV/Khoa Song ngữ & Chuẩn hóa Điều hướng (Priority: P1)

Giảng viên mới đăng ký (qua form hoặc OAuth) được đưa vào màn hình riêng `/lecturer/pending-verification` và bị chặn toàn bộ thao tác tạo khóa học, tài liệu, tình huống cho đến khi Quản trị viên xác minh trên màn Quản lý người dùng (`10.3`). Form Đăng ký (`00.4–00.5`) và Hồ sơ (`09.1–09.2`) lưu thật **Mã sinh viên** (`student_code`) và **Khoa/Bộ môn** (`department`) với danh mục Khoa hiển thị đúng ngôn ngữ `VI`/`EN`. Đồng thời, Giảng viên đã xác minh đăng nhập vào thẳng `/lecturer/dashboard` (`E1`), còn mọi truy cập chưa đăng nhập vào `/admin/*` hoặc bấm **Đăng xuất** từ cổng Admin đều chuyển về đúng `/admin/login` (`RUN-06`, `UI-ADM-01`).

**Why this priority**: Thực thi nghiêm ngặt `OPT-D A1, A5, E1` và đóng dứt điểm các findings `FE-A02`, `RUN-06`, `UI-ADM-01`.

**Independent Test**: Đăng ký tài khoản Giảng viên mới có chọn Khoa → xác nhận vào màn `/lecturer/pending-verification` và gọi `POST /api/v1/courses` nhận `403`; đăng nhập Admin mở `10.3`, bấm **Xác minh giảng viên** → tải lại bên Giảng viên xác nhận vào thẳng `/lecturer/dashboard` và tạo được khóa học; đăng ký Sinh viên mới có Mã SV → kiểm tra `/student/profile` hiển thị đúng Mã SV đã lưu ở cả `VI` và `EN`; bấm Đăng xuất từ `/admin/settings` xác nhận về `/admin/login`.

**Acceptance Scenarios**:

1. **Given** tài khoản `LECTURER` mới đăng ký có `lecturer_verification_status = 'PENDING'`, **When** đăng nhập hoặc gọi bất kỳ API nghiệp vụ giảng viên nào, **Then** giao diện chỉ cho phép ở màn `/lecturer/pending-verification` và Backend chặn mọi API nghiệp vụ giảng viên với HTTP `403` cho tới khi Admin chuyển trạng thái sang `'VERIFIED'` trên màn `10.3`. `[PO-ĐÃ-XÁC-NHẬN: OPT-D A1, OPD-008]`
2. **Given** người dùng đăng ký `STUDENT` (nhập `studentCode`) hoặc `LECTURER` (chọn `department` ở cả `VI` và `EN`), **When** hoàn tất đăng ký và mở trang Hồ sơ (`09.1–09.2`), **Then** `studentCode` và `department` được lưu thật trong bảng `users`, hiển thị và cập nhật được trên hồ sơ cá nhân mà không còn bất kỳ chuỗi Khoa tiếng Việt cứng nào khi chuyển sang tiếng Anh. `[PO-ĐÃ-XÁC-NHẬN: OPT-D A5 / D-04, FE-A02, AGENTS Rule 12]`
3. **Given** người dùng chưa đăng nhập mở `/admin/logs` hoặc Quản trị viên đang đăng nhập bấm nút **Đăng xuất** trên thanh điều hướng Admin, **When** chuyển hướng diễn ra, **Then** trình duyệt luôn đưa về `/admin/login` (thay vì `/login`); đồng thời `ROLE_HOME.LECTURER` trỏ cố định về `/lecturer/dashboard`. `[PO-ĐÃ-XÁC-NHẬN: OPT-D E1, RUN-06, UI-ADM-01]`

---

### Edge Cases

- **Thiếu cấu hình OAuth Client ID trên môi trường local chưa khai báo biến**: Nếu `GOOGLE_CLIENT_ID` hoặc `MICROSOFT_CLIENT_ID` trống, API trả `503 OAUTH_PROVIDER_NOT_CONFIGURED` rõ ràng (giao diện hiện thông báo đơn ngữ chuẩn, không crash trắng trang) và các luồng mật khẩu/email/xác minh GV vẫn chạy độc lập `100%`.
- **Liên kết đặt lại mật khẩu hoặc xác minh gộp OAuth hết hạn / bấm lần 2**: Trả `400 TOKEN_EXPIRED_OR_USED`, màn `08` hiển thị đúng trạng thái hết hạn kèm nút yêu cầu gửi lại liên kết mới.
- **Giảng viên đang mở phiên làm việc thì bị Admin từ chối xác minh hoặc khóa tài khoản**: Phiên bị chặn tức thời ở lần gọi API tiếp theo (`403` / `401`).

---

## Requirements

### Functional Requirements

- **FR-001 (`Google & Microsoft OIDC` — `#4, #5`, `A2, A3`)**: Backend Gateway PHẢI cung cấp các endpoints khởi tạo/xác thực OAuth 2.0 / OIDC cho Google và Microsoft Entra (`common` tenant, mọi email hợp lệ), hoàn tất chọn vai trò lần đầu (`STUDENT` hoặc `LECTURER` chờ duyệt) và phát hành JWT nội bộ của EduBranch-AI; cổng `/admin/login` không hiển thị và không chấp nhận OAuth.
- **FR-002 (`Email Collision Ownership Verification` — `A4`)**: Khi email OAuth trùng với tài khoản `users` hiện có chưa liên kết provider đó, Gateway PHẢI chặn tự động đăng nhập, trả `LINK_VERIFICATION_REQUIRED` kèm ticket ngắn hạn, và chỉ ghi vào `user_oauth_accounts` sau khi người dùng xác minh thành công bằng mật khẩu hiện tại HOẶC liên kết xác nhận một lần qua email (`15 phút`).
- **FR-003 (`Password Reset via Email` — `#6`, `A6`)**: Backend PHẢI cung cấp `POST /api/v1/auth/forgot-password` (chống dò tài khoản, giới hạn tần suất `RateLimiterGuard`, gửi email qua `MailService` chứa liên kết token `30 phút` lưu dạng băm `SHA-256`) và `POST /api/v1/auth/reset-password` (đổi mật khẩu BCrypt `12` rounds, tiêu hủy token sau 1 lần dùng và thu hồi toàn bộ phiên cũ).
- **FR-004 (`Remember Me & Session Revocation` — `#7`, `A7`)**: Hệ thống PHẢI lưu phiên trong bảng `auth_sessions` với TTL `8 giờ` khi `rememberMe = false` (`sessionStorage` ở FE) và `30 ngày` khi `rememberMe = true` (`localStorage` ở FE), kiểm tra phiên còn hiệu lực trong `JwtStrategy`/`AuthService.validateToken`, và thu hồi phiên ngay khi gọi `POST /api/v1/auth/logout`, đặt lại mật khẩu hoặc bị Admin khóa tài khoản.
- **FR-005 (`Lecturer Pending Verification Gate` — `A1`, `OPD-008`)**: Tài khoản `LECTURER` đăng ký mới PHẢI khởi tạo ở `lecturer_verification_status = 'PENDING'` (dữ liệu GV cũ trước `V11` backfill `'VERIFIED'`), bị chặn bởi `VerifiedLecturerGuard` (`403`) trên toàn bộ API nghiệp vụ giảng viên, chỉ truy cập được màn `/lecturer/pending-verification` cho tới khi Admin duyệt (`PATCH /api/v1/admin/users/:id/lecturer-verification` trên màn `10.3`).
- **FR-006 (`Student Code & Localized Department Persistence` — `A5`, `FE-A02`)**: Bảng `users`, API đăng ký/hồ sơ, `RegisterPage` và `ProfileEditPage` PHẢI lưu trữ, trả về và hiển thị đầy đủ `studentCode` (bắt buộc khi đăng ký `STUDENT`) và `department` (bắt buộc khi đăng ký `LECTURER`), đồng thời toàn bộ danh mục Khoa/Đơn vị phải được dịch đầy đủ sang tiếng Anh qua khóa i18n.
- **FR-007 (`Admin Login Redirect & Lecturer Home` — `E1`, `RUN-06`, `UI-ADM-01`)**: `ROLE_HOME.LECTURER` PHẢI giữ chuẩn `/lecturer/dashboard` (cho GV đã xác minh), `evaluateRouteGuard` khi chưa đăng nhập vào route `ADMIN` PHẢI trả `redirectTo: '/admin/login'`, và thao tác **Đăng xuất** của Admin PHẢI gọi thu hồi phiên rồi điều hướng về `/admin/login`.

## Success Criteria

### Measurable Outcomes

- **SC-001**: `100%` lượt đăng nhập/đăng ký OAuth hợp lệ (Google & Microsoft) tạo/mở đúng phiên vai trò, và `100%` kịch bản trùng email chưa liên kết đều bị chặn yêu cầu xác minh quyền sở hữu (`0` trường hợp tự gộp theo email).
- **SC-002**: Luồng Quên → Nhận Email → Đặt lại mật khẩu hoạt động đầu-cuối trên trình duyệt thật trong `< 5 giây` (với Mailpit local / SMTP), `100%` token đã dùng hoặc quá `30 phút` bị từ chối.
- **SC-003**: Phiên `Remember Me` cấp đúng thời hạn `8h` vs `30d`, và `100%` JWT đã bấm Đăng xuất hoặc đã đổi mật khẩu bị từ chối ngay lập tức với `401`.
- **SC-004**: `100%` Giảng viên mới tự đăng ký bị giữ ở màn `/lecturer/pending-verification` (`403` trên mọi API tạo khóa học/tài liệu/case) cho đến khi Admin bấm xác minh trên màn `10.3`, sau đó truy cập `/lecturer/dashboard` thành công ngay lập tức.
- **SC-005**: Mã sinh viên và Khoa được lưu bền vững sau reload/re-login, hiển thị `100%` đơn ngữ `VI/EN` trên `1024/1280/1440/1920px` (+`390px` `/login`, `/register`, `/forgot-password`, `/reset-password`), và cả truy cập trái phép `/admin/*` lẫn Đăng xuất Admin đều về `/admin/login`.
