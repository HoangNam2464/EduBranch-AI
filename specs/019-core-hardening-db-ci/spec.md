# Feature Specification: Gia cố Bảo mật Cốt lõi, Toàn vẹn Truy vấn, Dọn Schema Legacy V9 & Chuẩn hóa Cổng CI (SLICE-01)

**Feature Branch**: `fix/core-hardening-backend`

**Created**: `2026-12-06`

**Status**: PO-Authorized Remediation Batch (`F-01`..`F-07` on `G7/G8`) — In Verification before Independent Reviewer Re-Review (`QG2/QG3`)

**Input**: User description: "SLICE-01 / Spec 019 thuộc Phương án D — Full Product Completion: xử lý nhóm lỗi cốt lõi mức High/Medium ở Backend, Database, Docker Infrastructure và CI Workflows (`BE-A01`, `BE-A03`, `BE-A04`, `BE-A05`, `BE-A06`, `BE-A08`, `BE-A09`, `GH-02` port chọn lọc `EBA-114` & `EBA-115` từ PR #103, `T6` dọn an toàn 4 bảng V1 legacy + ràng buộc duy nhất `lecturer_feedback`, `AI-A04` sửa cổng test live/PG16 và `T9` / `GH-06` chuẩn hóa CI workflows), không refactor diện rộng ngoài yêu cầu đã duyệt."

## Clarifications

### Session 2026-12-06 (Confirmed by Product Owner — `0` Open Clarifications Remain)

- **Q**: Trên Bàn học Sinh viên (`07.2`, `GET /api/v1/student/dashboard`), sau khi khử tích Đề-các SQL trên `course_enrollments` (`BE-A01`), danh sách `activeCases` chỉ hiển thị lượt làm thuộc khóa học đã ghi danh hay hiển thị mọi lượt làm đang dở hợp lệ của chính sinh viên đó kể cả tình huống `PUBLISHED` mở qua đường dẫn trực tiếp? → **A**: **Phương án B** — Hiển thị **mọi lượt làm `Branching Study` đang dở hợp lệ của chính sinh viên đăng nhập** trên các tình huống `PUBLISHED` thuộc khóa học đang hoạt động, **kể cả tình huống mở qua đường dẫn trực tiếp chưa ghi danh**, nhưng **tuyệt đối không tự động ghi danh** sinh viên vào khóa học và **không mở rộng quyền truy cập cấp khóa học** (`enrolledCourses` và `recentCases` giữ nguyên phạm vi khóa học đã ghi danh). `[PO-ĐÃ-XÁC-NHẬN: Q19-1 → B, 2026-12-06]`
- **Q**: Việc kiểm tra kích thước và chữ ký tệp tải lên (`BE-A03`) được phân bổ giữa Backend Gateway và `ai-service` parser như thế nào? → **A**: **Phương án A** — Kiểm tra **cả kích thước luồng tải lên** (`<= 50 MB`) **và chữ ký nhị phân đầu tệp** (`%PDF-` cho PDF, `PK\x03\x04` cho DOCX) ngay tại Backend Gateway (từ chối với HTTP `400` trước khi ghi lên MinIO hoặc CSDL, đồng thời cập nhật bộ đệm kiểm thử biên `50 MB` hợp lệ có tiền tố `%PDF-1.4`), và **giữ nguyên kiểm tra cấu trúc/nội dung tài liệu thực sự tại tầng `ai-service` parser** (nếu tệp qua được chữ ký đầu nhưng hỏng cấu trúc hoặc không trích xuất được chữ thì chuyển trạng thái `FAILED`, `chunk_count = 0`). `[PO-ĐÃ-XÁC-NHẬN: Q19-2 → A, 2026-12-06]`
- **Q**: Dịch vụ nội bộ `ai-service` được cô lập cổng mạng trong Docker Compose như thế nào (`BE-A04`)? → **A**: **Phương án A** — Trong `docker-compose.yml` mặc định, `ai-service` **chỉ hoạt động trong mạng nội bộ Docker** (`expose: ["8000"]`, không mở `ports:` ra máy chủ vật lý); cung cấp tệp ghi đè riêng `docker-compose.dev.yml` gắn `127.0.0.1:${AI_SERVICE_PORT:-8000}:8000` phục vụ phát triển và kiểm thử cục bộ. `[PO-ĐÃ-XÁC-NHẬN: Q19-3 → A, 2026-12-06]`

### PO Remediation Scope Update (`2026-12-06` — `F-01`..`F-07`)

- Sau đánh giá độc lập `QG2/QG3` của candidate đầu tiên (`7` findings `F-01`..`F-07`), PO phê duyệt **remediation batch có kiểm soát** trên nhánh `fix/core-hardening-backend`:
  - Mở rộng allowlist sang `frontend/nginx.conf`, `frontend/src/services/materialService.ts` (+ unit test + `frontend/package.json`), `backend/src/common/config/trusted-proxy.ts`, `ai-service/app/ingestion/service.py` (+ test), `ai-service/tests/test_ingestion/test_live_flow1.py` và điều chỉnh đồng bộ tài liệu `SLICE-00` (`PO-SCOPE-DECISIONS.md`, `DOCUMENTATION-HANDOFF.md`, giữ `ADR-003` ở trạng thái `PROPOSED`).
  - Bảo toàn nguyên vẹn `Q19-1 → B`, `Q19-2 → A`, `Q19-3 → A`, `Terminal A`, phân quyền RBAC, giao dịch `V9` và toàn bộ các hạng mục/kiểm thử chưa xác minh (`43` Backend `QA_LIVE` tests, `3` AI LLM opt-in tests, Master Completion Register).

### User Story 1 - Độ chính xác Dữ liệu Bàn học Sinh viên & Tra cứu Nhật ký Quản trị Song ngữ (Priority: P1)

Sinh viên truy cập Bàn học (`07.2`) trong lớp học có nhiều bạn cùng ghi danh phải thấy đúng mỗi lượt làm `Branching Study` đang dở xuất hiện duy nhất một lần và bộ đếm tổng số tình huống đang thực hiện phản ánh chính xác thực tế. Đồng thời, Quản trị viên trên màn Nhật ký hệ thống (`10.9` — Figma `536:9348`) có thể nhập từ khóa tiếng Việt hoặc tiếng Anh của tên sự kiện hoặc lý do đăng nhập thất bại (như *"Khóa tài khoản"*, *"Sai mật khẩu"*, *"Account locked"*) và nhận đúng các dòng nhật ký tương ứng thay vì chỉ tìm được theo mã hằng số nội bộ.

**Why this priority**: Lỗi nhân bản thẻ trên Bàn học Sinh viên (`BE-A01`) làm sai lệch trực tiếp giao diện học tập chính ngay khi lớp có từ 2 sinh viên trở lên, còn tìm kiếm nhãn VI/EN trên màn `10.9` (`EBA-114`) là phần đóng góp hợp lệ đang bị kẹt trong PR `#103` cần bảo toàn trước khi đóng nhánh cũ.

**Independent Test**: Tạo khóa học có `>= 3` sinh viên cùng ghi danh và `1` lượt làm đang dở cho Sinh viên A → gọi dữ liệu Bàn học xác nhận đúng `1` bản ghi và `totalActiveCases = 1`; gọi tra cứu nhật ký hệ thống với từ khóa tiếng Việt/tiếng Anh xác nhận trả về đúng sự kiện khớp nhãn.

**Acceptance Scenarios**:

1. **Given** khóa học đang hoạt động có `3` sinh viên ghi danh và Sinh viên A có `1` lượt làm `Branching Study` chưa hoàn thành trên tình huống `PUBLISHED` (cùng `1` lượt làm đang dở trên tình huống `PUBLISHED` mở qua đường dẫn trực tiếp chưa ghi danh), **When** Sinh viên A mở Bàn học, **Then** danh sách lượt làm đang dở hiển thị đúng mỗi lượt làm hợp lệ của chính Sinh viên A duy nhất `1` lần (`0` dòng nhân bản theo số bạn cùng lớp), không tự động ghi danh Sinh viên A vào khóa học direct-link và không làm lộ danh sách tài liệu/tình huống khác của khóa học chưa ghi danh. `[PO-ĐÃ-XÁC-NHẬN: Q19-1 → B; DỮ-KIỆN: BE-A01, EBA-97/BE-029, EBA-92/FE-028]`
2. **Given** hệ thống có các bản ghi nhật ký `USER_LOCKED` và `LOGIN_FAILED` (lý do `BAD_PASSWORD`), **When** Quản trị viên tìm kiếm trên màn `10.9` bằng chuỗi `"Khóa tài khoản"`, `"Account locked"` hoặc `"Sai mật khẩu"`, **Then** kết quả trả về đầy đủ các bản ghi tương ứng và phân trang `total` khớp chính xác số dòng. `[DỮ-KIỆN: GH-02, EBA-114, EBA-99/BE-032, Figma 536:9348]`

---

### User Story 2 - Bảo vệ Bộ nhớ Tải tệp, Kiểm tra Định danh Hợp lệ & Chống Giả mạo IP Vét cạn Mật khẩu (Priority: P1)

Giảng viên tải tài liệu giảng dạy lên khóa học được bảo vệ bởi giới hạn dung lượng ngay tại luồng nhận dữ liệu (tối đa `50 MB`), có thời gian chờ xác định khi xử lý trích xuất văn bản, và mọi yêu cầu truyền mã định danh sai chuẩn UUID trên đường dẫn tài liệu đều nhận thông báo lỗi đầu vào hợp lệ (`400`) thay vì lỗi máy chủ (`500`). Ở cổng xác thực, kẻ tấn công không thể vượt qua giới hạn tần suất đăng nhập/đăng ký bằng cách tự chèn hoặc thay đổi tiêu đề `X-Forwarded-For` giả mạo.

**Why this priority**: Ngăn chặn trực tiếp nguy cơ tràn bộ nhớ RAM làm sập tiến trình máy chủ (`BE-A03`) và bịt lỗ hổng vượt rào chống dò mật khẩu đã tái hiện thực tế (`BE-A06`).

**Independent Test**: Gửi tệp vượt ngưỡng `50 MB` xác nhận bị ngắt ngay với mã `400` mà không lưu rác vào kho đối tượng hay CSDL; gọi đường dẫn tài liệu với chuỗi không phải UUID xác nhận nhận mã `400`; bắn vượt ngưỡng đăng nhập sai rồi đổi `X-Forwarded-For` xác nhận vẫn bị chặn `429`.

**Acceptance Scenarios**:

1. **Given** Giảng viên sở hữu khóa học tải lên tệp lớn hơn giới hạn cấu hình (`50 MB`) hoặc tệp giả mạo phần mở rộng `.pdf`/`.docx` nhưng sai chữ ký nhị phân đầu tệp (`%PDF-` / `PK\x03\x04`), **When** Gateway tiếp nhận tệp, **Then** yêu cầu bị từ chối ngay với mã `400` (kèm thông báo giới hạn `50MB` nếu quá cỡ hoặc thông báo sai chữ ký tệp), không nạp tràn bộ nhớ ứng dụng và không phát sinh bản ghi trong CSDL hay kho lưu trữ; các tệp đúng chữ ký đầu nhưng hỏng cấu trúc bên trong tiếp tục được tầng parser đánh dấu `FAILED` (`chunk_count = 0`). `[PO-ĐÃ-XÁC-NHẬN: Q19-2 → A; DỮ-KIỆN: BE-A03, QA-003/EBA-27]`
2. **Given** người dùng đã đăng nhập gọi các đường dẫn xem/sửa/xóa/tải tài liệu với tham số `:courseId` hoặc `:id` không đúng định dạng UUID, **When** hệ thống kiểm tra tham số đường dẫn, **Then** trả về mã lỗi `400` thay vì lỗi `500`. `[DỮ-KIỆN: BE-A03, Probe P06]`
3. **Given** dịch vụ AI xử lý tài liệu phản hồi quá thời gian chờ cho phép, **When** hết hạn thời gian chờ, **Then** kết nối nội bộ được hủy chủ động và tài liệu chuyển về trạng thái `FAILED` với `chunk_count = 0` thay vì treo vô hạn. `[DỮ-KIỆN: BE-A03, QA-005/EBA-29]`
4. **Given** một máy khách gửi liên tiếp các yêu cầu đăng nhập sai vượt ngưỡng giới hạn từ cùng một kết nối mạng nhưng thay đổi giá trị tiêu đề `X-Forwarded-For` ở mỗi lượt (khi máy chủ không đứng sau proxy tin cậy được cấu hình tường minh), **When** vượt ngưỡng giới hạn, **Then** hệ thống vẫn chặn yêu cầu với mã `429 Too Many Requests`. `[DỮ-KIỆN: BE-A06, Probe P15, EBA-5/BE-001]`

---

### User Story 3 - Cô lập Hạ tầng Dịch vụ AI Nội bộ, An toàn Khởi chạy Migration & Làm sạch Schema Di sản (Priority: P1)

Người vận hành triển khai hệ thống được đảm bảo dịch vụ AI nội bộ không lộ cổng ra mạng ngoài theo mặc định, hệ thống từ chối khởi động ở chế độ vận hành thực tế (`production`) nếu còn giữ mật khẩu/khóa nội bộ mặc định mẫu, trình chạy migration không làm sập ứng dụng khi đứt kết nối CSDL đột ngột, thư mục migration trùng lặp lỗi thời được loại bỏ, 4 bảng di sản mang thuật ngữ cấm từ giai đoạn khung sườn được dọn bỏ an toàn sau khi xác minh rỗng, và bảng nhận xét của giảng viên có ràng buộc duy nhất cấp CSDL.

**Why this priority**: Thực thi nghiêm ngặt ranh giới kiến trúc `FND §3`, định hướng kỹ thuật `T6` của PO và bảo toàn đóng góp `EBA-115` từ PR `#103`.

**Independent Test**: Kiểm tra cấu hình mạng container và thử khởi động ở chế độ `production` với khóa `"changeme*"` (xác nhận dừng khởi động có thông báo rõ ràng); chạy migration `V9` trên CSDL trống và CSDL đã qua `V1..V8` xác nhận 4 bảng cũ bị xóa khi rỗng (và chặn xóa nếu có dữ liệu) cùng 2 ràng buộc duy nhất hoạt động trên `lecturer_feedback`.

**Acceptance Scenarios**:

1. **Given** hệ thống được khởi chạy ở môi trường `production` nhưng giữ nguyên giá trị mặc định mẫu cho khóa giao tiếp AI nội bộ, mật khẩu Redis hoặc mật khẩu kho lưu trữ đối tượng, **When** kiểm tra biến môi trường lúc khởi động, **Then** cả cổng API và dịch vụ AI đều dừng khởi động ngay lập tức kèm thông báo lỗi tường minh; đồng thời việc so khớp khóa nội bộ diễn ra theo thời gian hằng định. `[DỮ-KIỆN: BE-A04, FND §3]`
2. **Given** trình chạy migration đang giữ kết nối khóa tư vấn PostgreSQL mà kết nối mạng CSDL phát sinh sự kiện lỗi bất ngờ, **When** sự kiện lỗi phát ra trên kết nối, **Then** bộ lắng nghe lỗi ghi nhật ký an toàn, đánh dấu hủy kết nối hỏng khi giải phóng và không làm tiến trình sập bởi ngoại lệ chưa bắt. `[DỮ-KIỆN: GH-02, EBA-115, EBA-85/OPS-001]`
3. **Given** CSDL đã chạy `V1..V8` với 4 bảng di sản (`simulation_sessions`, `student_arguments`, `debate_sessions`, `debate_messages`) hoàn toàn trống (`0` bản ghi) và bảng `lecturer_feedback` không có bản ghi trùng đích, **When** thực thi migration `V9`, **Then** cả 4 bảng di sản được gỡ bỏ theo đúng thứ tự khóa ngoại ngược, hai ràng buộc duy nhất cấp CSDL được thiết lập cho `branching_attempt_id` và `review_submission_id` trên `lecturer_feedback`, và thư mục bản sao cũ `infrastructure/postgres/migrations/` không còn tồn tại. Nếu bất kỳ bảng di sản nào có dữ liệu (`> 0` dòng), migration `V9` phải hủy giao dịch và báo lỗi thay vì xóa mất dữ liệu. `[PO-ĐÃ-XÁC-NHẬN: OPT-D T6; DỮ-KIỆN: BE-A08, FND §1.2]`

---

### User Story 4 - Chống Dương tính Giả trong Kiểm thử Tích hợp & Thiết lập Cổng Kiểm tra CI Bắt buộc (Priority: P2)

Nhóm phát triển và hệ thống tích hợp liên tục (CI) khi chạy bộ kiểm thử tích hợp CSDL, kiểm thử dịch vụ AI và kiểm thử giao diện trên mọi nhánh/PR phải nhận kết quả thất bại trung thực nếu thiếu kết nối CSDL hoặc vi phạm quy chuẩn ngôn ngữ/mã nguồn, không còn hiện tượng bỏ qua âm thầm báo xanh giả tạo.

**Why this priority**: Đáp ứng định hướng kỹ thuật `T9` của PO và đóng các lỗ hổng kiểm định `BE-A05`, `BE-A09`, `AI-A04`, `GH-06` để làm nền móng an toàn cho toàn bộ các gói `SLICE-02`..`09`.

**Independent Test**: Chạy bộ test tích hợp Backend khi tắt PostgreSQL (mà không bật cờ cho phép bỏ qua) → xác nhận trả mã lỗi khác `0`; chạy toàn bộ `pytest` của AI Service cùng PostgreSQL 16 + `pgvector` (không có khóa LLM thật) → xác nhận các bài kiểm thử truy xuất vector thực thi thật (`0` bỏ qua do thiếu DB) và bài kiểm thử luồng sinh trực tiếp được cổng hóa sạch theo `QA_LIVE`.

**Acceptance Scenarios**:

1. **Given** bộ kiểm thử tích hợp CSDL của Backend được kích hoạt nhưng không kết nối được PostgreSQL và không có cờ cho phép bỏ qua tường minh, **When** chạy kiểm thử, **Then** bộ kiểm thử thất bại ngay ở bước khởi tạo thay vì ghi cảnh báo rồi báo đạt. `[DỮ-KIỆN: BE-A05, QA-020/EBA-90]`
2. **Given** môi trường CI của AI Service khởi chạy dịch vụ PostgreSQL 16 có cài `pgvector` và đã nạp schema `V1..V9` nhưng không cấu hình khóa gọi LLM trả phí, **When** chạy lệnh kiểm thử mặc định, **Then** toàn bộ các bài kiểm thử truy xuất vector chạy thật trên PostgreSQL 16 và các bài gọi LLM trực tiếp được phân tách đúng theo cờ `QA_LIVE`, sử dụng cấu trúc nút kết thúc tường minh `Terminal A`. `[PO-ĐÃ-XÁC-NHẬN: OPT-D T9; DỮ-KIỆN: GH-06, AI-A04]`
3. **Given** lập trình viên mở Pull Request chạm tới Backend, Frontend, AI Service hoặc sổ đăng ký bản dịch tiếng Anh, **When** quy trình kiểm tra tự động kích hoạt, **Then** Backend chạy kiểm tra tĩnh (`lint`) + biên dịch (`node dist/main` hợp lệ) + unit + E2E trên PG16, Frontend chạy thêm cổng kiểm duyệt bản dịch ở chế độ phát hành (`--release`), và tài liệu cấu hình ghi rõ tên các job chuẩn phục vụ thiết lập Required Status Checks trên GitHub. `[PO-ĐÃ-XÁC-NHẬN: OPT-D T9; DỮ-KIỆN: BE-A09, GH-06, Rule B1]`

---

### Edge Cases

- **Dữ liệu bất ngờ trong 4 bảng di sản V1 hoặc bản ghi trùng trong `lecturer_feedback` khi chạy `V9`**: Migration `V9` bắt buộc kiểm tra số dòng trước khi tác động cấu trúc; nếu phát hiện `> 0` bản ghi trong bất kỳ bảng di sản nào hoặc có cặp trùng đích trong `lecturer_feedback`, toàn bộ giao dịch `V9` phải rollback kèm thông báo chẩn đoán rõ tên bảng để người vận hành kiểm tra, tuyệt đối không tự động xóa dữ liệu.
- **Tệp tải lên đúng bằng ngưỡng biên `50 MB` (`52.428.800 bytes`) so với `50 MB + 1 byte`**: Đúng `50 MB` phải vượt qua cổng kiểm tra dung lượng; từ `50 MB + 1 byte` trở lên phải bị ngắt luồng ngay lập tức với mã `400`.
- **Chuỗi tìm kiếm nhật ký Admin chứa ký tự đại diện SQL (`%`, `_`, `\`) hoặc khoảng trắng thừa**: Phải tiếp tục được thoát ký tự an toàn (`ESCAPE '\'`) kết hợp đối chiếu không phân biệt hoa thường với bảng từ điển nhãn sự kiện VI/EN, không gây lỗi cú pháp hay tiêm nhiễm SQL.
- **Bảo toàn dữ liệu PostgreSQL hiện có trên máy phát triển của PO**: Mọi điều chỉnh cấu hình container không được làm mất liên kết tới volume dữ liệu mặc định `casetree-ai_postgres_data`, đồng thời cho phép truyền biến môi trường tên volume riêng khi dựng môi trường kiểm thử cô lập.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Hệ thống PHẢI khử tích Đề-các trong truy vấn danh sách lượt làm đang thực hiện của Bàn học Sinh viên (`GET /api/v1/student/dashboard`) bằng cách truy vấn trực tiếp các lượt làm `branching_attempts` chưa hoàn thành của chính sinh viên đăng nhập trên các tình huống `PUBLISHED` thuộc khóa học đang hoạt động (bao gồm cả lượt làm mở qua đường dẫn trực tiếp chưa ghi danh, không nối nhân bản qua `course_enrollments`), đảm bảo mỗi lượt làm xuất hiện tối đa `1` lần mà không tự ghi danh hoặc mở rộng quyền cấp khóa học. `[PO-ĐÃ-XÁC-NHẬN: Q19-1 → B; DỮ-KIỆN: BE-A01]`
- **FR-002**: API tra cứu nhật ký hệ thống của Quản trị viên (`GET /api/v1/admin/logs`) PHẢI đối chiếu từ khóa `search` (không phân biệt hoa thường) với cả nhãn hiển thị tiếng Việt và tiếng Anh của loại sự kiện (`event_type`) và mã lý do đăng nhập thất bại (`meta.reason`), bên cạnh họ tên, email và siêu dữ liệu hiện có, khớp thiết kế màn `10.9` (`536:9348`). `[DỮ-KIỆN: GH-02, EBA-114]`
- **FR-003**: Cổng tải lên tài liệu giảng dạy (`POST /api/v1/courses/:courseId/materials`) PHẢI cho phép tệp hợp lệ **đúng bằng ngưỡng biên (`MAX_UPLOAD_SIZE_MB` MB, mặc định `50 MB` = `52.428.800 bytes`)** đi qua cả tầng Nginx reverse proxy (`client_max_body_size 52m` đủ chứa phần đầu multipart) lẫn bộ chặn luồng Multer (`limits.fileSize = maxBytes + 1`) và kiểm tra `file.size > maxBytes` tại `MaterialService`, đồng thời cắt luồng ngay từ **`maxBytes + 1` byte** trở lên trả mã HTTP JSON **`400`** (chứa `"50MB"` mặc định, không để Nginx trả trang HTML `413`); đồng thời kiểm tra chữ ký nhị phân đầu tệp (`%PDF-` cho PDF, `PK\x03\x04` cho DOCX, trả `400` khi sai) trước khi ghi lên MinIO hoặc CSDL, và giữ nguyên kiểm tra nội dung thực sự tại `ai-service` parser (`FAILED`, `chunk_count = 0`). `[PO-ĐÃ-XÁC-NHẬN: Q19-2 → A + Remediation F-01; DỮ-KIỆN: BE-A03, QA-003]`
- **FR-004**: Toàn bộ các đường dẫn thao tác tài liệu có tham số định danh (`:courseId`, `:id`) PHẢI kiểm tra định dạng UUID hợp lệ ở tầng điều phối và trả về mã HTTP `400` khi sai định dạng; `AdminService.getSettings().limits.maxFileSize` PHẢI đồng bộ động theo `resolveMaxUploadMb()`; `frontend/src/services/materialService.ts` PHẢI dùng timeout riêng (`MATERIAL_UPLOAD_TIMEOUT_MS = 75_000` ms > ngưỡng `60s` của Gateway và < `180s` của Nginx) thay vì trần global `30s`; cuộc gọi nội bộ sang AI Service PHẢI có `AbortController` timeout (`AI_INGESTION_TIMEOUT_MS`, mặc định `60000` ms) và AI Service (`app/ingestion/service.py`) PHẢI kiểm tra trạng thái hợp lệ (`processing_status IN ('PENDING', 'PROCESSING')`) khi chốt `COMPLETED` để quá trình chạy trễ sau khi Gateway đã ghi `FAILED` phải rollback transaction và xóa sạch chunk thay vì ghi đè `COMPLETED`. `[DỮ-KIỆN: BE-A03 + Remediation F-07]`
- **FR-005**: Hệ thống PHẢI cấu hình `TrustedProxyResolver` (`TRUST_PROXY` + `TRUSTED_PROXY_HOST` mặc định `frontend` trong Docker và/hoặc `TRUSTED_PROXY_IPS`), chỉ tin cậy địa chỉ nguồn proxy đứng trực tiếp tại hop TCP đầu tiên (`hopIndex === 0`), đồng thời `RateLimiterGuard` PHẢI đọc duy nhất `req.ip || req.socket?.remoteAddress` (tuyệt đối không tự cắt `req.headers["x-forwarded-for"]`) kết hợp khóa theo `email`, nhờ đó chặn giả mạo `X-Forwarded-For` cả qua Nginx lẫn truy cập trực tiếp `:8080` mà không gây khóa hàng loạt người dùng hợp lệ phía sau Nginx. `[DỮ-KIỆN: BE-A06 + Remediation F-02]`
- **FR-006**: Cấu hình môi trường và khởi chạy dịch vụ PHẢI cô lập `ai-service` chỉ hoạt động trong mạng nội bộ Docker theo mặc định trên `docker-compose.yml` (`expose: ["8000"]`, không ánh xạ `ports:` ra host) kèm `docker-compose.dev.yml` (`127.0.0.1:${AI_SERVICE_PORT:-8000}:8000`), bảo toàn `casetree-ai_postgres_data` đồng thời tham số hóa cả tên mạng `${EDUBRANCH_NETWORK_NAME:-edubranch_network}` để dựng được Docker stack cô lập không xung đột, từ chối khởi động ở `production` nếu bất kỳ biến bí mật nào mang chuỗi mẫu (`changeme*`, `minioadmin`, `ci-test-key`, `edubranch-dev-secret-change-in-prod`, `edubranch_dev_jwt_secret_key_super_secure_32chars` kể cả chuỗi trong `.env.example`), tài liệu hóa `NODE_ENV=development` trong `.env.example`, và so khớp khóa API nội bộ theo thời gian hằng định. `[PO-ĐÃ-XÁC-NHẬN: Q19-3 → A + Remediation F-03/F-06; DỮ-KIỆN: BE-A04]`
- **FR-007**: Trình chạy migration PostgreSQL (`MigrationRunner`) PHẢI gắn bộ lắng nghe sự kiện `error` trên kết nối đang giữ khóa tư vấn và giải phóng kết nối hỏng đúng cách (`release(true)`) để tránh làm sập tiến trình khi mất kết nối CSDL giữa chừng. `[DỮ-KIỆN: GH-02, EBA-115]`
- **FR-008**: Hệ thống PHẢI cung cấp migration tuần tự `V9__legacy_cleanup_and_constraints.sql` thực hiện trong một giao dịch an toàn: (a) xác minh `0` bản ghi tồn tại trước khi xóa 4 bảng di sản mang thuật ngữ cấm (`debate_messages`, `debate_sessions`, `student_arguments`, `simulation_sessions`); (b) xác minh không có bản ghi trùng đích trước khi thay thế 2 chỉ mục thường trên `lecturer_feedback` bằng chỉ mục duy nhất từng phần (`UNIQUE WHERE ... IS NOT NULL`); đồng thời xóa thư mục bản sao lỗi thời `infrastructure/postgres/migrations/` và cập nhật tài liệu mô hình dữ liệu tương ứng. `[PO-ĐÃ-XÁC-NHẬN: OPT-D T6; DỮ-KIỆN: BE-A08]`
- **FR-009**: Toàn bộ các bộ kiểm thử tích hợp PostgreSQL của Backend (`*.integration.e2e-spec.ts`) PHẢI thất bại tường minh (fail-closed) khi không kết nối được PostgreSQL trừ khi biến môi trường cho phép bỏ qua được bật chủ động; các bài kiểm thử PostgreSQL & MinIO của AI Service (`test_retrieval_boundary.py`, `test_challenge_retrieval_db.py`, `test_ingestion_edge_live.py`, `test_live_flow1.py`, kiểm tra đồ thị `Terminal A` trong `test_live_flow2.py`) PHẢI đọc cấu hình host/port/endpoint động và chạy thật không skip khi có PG16 + MinIO (dùng mock deterministic khi `QA_LIVE != "1"`), chỉ tách riêng lời gọi LLM trả phí sau cờ opt-in `QA_LIVE=1`. `[DỮ-KIỆN: BE-A05, AI-A04 + Remediation F-04]`
- **FR-010**: Gói công việc PHẢI loại bỏ các gói phụ thuộc không sử dụng trong Backend (`@nestjs/swagger`, `@nestjs/throttler`), khôi phục khả năng chạy lệnh `npm run lint` và điểm vào sản phẩm `node dist/main` (`Rule B1`), đồng thời cập nhật cả 4 tệp workflow CI (`.github/workflows/*`) để bổ sung `pgvector/pgvector:pg16` + MinIO tạm thời (`ci-minio`) + bước chặn fail-closed nếu PG/MinIO tests bị skip trong `ai-service-ci.yml` và `ci.yml`, bước fail-closed E2E trong `backend-ci.yml` và `ci.yml`, cùng cổng `l10n-approval-check.mjs --release` trong `frontend-ci.yml` và `ci.yml` (`T9`). `[PO-ĐÃ-XÁC-NHẬN: OPT-D T9 + Remediation F-04; DỮ-KIỆN: BE-A09, GH-06, Rule B1]`

### Key Entities *(include if feature involves data)*

- **Bản ghi Phiên bản Schema (`schema_migrations`)**: Ghi nhận thêm phiên bản `V9` kèm mã băm SHA-256 chuẩn hóa dòng LF sau khi thực thi dọn bảng di sản và tạo chỉ mục duy nhất.
- **Nhận xét Giảng viên (`lecturer_feedback`)**: Giữ nguyên cấu trúc cột hiện hành, bổ sung ràng buộc duy nhất vật lý ở cấp CSDL cho từng đích nhận xét (`branching_attempt_id` hoặc `review_submission_id` khác rỗng) nhằm đảm bảo tối đa một bản ghi nhận xét cho mỗi lượt làm/bài nộp ngay cả khi có truy vấn đồng thời ngoài tầng dịch vụ.
- **4 Bảng Di sản Khung sườn V1 (`simulation_sessions`, `student_arguments`, `debate_sessions`, `debate_messages`)**: Các thực thể mang thuật ngữ cấm không được bất kỳ module nào sử dụng, được xác minh trống và gỡ bỏ hoàn toàn khỏi lược đồ vật lý tại `V9`.
- **Sự kiện Nhật ký Kiểm toán (`audit_events`)**: Đối tượng tra cứu trên màn `10.9`, được ánh xạ hai chiều giữa mã sự kiện/lý do nội bộ và bộ từ khóa nhãn hiển thị tiếng Việt – tiếng Anh khi tìm kiếm.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Trên khóa học có `N >= 2` sinh viên ghi danh, API và màn hình Bàn học Sinh viên luôn trả về chính xác `1` dòng cho mỗi lượt làm đang dở (`0` bản ghi nhân bản trong `100%` trường hợp kiểm thử).
- **SC-002**: `100%` truy vấn tìm kiếm trên màn `10.9` bằng nhãn tiếng Việt hoặc tiếng Anh của `10` loại sự kiện kiểm toán và `3` lý do đăng nhập thất bại trả về đúng tập kết quả tương đương khi lọc theo mã sự kiện gốc.
- **SC-003**: `100%` yêu cầu tải tệp vượt ngưỡng `50 MB` hoặc truyền UUID sai định dạng trên các đường dẫn tài liệu bị chặn ngay ở ranh giới đầu vào với mã `400` (`0` trường hợp trả về `500` hoặc ghi tệp quá khổ vào kho lưu trữ), và `100%` nỗ lực đổi tiêu đề `X-Forwarded-For` vượt ngưỡng đăng nhập sai bị chặn `429`.
- **SC-004**: Migration `V9` chạy thành công và lũy đẳng (`idempotent` ở lần chạy thứ hai qua `schema_migrations`) trên PostgreSQL 16: `0` bảng mang tên cấm còn tồn tại trong `information_schema.tables`, `2` chỉ mục duy nhất hiện diện trên `lecturer_feedback`, và `100%` trường hợp thử nghiệm có dữ liệu giả lập trong bảng cũ đều chặn xóa an toàn.
- **SC-005**: Toàn bộ lệnh kiểm tra chất lượng cục bộ và CI (`backend`: `lint`, `build` tạo đúng `dist/main.js`, `test`, `test:e2e` trên PG16; `ai-service`: `pytest` trên PG16 với `0` bài truy xuất vector bị bỏ qua; `frontend`: `l10n-approval-check.mjs --release`) thực thi xanh (`exit 0`), và kiểm thử âm tính khi ngắt PostgreSQL trả về lỗi khác `0` đúng kỳ vọng.

## Assumptions

- Môi trường PostgreSQL hiện hành của dự án hoàn toàn không chứa dữ liệu nghiệp vụ thật trong 4 bảng V1 cũ (`simulation_sessions`, `student_arguments`, `debate_sessions`, `debate_messages`) do không có bất kỳ dòng mã nguồn nào ghi vào các bảng này; tuy nhiên migration `V9` vẫn bắt buộc kiểm tra đếm dòng tự động thay vì giả định mù quáng.
- Gói `SLICE-01` gốc không chỉnh sửa `.tsx`/locale; **remediation batch `F-01`..`F-07` được PO cấp quyền mở rộng có kiểm soát** sang `frontend/nginx.conf`, `frontend/src/services/materialService.ts` (+ `materialService.spec.ts`, `frontend/package.json`), giữ nguyên **zero thay đổi tệp `.tsx` hay bộ từ điển `vi.json`/`en.json`** (`2.116/2.116 APPROVED` bảo toàn nguyên vẹn). Trong phạm vi PR sau nghiệm thu, cho phép đính kèm `3` tài liệu nền `SLICE-00` (`PO-SCOPE-DECISIONS.md`, `DOCUMENTATION-HANDOFF.md`, `ADR-003` giữ `PROPOSED`) ở commit tài liệu tách biệt với commit mã sản phẩm.
- Việc kích hoạt nút khóa Required Status Checks trong phần cài đặt GitHub Repository Ruleset (`25134486`) sẽ do chính Product Owner thực hiện sau khi các workflow cập nhật ở gói này được hợp nhất lên `develop` (tuân thủ giới hạn quyền trong chỉ đạo PO ngày `06/12/2026`).
