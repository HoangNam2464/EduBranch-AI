# QA-017 — Bộ Kịch bản Human UAT Theo Mục tiêu Người dùng & Biên bản Nghiệm thu

> **Master Task**: `QA-017` (`EBA-82` / Master `EBA-433`) · **Điều phối UAT**: **Ngọc Đức** & **Nguyễn Hoàng Nam (PO)**
> **Cập nhật lần cuối**: `2026-12-07` · **Hồ sơ Expert Review / Defect Triage đi kèm**: [`QA-017-DEFECT-TRIAGE-AND-EXPERT-REVIEW.md`](QA-017-DEFECT-TRIAGE-AND-EXPERT-REVIEW.md)
> **TRẠNG THÁI QUẢN TRỊ BẮT BUỘC (`AGENTS.md Rule 8 & 10`)**:
> **`Human UAT` = `PENDING HUMAN EXECUTION` (`CHƯA ĐÓNG DONE TRÊN JIRA`)**.
> Kiểm thử tự động (`QG1`), review độc lập (`QG2`) và lượt đóng vai trên trình duyệt thật của tác nhân AI (`Expert Review / Agent Autonomous Browser QA`) **tuyệt đối không thay thế** phiên kiểm thử chấp nhận của giảng viên và sinh viên thật. Chỉ chuyển `EBA-82` sang `Done` sau khi người dùng thật hoàn thành nhiệm vụ và ký xác nhận tại **Mục 5**.

---

## 1. Môi trường Chạy Thật & Tài khoản Dành cho Người Thử Nghiệm

### 1.1 Khởi động nhanh từ nhánh `develop` mới nhất
```powershell
# Tại thư mục chính D:\CAPSTONE_2026\EduBranch-AI
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```
- **Địa chỉ ứng dụng Web**: `http://localhost:5173` *(hoặc URL HTTPS Pilot khi mở cho Mentor)*
- **Hộp thư cục bộ (nhận email Quên mật khẩu / Xác minh liên kết / Nhắc hạn)**: `http://127.0.0.1:8025`

### 1.2 Tài khoản Học thuật Mẫu (`Mật khẩu chung: EduBranch@2026`)

| Vai trò | Email | Cổng đăng nhập | Trạng thái dữ liệu ban đầu |
|---|---|---|---|
| **Quản trị viên (`ADMIN`)** | `admin.qtht@vku.udn.vn` | `/admin/login` | Có quyền xác minh giảng viên mới, quản lý người dùng/học phần/tình huống, xem biểu đồ hoạt động `7/30 ngày` & nhật ký hệ thống. |
| **Giảng viên (`LECTURER`)** | `gv.tranminhkhoi@vku.udn.vn` | `/login` | Giảng viên đã xác minh, phụ trách học phần **`BUS302`** (*Quản trị Chuỗi cung ứng Chiến lược*, mã mời `BUS302VKU`) và **`LAW204`** (`LAW204VKU`), đã có tình huống `Branching Study` & `Review Study` xuất bản. |
| **Sinh viên 1 (`STUDENT`)** | `sv.nguyenminhanh@vku.udn.vn` | `/login` | Đã tham gia lớp `BUS302`, sẵn sàng trải nghiệm ngay bài học tình huống. |
| **Sinh viên 2 (`STUDENT`)** | `sv.lethaochi@vku.udn.vn` | `/login` | Tài khoản chưa tham gia lớp `BUS302` để kiểm thử tự tìm chỗ nhập mã mời vào lớp. |

---

## 2. Kịch bản Human UAT Theo Mục tiêu Nghiệp vụ (`Goal-Driven — Không Chỉ Dẫn Từng Nút`)

> **Quy tắc điều phối viên UAT (chống thiên lệch khả năng sử dụng)**:
> Khi giao nhiệm vụ cho người thử nghiệm, **chỉ đọc phần "Bối cảnh & Mục tiêu giao cho người dùng"**, **tuyệt đối không chỉ trước tên menu, vị trí nút bấm hay thứ tự màn hình**. Quan sát nơi người dùng dừng lại đọc lâu, bấm nhầm hoặc hỏi lại để ghi trung thực vào Mục 3.

### `UAT-01` — Giảng viên mới đăng ký tài khoản & Quản trị viên xét duyệt quyền giảng dạy
- **Người thực hiện**: 1 người đóng vai Giảng viên mới + 1 người đóng vai Quản trị viên.
- **Bối cảnh & Mục tiêu giao cho người dùng**:
  1. *(Giao cho Giảng viên mới)*: *"Thầy/cô lần đầu biết đến EduBranch AI. Hãy tự tạo một tài khoản giảng viên mới bằng email trường và thử bắt đầu tạo một học phần đầu tiên."*
  2. *(Giao cho Quản trị viên)*: *"Có một giảng viên vừa đăng ký mới đang chờ cấp quyền giảng dạy. Hãy kiểm tra trên hệ thống quản trị và phê duyệt cho giảng viên này hoạt động."*
  3. *(Giao lại cho Giảng viên mới)*: *"Sau khi quản trị viên báo đã duyệt xong, thầy/cô hãy kiểm tra lại xem mình đã vào được không gian làm việc của giảng viên chưa."*
- **Tiêu chí quan sát của Điều phối viên (không đọc cho người thử)**: Giảng viên mới bị giữ ở trạng thái chờ xác minh trước khi được duyệt (`403 LECTURER_NOT_VERIFIED` nếu gọi nghiệp vụ); sau khi Admin duyệt trên khu vực người dùng, giảng viên vào được Dashboard ngay mà không phải tạo lại tài khoản.

### `UAT-02` — Chuẩn bị học phần, đưa giáo trình lên hệ thống & dùng AI soạn nháp tình huống từ tài liệu
- **Người thực hiện**: Giảng viên (`gv.tranminhkhoi@vku.udn.vn` hoặc tài khoản vừa được duyệt).
- **Tài liệu cung cấp**: 1 tệp giáo trình/đề cương `.pdf` hoặc `.docx` thật của môn học (`<= 50 MB`).
- **Bối cảnh & Mục tiêu giao cho người dùng**:
  *"Thầy/cô chuẩn bị dạy một học phần mới trong học kỳ này. Hãy tạo học phần đó (có mã môn học), đưa tệp giáo trình thật lên hệ thống, kiểm tra xem hệ thống đã đọc và tách nội dung giáo trình đầy đủ chưa, sau đó nhờ AI soạn nháp 1 bài tập tình huống rẽ nhánh (`Branching Study`) và 1 bài phân tích mở (`Review Study`) dựa trên chính tài liệu vừa tải lên."*
- **Tiêu chí quan sát của Điều phối viên**: Người dùng có tự nhận biết được khi nào tài liệu xử lý xong (`COMPLETED`), có tự tìm được nơi xem đoạn trích nguồn (`02.7`) và có biết khi nào AI đang sinh tình huống hay đã hoàn tất không; cả 2 bài sinh ra đều khởi tạo ở trạng thái `DRAFT`.

### `UAT-03` — Biên tập, cấu hình yêu cầu sư phạm, xuất bản cho sinh viên & tạo phiên bản mới
- **Người thực hiện**: Giảng viên.
- **Bối cảnh & Mục tiêu giao cho người dùng**:
  *"Trước khi giao bài tình huống rẽ nhánh vừa tạo cho lớp, thầy/cô muốn: kiểm tra lại các đoạn giáo trình được trích dẫn, đánh dấu ít nhất 1 bước quyết định quan trọng buộc sinh viên phải giải thích lý do lựa chọn, giới hạn sinh viên được làm tối đa 2 lượt, đặt hạn nộp bài, rồi chính thức phát hành bài tập cho sinh viên. Sau khi phát hành xong, thầy/cô muốn tạo một bản chỉnh sửa mới (`v2`) cho học kỳ tới mà không làm ảnh hưởng bài các em đang làm."*
- **Tiêu chí quan sát của Điều phối viên**: Luồng 4 bước kiểm duyệt (`DRAFT → REVIEWED → APPROVED → PUBLISHED`) có dễ hiểu không; giảng viên có tự tìm thấy cấu hình nút trọng tâm (`Pivotal`), giới hạn lượt làm (`maxAttempts`), hạn nộp (`dueAt`) và thao tác tạo phiên bản `v2` (trong khi sinh viên vẫn chỉ thấy bản `v1 PUBLISHED`) không.

### `UAT-04` — Sinh viên tham gia lớp học & hoàn thành bài học tình huống rẽ nhánh (`Branching Study`)
- **Người thực hiện**: Sinh viên (`sv.lethaochi@vku.udn.vn` + mã mời lớp `BUS302VKU` hoặc mã mời lớp mới tạo ở `UAT-02`).
- **Bối cảnh & Mục tiêu giao cho người dùng**:
  *"Giảng viên vừa gửi cho bạn mã lớp `BUS302VKU`. Hãy đăng nhập, dùng mã này để vào lớp, tìm bài tập tình huống rẽ nhánh của môn học và hoàn thành trọn vẹn 1 lượt học: đưa ra các quyết định trong tình huống, xem lại hành trình và giải thích lập luận cho quyết định của mình, trao đổi phản biện với trợ lý AI, viết suy ngẫm tổng kết cuối bài, rồi thử làm lại một lượt thứ hai theo hướng quyết định khác."*
- **Tiêu chí quan sát của Điều phối viên**:
  - Pha trải nghiệm không hiển thị hệ quả hay ô bắt giải thích giữa chừng.
  - Pha xem lại hành trình mở khóa hệ quả & nhánh thay thế, yêu cầu nhập lập luận ở nút trọng tâm trước khi sang phản tư.
  - Phản biện AI chỉ đặt câu hỏi gợi mở Socratic (tối đa 2 vòng, **0 chấm điểm / 0 phán xét đạt-trượt**).
  - Lượt làm lại tạo `Attempt #2` độc lập, không xóa dữ liệu lượt 1.

### `UAT-05` — Sinh viên thực hiện bài phân tích tình huống mở (`Review Study`)
- **Người thực hiện**: Sinh viên (`sv.nguyenminhanh@vku.udn.vn` hoặc `sv.lethaochi@vku.udn.vn`).
- **Bối cảnh & Mục tiêu giao cho người dùng**:
  *"Từ trang làm việc của sinh viên, hãy mở bài tập dạng Phân tích tình huống mở (`Review Study`) của lớp `BUS302`, đọc bối cảnh & câu hỏi vấn đề, sau đó soạn và nộp bài phân tích bối cảnh, giải pháp đề xuất và lập luận bảo vệ giải pháp của bạn."*
- **Tiêu chí quan sát của Điều phối viên**: Đi thẳng từ Bàn học vào đúng không gian `Review Study`; nộp bài thành công, tải lại trang (`F5`) dữ liệu vẫn giữ nguyên và ngăn nộp trùng trên cùng phiên bản bài.

### `UAT-06` — Giảng viên theo dõi bài làm, tham khảo gợi ý nháp AI & gửi nhận xét định tính
- **Người thực hiện**: Giảng viên → sau đó Sinh viên kiểm tra lại.
- **Bối cảnh & Mục tiêu giao cho người dùng**:
  1. *(Giao cho Giảng viên)*: *"Hãy tìm bài làm vừa nộp của sinh viên, đọc hành trình/phân tích và lập luận của em ấy, thử dùng tính năng AI gợi ý nháp nhận xét để tham khảo, chỉnh sửa lại theo lời nhận xét sư phạm của riêng thầy/cô rồi gửi phản hồi cho sinh viên."*
  2. *(Giao cho Sinh viên)*: *"Giảng viên vừa gửi nhận xét cho bài làm của bạn. Hãy đăng nhập và tìm đọc nhận xét đó."*
- **Tiêu chí quan sát của Điều phối viên**: Bản nháp AI chỉ mang tính định tính (`Zero AI Grading`, không tự lưu khi giảng viên chưa bấm gửi); sinh viên nhìn thấy rõ tên giảng viên và nội dung nhận xét trên màn kết quả bài làm.

### `UAT-07` — Chuyển đổi ngôn ngữ Tiếng Việt / Tiếng Anh & sử dụng trên màn hình nhỏ
- **Người thực hiện**: Bất kỳ người thử nghiệm nào (Giảng viên hoặc Sinh viên).
- **Bối cảnh & Mục tiêu giao cho người dùng**:
  *"Hãy chuyển giao diện sang tiếng Anh để kiểm tra vài màn hình bạn vừa dùng, sau đó chuyển lại tiếng Việt; đồng thời thử thu hẹp cửa sổ trình duyệt về kích thước laptop nhỏ (hoặc mở trang chủ trên điện thoại) xem có chỗ nào khó đọc hoặc bị che khuất nút thao tác không."*
- **Tiêu chí quan sát của Điều phối viên**: Mỗi màn hình hiển thị thuần một ngôn ngữ (không pha trộn Việt–Anh), không tràn thanh cuộn ngang, các nút chính vẫn dễ bấm.

### `UAT-08` — Kết thúc học kỳ: Lưu trữ & khôi phục học phần
- **Người thực hiện**: Giảng viên.
- **Bối cảnh & Mục tiêu giao cho người dùng**:
  *"Giả sử học kỳ đã kết thúc, thầy/cô muốn cất một học phần thử nghiệm vào mục lưu trữ để không còn chỉnh sửa hay tải thêm tài liệu nhầm, sau đó thử tìm lại học phần đã lưu trữ đó và khôi phục lại trạng thái hoạt động."*
- **Tiêu chí quan sát của Điều phối viên**: Học phần lưu trữ giữ nguyên toàn bộ tài liệu & tình huống cũ ở chế độ chỉ đọc; khôi phục xong hoạt động bình thường trở lại.

---

## 3. Phiếu Ghi nhận Quan sát Thực tế & Điểm Mắc kẹt (`Human Usability Log`)

*(Thang điểm: `1 = Rất khó hiểu, cần làm lại` → `5 = Rõ ràng, tự nhiên, dùng ngay trong lớp học`)*

| Mã kịch bản | Họ tên & Vai trò người thử | Hoàn thành không cần gợi ý? (`Có` / `Cần hỗ trợ` / `Không`) | Điểm ngập ngừng / Câu chữ hoặc bố cục gây khó hiểu | Độ rõ ràng (`1–5`) | Tính sư phạm (`1–5`) | Phản hồi nguyên văn của người dùng |
|---|---|:---:|---|:---:|:---:|---|
| `UAT-01` | | | | | | |
| `UAT-02` | | | | | | |
| `UAT-03` | | | | | | |
| `UAT-04` | | | | | | |
| `UAT-05` | | | | | | |
| `UAT-06` | | | | | | |
| `UAT-07` | | | | | | |
| `UAT-08` | | | | | | |

---

## 4. Nhật ký Phân loại Lỗi Phát sinh Trong Phiên Human UAT (`Defect Triage Log`)

> *Các phát hiện từ đợt **Expert Review / Agent Autonomous Browser QA** trước phiên Human UAT đã được phân loại và lưu chi tiết tại [`QA-017-DEFECT-TRIAGE-AND-EXPERT-REVIEW.md`](QA-017-DEFECT-TRIAGE-AND-EXPERT-REVIEW.md) và [`../master-execution/13-PRODUCT-EXPERIENCE-BACKLOG.md`](../master-execution/13-PRODUCT-EXPERIENCE-BACKLOG.md). Bảng dưới đây dành riêng cho lỗi do người dùng thật phát hiện.*

| Mã lỗi | Kịch bản & Màn hình | Độ phân giải & Ngôn ngữ (`VI`/`EN`) | Mức độ (`Blocker`/`High`/`Medium`/`Low`) | Bước tái hiện thực tế | Người xử lý & Commit xác nhận |
|---|---|---|---|---|---|
| *(Chờ phiên Human UAT người thật)* | — | — | — | — | — |

---

## 5. Biên bản Ký Nghiệm thu Human UAT (Bắt buộc trước khi chuyển `EBA-82` sang `Done`)

| Vai trò nghiệm thu | Họ và tên | Email / Mã GV-SV | Ngày thực hiện (`YYYY-MM-DD`) | Kết luận (`APPROVED` / `CONDITIONAL` / `CHANGES_REQUESTED`) | Xác nhận |
|---|---|---|---|---|---|
| **Điều phối viên QA / UAT** | Ngọc Đức | | `PENDING` | `PENDING HUMAN EXECUTION` | |
| **Giảng viên đánh giá thực tế** | | | `PENDING` | `PENDING HUMAN EXECUTION` | |
| **Sinh viên đánh giá #1** | | | `PENDING` | `PENDING HUMAN EXECUTION` | |
| **Sinh viên đánh giá #2** | | | `PENDING` | `PENDING HUMAN EXECUTION` | |
| **Product Owner** | Nguyễn Hoàng Nam | | `PENDING` | `PENDING HUMAN EXECUTION` | |
