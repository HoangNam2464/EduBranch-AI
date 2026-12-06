# Feature Specification: Mã Môn học Bắt buộc, Lưu trữ & Khôi phục Khóa học (Giảng viên & Admin), Tải Lên lại Tài liệu Lỗi & Chuẩn hóa Modal Tải tệp (SLICE-04 / Spec 022)

**Feature Branch**: `feature/course-archive-restore-materials`

**Created**: `2026-12-06`

**Status**: `G0–G6 Completed (Analyze PASS)` — Awaiting Product Owner `G7` Implementation Authorization

**Input**: User description: "BLOCK 03 / SLICE-04 / Spec 022 thuộc Phương án D — Full Product Completion: bắt buộc nhập Mã môn học khi tạo mới hoặc lưu chỉnh sửa khóa học nhưng bảo toàn hiển thị các khóa học cũ thiếu mã mà không sinh mã giả (B1); lưu trữ khóa học bằng nút thông thường kèm hộp thoại xác nhận (B2); cho phép cả Giảng viên sở hữu và Quản trị viên lưu trữ & khôi phục khóa học đã lưu trữ (B5, B6); đổi nhãn và hỗ trợ thao tác 'Tải lên lại' trên tài liệu xử lý thất bại ở màn 02.5b (B3); và sửa thông báo lỗi phụ trên modal tải tài liệu khi HTTP 400 (UI-MAT-01)."

## Clarifications

### Session 2026-12-06 (Confirmed by Product Owner in Option D & Batch Clarify — `0` Open Clarifications Remain)

- **Q**: Xử lý các bản ghi khóa học cũ trong CSDL đang có `course_code IS NULL` hoặc chuỗi rỗng như thế nào khi áp dụng quy tắc Mã môn học bắt buộc (`B1`)? → **A**: Giữ nguyên khả năng đọc và hiển thị bình thường đối với các khóa học cũ thiếu `course_code` (**tuyệt đối không tự sinh mã môn học giả** trong CSDL hay giao diện); bắt buộc nhập `courseCode` khác rỗng khi tạo mới khóa học (`POST /api/v1/courses`) hoặc khi bấm lưu chỉnh sửa khóa học (`PUT /api/v1/courses/:courseId`). `[PO-ĐÃ-XÁC-NHẬN: OPT-D B1, Batch Clarify 2026-12-06]`
- **Q**: Ai có quyền lưu trữ mềm và khôi phục khóa học (`B2, B5, B6`)? → **A**: Cả **Giảng viên sở hữu khóa học** (trên màn `02.1` / `02.3`) và **Quản trị viên** (trên màn `10.5`) đều có thẩm quyền lưu trữ mềm (`is_active = false`) và khôi phục (`is_active = true`) khóa học thông qua nút thao tác thông thường có hộp thoại xác nhận rõ tên khóa học; khi khóa học đang ở trạng thái lưu trữ thì bị khóa chỉnh sửa thông tin, tải tài liệu và sinh tình huống cho đến khi được khôi phục. `[PO-ĐÃ-XÁC-NHẬN: OPT-D B2, B5, B6]`
- **Q**: Thao tác *"Tải lên lại"* trên dòng tài liệu `FAILED` (`02.5b`, `B3`) và lỗi `UI-MAT-01` trên modal upload hoạt động như thế nào? → **A**: Dòng tài liệu `FAILED` hiển thị nút nhãn **"Tải lên lại"** (`"Re-upload"` ở `EN`); bấm nút mở hộp thoại tải tệp thay thế, khi tải tệp mới thành công sẽ thay thế bản ghi lỗi cũ (hoặc dọn bản ghi `FAILED` cũ sau khi tệp mới lên `COMPLETED`). Trên modal tải tệp, khi nhận lỗi đầu vào HTTP `400` (sai định dạng, sai chữ ký nhị phân hoặc vượt `50 MB`), dòng thông báo phụ phải phản ánh đúng nguyên nhân tệp không hợp lệ thay vì ghi nhầm *"kiểm tra kết nối mạng"* (`UI-MAT-01`). `[PO-ĐÃ-XÁC-NHẬN: OPT-D B3, UI-MAT-01]`

---

### User Story 1 - Mã Môn học Bắt buộc Khi Tạo/Sửa Kèm Tương thích Dữ liệu Cũ (Priority: P1)

Giảng viên tạo khóa học mới (`02.2`) hoặc chỉnh sửa khóa học hiện có trên màn Quản lý khóa học (`02.1`) bắt buộc nhập trường **Mã môn học** (`courseCode`), được kiểm tra đồng bộ ở cả biểu mẫu giao diện lẫn DTO Backend (`400` nếu để trống hoặc chỉ chứa khoảng trắng); trong khi các khóa học lịch sử chưa có mã vẫn hiển thị và truy cập bình thường mà không bị ép gán mã giả.

**Independent Test**: Mở hộp thoại Tạo khóa học trên Chrome → để trống Mã môn học bấm Lưu → bị chặn kèm lỗi trường rõ ràng; gọi trực tiếp `POST /api/v1/courses` và `PUT /api/v1/courses/:id` thiếu `courseCode` → nhận `400`; đọc danh sách khóa học có 1 khóa cũ `course_code = NULL` → hiển thị bình thường không lỗi.

**Acceptance Scenarios**:

1. **Given** Giảng viên tạo mới hoặc bấm lưu chỉnh sửa khóa học, **When** `courseCode` rỗng sau khi `trim()`, **Then** cả biểu mẫu UI và Backend (`CreateCourseDto` / `UpdateCourseDto`) đều từ chối lưu với lỗi xác thực đơn ngữ rõ ràng; khi nhập hợp lệ (ví dụ `"LAW204"`), mã môn học được lưu và hiển thị trên thẻ khóa học. `[PO-ĐÃ-XÁC-NHẬN: OPT-D B1]`
2. **Given** trong CSDL tồn tại khóa học lịch sử có `course_code IS NULL`, **When** Giảng viên, Sinh viên hoặc Admin xem danh sách/chi tiết khóa học đó, **Then** khóa học vẫn hiển thị đầy đủ không phát sinh mã giả, và chỉ yêu cầu bổ sung `courseCode` nếu Giảng viên mở form sửa và bấm lưu khóa học đó. `[PO-ĐÃ-XÁC-NHẬN: Batch Clarify B1]`

---

### User Story 2 - Lưu trữ & Khôi phục Khóa học Cho Giảng viên Sở hữu và Quản trị viên (Priority: P1)

Giảng viên sở hữu khóa học (trên màn `02.1` / hộp thoại `02.3`) và Quản trị viên (trên màn `10.5` `AdminCoursesPage`) có thể lưu trữ mềm một khóa học đang hoạt động và khôi phục lại một khóa học đã lưu trữ thông qua nút thông thường kèm hộp thoại xác nhận nêu rõ tên khóa học.

**Independent Test**: Giảng viên bấm Lưu trữ khóa học trên `02.1` → xác nhận trong modal → khóa học chuyển sang tab *Đã lưu trữ*, thử sửa hoặc tải tài liệu bị chặn `409`; bấm **Khôi phục khóa học** → xác nhận → khóa học hoạt động trở lại (`is_active = true`); đăng nhập Admin mở `10.5` thực hiện Lưu trữ rồi Khôi phục một khóa học khác và reload `F5` xác nhận bền vững.

**Acceptance Scenarios**:

1. **Given** khóa học đang hoạt động (`is_active = true`), **When** Giảng viên sở hữu hoặc Admin xác nhận lưu trữ trong hộp thoại, **Then** khóa học chuyển sang `is_active = false`, ghi nhận `audit_events` (khi Admin thao tác), và mọi thao tác `PUT /courses/:id`, tải tài liệu mới hoặc sinh Case mới trên khóa đã lưu trữ đều bị từ chối với HTTP `409 Conflict`. `[PO-ĐÃ-XÁC-NHẬN: OPT-D B2, B5]`
2. **Given** khóa học đang ở trạng thái lưu trữ (`is_active = false`), **When** Giảng viên sở hữu (`PATCH /api/v1/courses/:courseId/restore`) hoặc Admin (`PATCH /api/v1/admin/courses/:courseId/restore` / dùng chung phân quyền) xác nhận khôi phục, **Then** khóa học chuyển về `is_active = true` và hoạt động trở lại bình thường; Giảng viên không sở hữu hoặc Sinh viên gọi lưu trữ/khôi phục đều bị chặn `403`. `[PO-ĐÃ-XÁC-NHẬN: OPT-D B5, B6]`

---

### User Story 3 - Thao tác *"Tải lên lại"* Tài liệu `FAILED` (`02.5b`) & Sửa Nhãn Lỗi Modal Upload (`UI-MAT-01`) (Priority: P2)

Trên màn Quản lý tài liệu (`02.4–02.5b`), mọi tài liệu có `processingStatus === 'FAILED'` hiển thị đúng nhãn nút **"Tải lên lại"** (`"Re-upload"`), cho phép Giảng viên chọn tệp hợp lệ mới tải lên thay thế và dọn sạch dòng lỗi cũ. Đồng thời, khi tải lên tệp vi phạm định dạng/chữ ký/dung lượng nhận HTTP `400`, hộp thoại tải tài liệu hiển thị đúng hướng dẫn kiểm tra định dạng PDF/DOCX và giới hạn `50 MB` thay vì báo nhầm lỗi kết nối mạng (`UI-MAT-01`).

**Independent Test**: Trên trình duyệt thật, gửi tệp sai chữ ký `.pdf` trong modal upload → xác nhận cả tiêu đề lỗi lẫn dòng gợi ý phụ hiển thị đúng lỗi định dạng/tệp không hợp lệ (`0` chữ *"lỗi kết nối"* khi HTTP `400` — đóng `UI-MAT-01`); với một dòng tài liệu `FAILED`, bấm nút **"Tải lên lại"**, chọn tệp PDF hợp lệ → tệp mới lên `COMPLETED` và dòng `FAILED` cũ được thay thế sạch sau `F5`.

**Acceptance Scenarios**:

1. **Given** khóa học có một tài liệu ở trạng thái `FAILED`, **When** Giảng viên nhìn dòng tài liệu trên màn `02.4–02.5b` và bấm nút **"Tải lên lại"** (`"Re-upload"`), **Then** hộp thoại tải tệp mở ở chế độ tải lại cho tài liệu đó; sau khi tệp mới xử lý `COMPLETED`, bản ghi `FAILED` cũ được gỡ bỏ an toàn và danh sách tài liệu cập nhật tức thời. `[PO-ĐÃ-XÁC-NHẬN: OPT-D B3]`
2. **Given** Giảng viên tải tệp bị Backend từ chối với HTTP `400` (vượt `50 MB` hoặc sai chữ ký `%PDF-`/`PK\x03\x04`), **When** thông báo lỗi hiển thị trong modal upload (`02.5`), **Then** cả thông báo chính và thông báo phụ đều giải thích đúng yêu cầu tệp hợp lệ (PDF/DOCX chuẩn `<= 50 MB`) ở cả `VI` và `EN`, đóng triệt để `UI-MAT-01`. `[DỮ-KIỆN: UI-MAT-01]`

---

## Requirements

### Functional Requirements

- **FR-001 (`B1`)**: `CreateCourseDto` và `UpdateCourseDto` (cùng biểu mẫu tạo/sửa khóa học trên `CoursesPage.tsx`) PHẢI bắt buộc `courseCode` khác rỗng sau khi `trim()` (`1..32` ký tự), trong khi các truy vấn đọc (`GET /courses`, `GET /courses/:id`, `GET /admin/courses`, `GET /student/courses`) vẫn chấp nhận `course_code IS NULL` cho dữ liệu lịch sử mà không tự gán mã giả.
- **FR-002 (`B2, B5, B6`)**: Backend PHẢI hỗ trợ cả lưu trữ (`archive`) và khôi phục (`restore`) khóa học cho Giảng viên sở hữu (`PATCH /api/v1/courses/:courseId/archive` & `PATCH /api/v1/courses/:courseId/restore`) và Quản trị viên (`PATCH /api/v1/admin/courses/:courseId/archive` & `PATCH /api/v1/admin/courses/:courseId/restore` kèm ghi `audit_events`), đồng thời chặn `PUT /api/v1/courses/:courseId` với `409 Conflict` khi khóa học đang lưu trữ (`is_active = false`).
- **FR-003 (`B2, B5, B6` UI)**: `CoursesPage.tsx` (`02.1`/`02.3`) và `AdminCoursesPage.tsx` (`10.5`) PHẢI cung cấp nút thông thường kèm hộp thoại xác nhận cho cả thao tác **Lưu trữ khóa học** và **Khôi phục khóa học**.
- **FR-004 (`B3` & `UI-MAT-01`)**: `MaterialsPage.tsx` PHẢI hiển thị nhãn **"Tải lên lại"** / **"Re-upload"** trên dòng tài liệu `FAILED`, xóa bản ghi `FAILED` cũ sau khi tệp tải lại hoàn tất thành công, và phân biệt thông báo phụ trong modal upload giữa lỗi đầu vào `400` (tệp/định dạng/kích thước) với lỗi mạng/máy chủ (`UI-MAT-01`).

## Success Criteria

- **SC-001**: `100%` thao tác tạo mới hoặc lưu sửa khóa học thiếu `courseCode` bị chặn ở cả UI và API (`400`), và `100%` khóa học cũ thiếu mã vẫn hiển thị bình thường không sinh mã giả.
- **SC-002**: Cả Giảng viên sở hữu (`02.1`) lẫn Admin (`10.5`) đều lưu trữ và khôi phục khóa học thành công trên Chrome thật, bền vững sau `F5`, và `100%` truy cập trái quyền từ GV khác / SV bị chặn `403`.
- **SC-003**: Nút **"Tải lên lại"** trên dòng `FAILED` hoạt động đầu-cuối trên Chrome thật và lỗi `UI-MAT-01` trên modal upload khi HTTP `400` được xác minh đã khắc phục hoàn toàn ở `VI` & `EN` (`1024/1280/1440/1920px`).
