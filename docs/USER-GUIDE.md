# Cẩm nang Hướng dẫn Sử dụng EduBranch AI (Dành cho Giảng viên, Sinh viên & Quản trị viên)

> - **Document Class**: `[SUPPORTING GUIDE]` (Tài liệu Hướng dẫn Sử dụng Thực tế Theo Vai trò)
> - **Jira Task**: `EBA-106` (`[QA-024] Test Case Documents & User Guide`)
> - **Ngày cập nhật**: `2026-12-08` · **Đối chiếu thiết kế**: Figma `EduBranch AI – Screens` ([`05_FIGMA.md`](05_FIGMA.md)), Kiến trúc Giao diện 5 Tầng (`.agents/skills/edubranch-product-design/SKILL.md`) & bản build thực tế tại `http://localhost:5173`
> - **Nguyên tắc đồng bộ**: Toàn bộ hình ảnh trong tài liệu này được chụp trực tiếp từ hệ thống đang chạy thật. Khi bất kỳ màn hình nào được tinh chỉnh ở các đợt nâng cấp trải nghiệm tiếp theo, ảnh chụp và mô tả tương ứng bắt buộc được cập nhật đồng bộ.

---

## Giới thiệu Ngắn về EduBranch AI

**EduBranch AI** là nền tảng học tập tình huống thực nghiệm và rèn luyện tư duy phản biện bậc Đại học. Thay vì chấm điểm trắc nghiệm đúng/sai tự động, hệ thống đặt sinh viên vào các tình huống chuyên môn gần với thực tiễn dựa trên chính giáo trình của môn học:

- **Tình huống rẽ nhánh (`Branching Study`)**: Sinh viên liên tiếp đưa ra quyết định qua từng bước, sau đó nhìn lại toàn bộ hệ quả, giải thích lý do lựa chọn, trao đổi phản biện gợi mở với AI và viết suy ngẫm tổng kết.
- **Phân tích tình huống mở (`Review Study`)**: Sinh viên đọc bối cảnh học thuật, tự phân tích vấn đề, đề xuất giải pháp và bảo vệ lập luận của mình.
- **Giảng viên giữ trọn quyền học thuật**: AI chỉ hỗ trợ soạn nháp tình huống từ giáo trình và đặt câu hỏi gợi mở Socratic (tối đa 2 vòng). AI **không bao giờ chấm điểm hay xếp loại đạt/trượt**; mọi nhận xét học thuật đều do giảng viên biên soạn và quyết định.

---

## Phần 1 — Bắt đầu Sử dụng: Đăng ký, Đăng nhập & Ngôn ngữ

### 1.1. Đăng nhập vào hệ thống
1. Mở trình duyệt và truy cập địa chỉ hệ thống (ví dụ: `http://localhost:5173`).
2. Bấm **Đăng nhập** ở góc trên bên phải trang chủ để vào màn hình đăng nhập dành cho **Giảng viên** và **Sinh viên**.
3. Nhập **Email** và **Mật khẩu** của bạn:
   - Tích chọn **Ghi nhớ đăng nhập** nếu muốn duy trì phiên làm việc trong `30 ngày` trên thiết bị cá nhân (nếu không tích, phiên sẽ tự hết hạn sau `8 giờ`).
   - Nếu quên mật khẩu, bấm **Quên mật khẩu?**, nhập email để nhận liên kết đặt lại mật khẩu dùng một lần.
   - Khi quản trị viên đã bật khóa tích hợp đám mây của trường, bạn cũng có thể bấm nút **Google** hoặc **Microsoft** để đăng nhập nhanh; nếu trùng email với tài khoản có sẵn, hệ thống sẽ yêu cầu xác nhận mật khẩu hoặc email một lần để bảo vệ tài khoản của bạn.
4. Bạn có thể chuyển đổi ngôn ngữ hiển thị **Tiếng Việt (`VI`)** hoặc **Tiếng Anh (`EN`)** tại thanh điều hướng trang chủ, thanh đầu trang bên trong ứng dụng hoặc mục **Hồ sơ tài khoản** (các trang đăng nhập/đăng ký lược bỏ nút chuyển ngôn ngữ để giữ bố cục biểu mẫu tinh gọn, tự động bảo toàn lựa chọn ngôn ngữ đã lưu).

![Màn hình Đăng nhập Giảng viên và Sinh viên](assets/user-guide/01-landing-and-login.png)

### 1.2. Đăng ký tài khoản mới
1. Từ màn hình đăng nhập, bấm **Đăng ký ngay** (hoặc truy cập `/register`).
2. Chọn đúng vai trò của bạn ở thanh chọn phía trên:
   - **Sinh viên**: Điền *Họ và tên*, *Email trường*, *Mã số sinh viên* và *Mật khẩu* (tối thiểu 8 ký tự). Sau khi đăng ký, bạn vào thẳng **Bàn học Sinh viên**.
   - **Giảng viên**: Điền *Họ và tên*, *Email công tác*, chọn *Khoa / Bộ môn* từ danh sách (hoặc chọn *Khoa / Đơn vị khác* để tự nhập) và *Mật khẩu*.
3. **Lưu ý dành cho Giảng viên mới**: Để đảm bảo an toàn học thuật, tài khoản giảng viên tự đăng ký sẽ ở trạng thái **Chờ xác minh**. Sau khi Quản trị viên nhà trường phê duyệt, bạn chỉ cần bấm **Kiểm tra trạng thái** (hoặc đăng nhập lại) là có thể bắt đầu tạo học phần ngay.

![Màn hình Đăng ký tài khoản theo vai trò](assets/user-guide/02-register-role-selection.png)

---

## Phần 2 — Hướng dẫn Dành cho Giảng viên (`Lecturer`)

### Mục tiêu 2.1. Nắm bắt nhanh công việc cần xử lý tại Dashboard
Ngay sau khi đăng nhập, bạn được đưa tới **Dashboard Giảng viên**:
- Xem nhanh tổng số học phần phụ trách, số lượng tình huống đang giảng dạy và danh sách bài làm mới của sinh viên đang chờ bạn nhận xét ngay trong tầm mắt đầu trang (trên lịch tháng).
- Bấm trực tiếp vào các thẻ **Hành động nhanh**, thanh menu bên trái (**Bảng điều khiển**, **Khóa học**, **AI Studio**, **Case Study**, **Phản hồi sinh viên**, **Thống kê học tập**, **Nghiên cứu & Rubric**) hoặc mở bảng tìm kiếm lệnh nhanh **`Ctrl+K` (`⌘K`)** trên thanh đầu trang để nhảy thẳng tới bất kỳ học phần, tình huống hay không gian làm việc nào trong 1 thao tác.

![Dashboard tổng quan của Giảng viên](assets/user-guide/03-lecturer-dashboard.png)

### Mục tiêu 2.2. Tạo khóa học, lấy mã mời lớp & tải giáo trình lên hệ thống
1. Chọn mục **Khóa học** ở thanh menu bên trái, bấm **Tạo khóa học** và điền *Mã môn học* (bắt buộc, ví dụ `BUS302`), *Tên khóa học* cùng mô tả ngắn.
2. Bấm vào thẻ khóa học để mở ngăn thông tin bên phải:
   - **Mời sinh viên & xem danh sách lớp**: Sao chép **Mã mời lớp** (ví dụ `BUS302VKU` hoặc `LAW204VKU`) gửi cho sinh viên, đồng thời theo dõi trực tiếp **Danh sách sinh viên ghi danh (Sĩ số)** và **Tổng lượt làm bài** ngay trong ngăn chi tiết khóa học.
   - Bấm trực tiếp vào dòng **Tài liệu**, **Case Study** hoặc **AI Studio** trong ngăn chi tiết khóa học để mở đúng không gian của học phần đó.
   - **Tải giáo trình / đề cương**: Bấm **Chọn tài liệu** và tải lên các tệp **`.pdf` hoặc `.docx` (tối đa `50 MB` mỗi tệp)**. Chờ vài giây để hệ thống đọc văn bản, hiển thị số trang & số đoạn nội dung nguồn và chuyển trạng thái sang **Hoàn tất**. Ngay đầu trang học phần là thanh chuyển ngữ cảnh **`Tài liệu môn học | Case Study | AI Studio`** giúp bạn chuyển đổi mượt mà giữa ba không gian của cùng học phần chỉ với 1 cú nhấp mà không cần quay lại danh sách khóa học.

![Quản lý học phần, mã mời lớp và danh sách giáo trình](assets/user-guide/04-lecturer-course-materials.png)

3. **Kiểm tra nội dung hệ thống đã đọc từ giáo trình**: Bấm vào hành động xem nội dung trên tài liệu đã xử lý xong để mở trang **Nội dung tài liệu đã đọc**. Tại đây bạn kiểm tra được chính xác từng đoạn nội dung nguồn theo số trang mà AI sẽ dùng làm căn cứ biên soạn tình huống.

![Nội dung tài liệu đã đọc từ giáo trình học phần](assets/user-guide/05-lecturer-rag-source-inspector.png)

### Mục tiêu 2.3. Dùng AI Studio soạn nháp tình huống bám sát giáo trình
1. Từ **Dashboard Giảng viên**, bấm nút **`+ Tạo Case mới`** (hoặc vào mục **Case Study** ở thanh menu bên trái rồi chọn tạo tình huống bằng AI) để mở **AI Studio**.
2. Thực hiện lần lượt 3 bước theo thanh tiến trình trên màn hình:
   - **Bước 1 — Khóa học & chế độ học**: Chọn *Khóa học* phụ trách và chọn phương thức phù hợp với mục tiêu buổi học — **Tình huống rẽ nhánh (`Branching Study`)**, **Phân tích tình huống mở (`Review Study`)** hoặc **Tạo thủ công từ đầu**.
   - **Bước 2 — Chủ đề & tài liệu nguồn**: Nhập chủ đề trọng tâm, độ khó, bối cảnh mong muốn và tích chọn các *Tài liệu giáo trình* (`PDF`/`DOCX` đã xử lý hoàn tất) làm căn cứ học thuật.
   - **Bước 3 — Xem lại & khởi tạo**: Kiểm tra lại tóm tắt cấu hình và bấm bắt đầu sinh tình huống.
3. Mọi tình huống AI tạo ra luôn ở trạng thái **Bản nháp (`DRAFT`)** và sinh viên chưa thể nhìn thấy cho tới khi bạn duyệt và xuất bản.

![Không gian AI Studio 3 bước sinh tình huống từ giáo trình](assets/user-guide/06-lecturer-ai-studio.png)

### Mục tiêu 2.4. Biên tập cây quyết định, thiết lập yêu cầu sư phạm & xuất bản 4 bước
1. Vào mục **Case Study** ở thanh menu bên trái, mở bản nháp cần rà soát để vào **Không gian Duyệt & Biên tập Tình huống**.
2. Kiểm tra và tinh chỉnh nội dung:
   - Ngay đầu trang là **Thanh duyệt case cố định (`Sticky Governance Bar`)** giúp bạn **Lưu thay đổi** bản nháp riêng biệt hoặc chuyển tiếp qua 4 bước **`Bản nháp (DRAFT)` → `Đã rà soát (REVIEWED)` → `Đã phê duyệt (APPROVED)` → `Đã xuất bản (PUBLISHED)`** mà không cần cuộn xuống cuối trang. Nếu bạn chuyển đổi phiên bản khi đang có chỉnh sửa chưa lưu, hệ thống sẽ cảnh báo xác nhận để tránh mất dữ liệu.
   - Đọc đối chiếu thẻ **Đoạn nguồn được trích**: với tình huống do AI sinh từ giáo trình, hệ thống hiển thị chính xác các đoạn trích và số trang thực tế mà AI đã truy xuất; với tình huống biên soạn thủ công, hệ thống hiển thị trung thực danh sách tài liệu học phần để đối chiếu mà không gắn giả trích dẫn AI.
   - Với bài *Branching Study*, bấm vào từng nút quyết định trên sơ đồ để sửa mô tả tình huống, các phương án lựa chọn và hệ quả tương ứng. Hệ thống tự động kiểm tra tính toàn vẹn của cây (không có nhánh cụt lỗi hoặc vòng lặp).
   - Tích chọn **Quyết định then chốt (`Pivotal`)**, thiết lập **Số lượt làm tối đa**, **Hạn nộp bài** và **Chính sách quá hạn**.
3. **Quản lý bản chỉnh sửa gọn gàng**: Tại kho **Case Study**, các bản chỉnh sửa của cùng một tình huống được gom gọn thành 1 thẻ đại diện (ưu tiên bản **Đã xuất bản** đang sử dụng kèm lối tắt mở nhanh **Bản nháp** nếu bạn đang biên tập dở). Khi một tình huống có từ 2 bản chỉnh sửa trở lên, mục **Lịch sử chỉnh sửa** sẽ hiển thị bên trong không gian biên tập để bạn chuyển đổi hoặc đối chiếu mà không làm rối thẻ danh sách.

![Không gian biên tập cây quyết định và thanh kiểm duyệt 4 bước](assets/user-guide/07-lecturer-case-review-editor.png)

### Mục tiêu 2.5. Xem bài làm sinh viên, tham khảo nháp gợi ý AI & gửi nhận xét định tính
1. Mở mục **Phản hồi sinh viên** trên thanh menu bên trái để xem danh sách bài làm sinh viên đã hoàn thành.
2. Chọn một bài làm để đọc chi tiết toàn bộ lộ trình quyết định (hoặc bài phân tích mở), lập luận và phần suy ngẫm của sinh viên.
3. Bạn có thể bấm **AI gợi ý nháp nhận xét** để AI tóm lược gợi ý phản hồi sư phạm ban đầu (không chấm điểm, không tự động lưu), sau đó biên tập lại bằng ngôn từ chuyên môn của riêng bạn và bấm **Gửi nhận xét**.
4. Ngoài ra, bạn có thể mở mục **Thống kê học tập** ở thanh menu bên trái (hệ thống tự động chọn sẵn tình huống đã xuất bản mới nhất) để xem tỷ lệ sinh viên rẽ theo từng nhánh quyết định của cả lớp, và mở mục **Rubric** ở thanh menu bên trái để chấm rubric chất lượng tình huống hoặc tải tệp **CSV nghiên cứu ẩn danh** (`rubrics` / `activity`). Mục **Hồ sơ** cá nhân (kèm tùy chọn mật khẩu & ngôn ngữ) nằm ở biểu tượng tài khoản góc trên bên phải.
5. Cuối học kỳ, tại ngăn thông tin khóa học trên trang **Khóa học**, bạn có thể **Lưu trữ** khóa học để khóa chỉnh sửa nhầm và **Khôi phục** lại bất cứ khi nào cần dùng.

![Không gian đọc bài làm và gửi nhận xét định tính của Giảng viên](assets/user-guide/08-lecturer-feedback-and-stats.png)

---

## Phần 3 — Hướng dẫn Dành cho Sinh viên (`Student`)

### Mục tiêu 3.1. Tham gia lớp học bằng mã mời & theo dõi bài tập trên Bàn học
1. Sau khi đăng nhập, bạn ở tại **Bàn học** (`/student`): nơi tập hợp các bài tình huống đang làm dở, bài tập mới được giao và lịch theo dõi học tập.
2. Để vào một lớp học mới: chọn mục **Tham gia lớp học** ở thanh menu bên trái (hoặc vào **Khóa học của tôi** rồi bấm nút **Tham gia lớp**), nhập chính xác **Mã mời lớp** do giảng viên cung cấp (ví dụ `BUS302VKU`) và xác nhận. Khóa học cùng toàn bộ bài tập đã xuất bản của lớp sẽ xuất hiện ngay trên **Bàn học** và **Khóa học của tôi**.

![Bàn học Sinh viên sau khi tham gia lớp học](assets/user-guide/09-student-desk-and-join-class.png)

### Mục tiêu 3.2. Thực hiện bài học Tình huống rẽ nhánh (`Branching Study` — 3 Pha)

#### Pha 1 — Trải nghiệm ra quyết định liên tiếp
1. Từ Bàn học, bấm mở một bài **Tình huống rẽ nhánh**.
2. Đọc kỹ bối cảnh ở từng bước, chọn phương án hành động bạn cho là hợp lý nhất và xác nhận lựa chọn để đi tiếp tới tình huống kế tiếp cho đến khi chạm kết cục cuối cùng.
3. Trong suốt pha này, hệ thống **không hiển thị hệ quả đúng/sai và không bắt viết giải thích giữa chừng** để bạn tập trung hoàn toàn vào mạch ra quyết định thực tế. Nếu bận việc giữa chừng, lần sau mở lại bạn sẽ tiếp tục ngay tại bước đang dừng.

![Pha 1 Branching Study — Đưa ra quyết định liên tiếp trong tình huống](assets/user-guide/10-student-branching-experience.png)

#### Pha 2 — Xem lại hành trình (`Journey Review`) & Viết lập luận hồi cứu
1. Ngay khi đi tới nút kết thúc, hệ thống chuyển sang màn **Xem lại hành trình**.
2. Tại đây, toàn bộ **hệ quả của từng phương án bạn đã chọn** cùng **các nhánh thay thế** được mở ra theo đúng trình tự thời gian.
3. Hãy nhập phần **Lập luận giải thích lý do lựa chọn** của bạn cho các bước quyết định (đặc biệt là những bước có gắn nhãn **Quyết định trọng tâm** — bạn cần lưu đủ lập luận tại các bước này trước khi chuyển sang bước tổng kết cuối).

![Pha 2 Branching Study — Xem lại hệ quả và viết lập luận giải thích](assets/user-guide/11-student-journey-review.png)

#### Pha 3 — Phản biện Socratic với AI, Viết phản tư, Xem nhận xét & Làm lại lượt mới
1. Sau khi lưu lập luận, chuyển sang màn **Phản tư & Tổng kết**:
   - **Phản biện cùng AI (`AI Challenge Support` — tùy chọn)**: Bạn có thể bật khung đối thoại phản biện để trợ lý AI đặt tối đa **2 vòng câu hỏi gợi mở Socratic** giúp bạn tự nhìn nhận góc khuất trong lập luận của mình (AI không chấm điểm bài của bạn).
   - **Viết bài Phản tư (`Reflection`)**: Đúc kết bài học rút ra sau toàn bộ hành trình và bấm **Nộp phản tư**.
2. Khi giảng viên đã đọc bài và gửi phản hồi, tên giảng viên cùng toàn bộ **Nhận xét định tính** sẽ hiển thị ngay trên trang kết quả bài làm này.
3. Nếu giảng viên cho phép làm nhiều lần, bạn có thể bấm **Làm lại lần mới** để thử nghiệm hướng giải quyết khác — hệ thống sẽ tạo **Lần làm thứ 2** mới hoàn toàn và giữ nguyên lịch sử lần làm trước để bạn tự đối chiếu.

![Pha 3 Branching Study — Phản tư, Phản biện Socratic AI và Nhận xét Giảng viên](assets/user-guide/12-student-reflection-and-challenge.png)

### Mục tiêu 3.3. Thực hiện bài Phân tích tình huống mở (`Review Study`)
1. Từ Bàn học, bấm vào bài tập có nhãn **Review Study** để vào thẳng không gian phân tích mở.
2. Đọc kỹ **Bối cảnh tình huống** và **Vấn đề đặt ra** ở khung đề bài.
3. Lần lượt biên soạn các phần bài làm của bạn trên biểu mẫu:
   - *Phân tích tình huống (không bắt buộc)*;
   - *Phương án giải pháp \** (bắt buộc);
   - *Lập luận căn cứ dựa trên số liệu \** (bắt buộc).
4. Bấm nộp bài phân tích. Sau khi nộp, bạn có thể tham gia **Phản biện gợi mở với AI (tối đa 2 vòng)**, viết **Phản tư sau hoạt động** và chuyển sang mục **Phản hồi** ở thanh bên trái khi giảng viên đã gửi nhận xét.

![Không gian làm bài Phân tích tình huống mở (Review Study)](assets/user-guide/13-student-review-study.png)

### Mục tiêu 3.4. Theo dõi nhắc hạn nộp bài & cập nhật hồ sơ
- Biểu tượng **Chuông thông báo** trên thanh đầu trang sẽ báo nhắc tự động trước hạn nộp bài (`24 giờ` và `2 giờ`) cũng như qua email đã đăng ký.
- Bấm vào biểu tượng tài khoản / **Hồ sơ** ở góc trên bên phải thanh đầu trang (hoặc truy cập `/student/profile`) để kiểm tra và cập nhật họ tên, mã số sinh viên, khoa và ngôn ngữ hiển thị ưa thích.

---

## Phần 4 — Hướng dẫn Dành cho Quản trị viên (`Admin`)

### Mục tiêu 4.1. Đăng nhập cổng quản trị riêng & theo dõi sức khỏe hệ thống
1. Quản trị viên đăng nhập tại đường dẫn riêng **`/admin/login`** bằng tài khoản quản trị được cấp (cổng này không dùng đăng nhập mạng xã hội Google/Microsoft để đảm bảo an toàn phân tách quyền).
2. Tại **Dashboard Quản trị**, bạn theo dõi tổng số người dùng, học phần, tình huống, trạng thái kết nối dịch vụ AI và chuyển đổi biểu đồ hoạt động hệ thống theo chu kỳ **7 ngày** hoặc **30 ngày**.

### Mục tiêu 4.2. Xét duyệt giảng viên mới & quản lý tài khoản người dùng
1. Mở mục **Người dùng** (`/admin/users`) trên thanh menu quản trị:
   - Lọc theo trạng thái **Chờ xác minh (`PENDING`)** để kiểm tra danh sách giảng viên vừa đăng ký mới.
   - Đối chiếu thông tin email/khoa công tác rồi bấm **Xác minh GV** (hoặc **Từ chối**) và xác nhận trong hộp thoại để mở quyền giảng dạy ngay lập tức cho giảng viên.
2. Khi cần thiết, bạn có thể **Khóa / Mở khóa** tài khoản vi phạm hoặc cập nhật vai trò có xác nhận. Ngay khi một tài khoản bị khóa, mọi phiên đăng nhập đang mở của tài khoản đó sẽ bị thu hồi tức thì và ghi nhận đầy đủ vào nhật ký kiểm toán.

![Màn hình Quản trị người dùng và xét duyệt tài khoản Giảng viên](assets/user-guide/14-admin-dashboard-and-users.png)

### Mục tiêu 4.3. Giám sát học phần, tình huống, nhật ký & cài đặt vận hành
- **Học phần & Tình huống**: Xem danh sách tổng thể các học phần (hỗ trợ lưu trữ hoặc khôi phục học phần ở cấp hệ thống) và trạng thái vòng đời các tình huống trên toàn trường. Theo nguyên tắc bảo mật quyền riêng tư học thuật của EduBranch AI, quản trị viên vận hành hệ thống nhưng **không xem hoặc can thiệp vào nội dung bài làm/lập luận chi tiết của sinh viên**.
- **Nghiên cứu & Rubric (`/admin/rubric` hoặc `/admin/research`)**: Chọn nhanh tình huống cần đánh giá rubric chất lượng học thuật và tải tệp **CSV nghiên cứu ẩn danh** (`activity` & `rubrics`) chỉ với 1 cú nhấp.
- **Dịch vụ AI, Nhật ký & Cài đặt**: Theo dõi tình trạng kết nối mô hình ngôn ngữ (`/admin/ai-service`), tra cứu và lọc kết quả sự kiện bảo mật (`/admin/logs` — `Tất cả` / `Thành công` / `Lỗi`) và điều chỉnh thông số vận hành chung (`/admin/settings`).
