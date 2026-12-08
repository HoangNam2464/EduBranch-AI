# EDUBRANCH MASTER EXECUTION — 14. PRODUCT EXPERIENCE & BUSINESS VALIDATION STANDARD (18-ITEM DIRECTIVE)

> - **Document Class**: `[MASTER EXECUTION ORCHESTRATION — PRODUCT QUALITY STANDARD]`
> - **Ngày thiết lập**: `2026-12-07`
> - **Nguồn gốc phê duyệt**: Thống nhất trực tiếp giữa Product Owner (**Nguyễn Hoàng Nam**) và Kiến trúc sư sản phẩm ngày `07/12/2026` (`EDUBRANCH AI — PHASE 4: PRODUCT EXPERIENCE & BUSINESS VALIDATION` & chỉ thị 18 mục `PRODUCT EXPERIENCE & BUSINESS VALIDATION DIRECTIVE`).
> - **Hiệu lực**: Bắt buộc áp dụng cho mọi agent (`Master Coordinator`, `Analyst`, `Designer/Implementer`, `Independent Reviewer`, `Browser QA`) từ Giai đoạn 4 đến khi phát hành chính thức và bảo vệ ngày `15/12/2026`.

---

## Phần I — Sáu Lớp Chất Lượng Sản Phẩm Giáo Dục Chuyên Nghiệp

Mọi thay đổi và nghiệm thu trên EduBranch AI phải đạt đồng thời **6 lớp chất lượng** theo thứ tự ưu tiên từ nghiệp vụ đến giao diện (tương tự chuẩn phần mềm chuyên ngành giáo dục đại học, y tế và hành chính công):

1. **`01 — Business Logic`**: Nghiệp vụ dạy & học tình huống bậc đại học có đúng, hợp lý, có phân quyền và trách nhiệm rõ ràng không?
2. **`02 — Information Architecture`**: Tổ chức thông tin, cấu trúc phân cấp và mối quan hệ xuyên vai trò có mạch lạc, dễ truy vết không?
3. **`03 — User Journey`**: Giảng viên (30–50 tuổi, đa dạng mức độ thành thạo công nghệ), sinh viên sử dụng lần đầu và quản trị viên có tự hoàn thành mục tiêu mà không cần hướng dẫn từng nút không?
4. **`04 — Interaction Design`**: Nút hành động chính/phụ, biểu mẫu, trạng thái chờ, cảnh báo chưa lưu và cơ chế phòng tránh/phục hồi lỗi có tự nhiên không?
5. **`05 — Visual Design`**: Mật độ chữ tinh gọn (progressive disclosure, không cắt bỏ tri thức học thuật), các thẻ/ô đồng nhất chiều cao và căn lề, không có điều khiển trùng lặp vô lý.
6. **`06 — Trust & Reliability`**: Dữ liệu học thuật phản ánh thực tế; tiến trình xử lý AI và nguồn giáo trình RAG minh bạch, trung thực 100% (cấm dựng thanh phần trăm hoặc chỉ số chất lượng giả).

---

## Phần II — Sơ Đồ Chuẩn Nghiệp Vụ & Vòng Lặp Nghiệm Thu Thực Tế

### 1. Cấu trúc phân cấp nghiệp vụ khái niệm (Chuẩn đánh giá IA & Điều hướng)

```mermaid
flowchart TD
    ROOT["EduBranch AI"]
    ADMIN["Quản trị viên"]
    LEC["Giảng viên"]
    STU["Sinh viên"]
    COURSE["Khóa học"]
    ROSTER["Danh sách lớp"]
    MAT["Tài liệu"]
    CASE["Tình huống (v1, v2...)"]
    BS["Branching Study"]
    RS["Review Study"]
    SUB["Bài làm · Lập luận · Lịch sử"]
    FB["Nhận xét · Phản tư · Thống kê"]

    ROOT --> ADMIN
    ROOT --> LEC
    ROOT --> STU
    LEC --> COURSE
    COURSE --> ROSTER
    COURSE --> MAT
    COURSE --> CASE
    MAT --- CASE
    CASE --> BS
    CASE --> RS
    BS --> SUB
    RS --> SUB
    SUB --> FB
```

### 2. Hành trình dạy & học thực nghiệm xuyên vai trò (12 bước chuẩn)

```mermaid
flowchart TD
    A["1. Giảng viên tạo học phần"] --> B["2. Tải giáo trình thực tế (PDF/DOCX)"]
    B --> C["3. Kiểm tra nội dung hệ thống đọc được & độ phủ nguồn"]
    C --> D["4. Tạo tình huống từ kiến thức môn học (AI Studio / Thủ công)"]
    D --> E["5. Giảng viên kiểm tra nguồn RAG, chỉnh sửa & cấu hình sư phạm"]
    E --> F["6. Duyệt 4 bước & xuất bản giao bài"]
    F --> G["7. Sinh viên tham gia khóa học bằng mã mời"]
    G --> H["8. Đọc bối cảnh & ra quyết định (Experience / Review Study)"]
    H --> I["9. Xem lại hệ quả & viết lập luận hậu nghiệm"]
    I --> J["10. Trao đổi phản biện Socratic với AI (tối đa 2 vòng, Zero Grading)"]
    J --> K["11. Giảng viên nhận xét định tính (có hỗ trợ gợi ý AI)"]
    K --> L["12. Sinh viên phản tư, xem nhận xét & hoàn thiện"]
```

### 3. Vòng lặp Nghiệm thu Chất lượng Sản phẩm Thực tế (`Website-First Loop`)

```mermaid
flowchart TD
    S1["Mở website thực tế (http://localhost:5173)"] --> S2["Đóng vai người dùng lần đầu"]
    S2 --> S3["Thực hiện nghiệp vụ hoàn chỉnh bằng chuột & bàn phím"]
    S3 --> S4["Phân tích thao tác, mật độ chữ, bố cục & điều hướng"]
    S4 --> S5["Kiểm tra dữ liệu thực tế, trạng thái AI & nguồn RAG"]
    S5 --> DEC{"Hợp lý, chuyên nghiệp & dễ sử dụng?"}
    DEC -- "Chưa đạt (Cải thiện theo batch + QG1/QG2 + Rebuild Docker)" --> S1
    DEC -- "Đạt Expert Review" --> S6["PO & Người dùng thật trực tiếp nghiệm thu (Human UAT)"]
    S6 --> S7["Sản phẩm đủ điều kiện phát hành"]
```

---

## Phần III — Chín Câu Hỏi Tự Kiểm Tra Bắt Buộc Trên Từng Màn Hình

Trước và sau mỗi đợt cải tiến, khi đứng trên từng màn hình sống tại `http://localhost:5173`, bắt buộc trả lời đủ 9 câu hỏi:
1. Người dùng đến màn hình này để làm gì?
2. Họ có biết ngay phải làm gì tiếp theo mà không cần người chỉ dẫn không?
3. Thông tin nào thực sự cần thiết tại thời điểm này, thông tin nào dư thừa hoặc lặp lại?
4. Chức năng và các nút điều khiển (kể cả chuyển ngôn ngữ `VI/EN`) có đặt đúng nơi, đúng tần suất không?
5. Có bước trung gian, ngăn phụ hoặc vòng lặp điều hướng nào không cần thiết không?
6. Điều gì xảy ra khi người dùng thao tác sai, quên bấm Lưu trước khi chuyển bước, tải tệp lỗi hoặc mạng/AI quá hạn?
7. Số liệu thống kê, trạng thái xử lý và đoạn trích nguồn có phản ánh chính xác dữ liệu thật không?
8. Quy trình và thuật ngữ có tự nhiên với hoạt động giảng dạy đại học (không ép giảng viên đọc thuật ngữ kỹ thuật nội bộ như `pgvector`, `DAG`, `embedding`, `JSON`) không?
9. Người lần đầu tiếp cận EduBranch AI có hoàn thành trọn vẹn công việc một cách thoải mái không?

---

## Phần IV — Nguyên Văn 18 Mục `PRODUCT EXPERIENCE & BUSINESS VALIDATION DIRECTIVE`

### 1. Thay đổi mục tiêu nghiệm thu
Không nghiệm thu dựa trên số lượng file đã sửa, số lượng unit tests `PASS` hay số lượng báo cáo nếu trải nghiệm thực tế chưa tốt. Kế thừa toàn bộ `EDUBRANCH MASTER EXECUTION`, các quyết định PO, `Specs 019–027`, kiến trúc và các bất biến sư phạm đã thống nhất; không quay lại Full Product Audit cũ.

### 2. Tư duy và vai trò đa chiều
Đánh giá và hoàn thiện sản phẩm đồng thời dưới góc nhìn: **Product Manager giáo dục**, **Business Analyst quản lý đào tạo**, **UX Researcher**, **UX/UI Designer phần mềm nghiệp vụ**, **Giảng viên đại học (30–50 tuổi)**, **Sinh viên năm đầu/lần đầu sử dụng** và **Quản trị viên vận hành**.

### 3. Kiểm thử trực tiếp toàn bộ sản phẩm trên trình duyệt thật
Bắt đầu từ website sống `http://localhost:5173` trên Google Chrome thật từ Landing Page → Đăng ký/Đăng nhập → các luồng nghiệp vụ bằng chuột và bàn phím. Không gọi tắt bằng URL ẩn, không dùng API calls/mock/fixture thay cho thao tác giao diện người dùng.

### 4. Đánh giá từng màn hình và từng thao tác
Kiểm tra toàn bộ màn hình cùng các trạng thái `loading`, `empty`, `error`, `confirmation`, `modal`, `notification`, `dropdown`, `menu`: mục đích, thông tin trọng tâm, hành động chính/phụ, số bước thao tác, khả năng tìm thấy chức năng, thuật ngữ dễ hiểu, mật độ thông tin, căn chỉnh/khoảng cách, tính nhất quán, phản hồi thao tác và phục hồi sau lỗi. Mọi thành phần giao diện phải có lý do tồn tại rõ ràng.

### 5. Đánh giá và cải thiện UX/UI
Xử lý triệt để: quá nhiều chữ/mô tả dài lặp lại; thừa card/viền/badge; lệch chiều cao và căn lề giữa các thẻ KPI/ô biểu mẫu cùng hàng; chữ tràn hoặc cắt cụt vô lý; nút chính thiếu nổi bật; hành động cùng ý nghĩa nhưng trình bày khác nhau; điều hướng vòng. Áp dụng **progressive disclosure** (giữ trọn vẹn nội dung học thuật cần đọc, thu gọn hướng dẫn phụ). Rà soát vị trí và mục đích nút chuyển ngôn ngữ `VI/EN` tại `Landing`, `Login`, `Register`, `AppShell` và `Profile` để loại bỏ điều khiển trùng lặp gây lệch/rối biểu mẫu mà vẫn bảo toàn khả năng chuyển đổi `VI/EN`.

### 6. Kiểm chứng cấu trúc nghiệp vụ và phân cấp (`PX-A`)
Đảm bảo mạch phân cấp xuyên suốt: `Vai trò → Khóa học → Thành viên lớp → Tài liệu → Tình huống → Phiên bản → Bài làm → Nhận xét → Phản tư → Thống kê`. Giảng viên luôn biết rõ mình đang đứng ở học phần nào, dùng nguồn nào, giao phiên bản tình huống nào; sinh viên biết rõ bài cần làm, hạn nộp, tiến độ và nhận xét.

### 7. Trải nghiệm giảng viên
Đi trọn vẹn hành trình người mới: `Đăng ký → Chờ/Được Admin xác minh → Đăng nhập → Tạo học phần → Quản lý lớp & mã mời → Tải giáo trình → Kiểm tra nội dung hệ thống đọc được → AI Studio / Soạn thảo → Chỉnh sửa cây/bài → Duyệt 4 bước → Xuất bản → Theo dõi bài nộp → Nhận xét → Xem thống kê`. Loại bỏ rào cản thuật ngữ kỹ thuật nội bộ không cần thiết.

### 8. Trải nghiệm sinh viên
Đi trọn vẹn hành trình người mới: `Tham gia lớp bằng mã mời → Bàn học & Khóa học của tôi → Đọc bối cảnh & ra quyết định liên tục (Experience) → Xem hệ quả & viết lập luận hậu nghiệm (Journey Review) → Phản biện Socratic với AI (1–2 vòng) → Phản tư & Làm lại (Retry) → Review Study & Phiên bản → Xem nhận xét giảng viên`. Tuyệt đối bảo toàn: không lộ hệ quả trong `Experience`, `Zero AI Grading`, không làm bài thay sinh viên, tối đa 2 vòng phản biện, bất biến lịch sử lượt làm.

### 9. Trải nghiệm quản trị viên
Kiểm chứng quản lý người dùng, xét duyệt giảng viên mới, khóa/mở khóa tài khoản, giám sát học phần/tình huống, nhật ký hệ thống, trạng thái dịch vụ AI, nghiên cứu Rubric & xuất CSV ẩn danh, cấu hình hệ thống và biểu đồ hoạt động `7/30 ngày` với số liệu khớp thực tế 100%.

### 10. Minh bạch trạng thái xử lý AI (`PX-C`)
Trên mọi tác vụ AI (`Ingestion tài liệu`, `Sinh Branching Study`, `Sinh Review Study`, `AI Challenge Support`, `AI Feedback Assist`), người dùng phải biết rõ: đã gửi yêu cầu chưa, đang xử lý bước thực tế nào (kèm thời gian chờ thực tế — **cấm thanh phần trăm giả**), đã hoàn thành chưa, kết quả nằm ở đâu, bước tiếp theo là gì, và khi lỗi (`timeout`, `429 quota`, mất mạng, lỗi tài liệu) thì nguyên nhân là gì và khôi phục thế nào mà không sinh bản ghi trùng khi bấm lặp hoặc `F5`.

### 11. Minh bạch dữ liệu tài liệu và chất lượng RAG (`PX-C`)
Phân biệt tường minh 4 chặng và khả năng kiểm chứng của giảng viên:
1. **Upload**: Tệp đã lưu thành công lên kho lưu trữ chưa.
2. **Trích xuất văn bản**: Hệ thống đọc được bao nhiêu nội dung/trang, có cảnh báo khi tệp rỗng/ảnh scan/ít chữ không.
3. **Lập chỉ mục (`Indexing`)**: Đã tách đoạn và nhúng vector sẵn sàng truy xuất ngữ nghĩa chưa.
4. **Bám nguồn thực tế (`Grounding`)**: Những tài liệu và đoạn trích nào thực sự được đưa vào yêu cầu sinh tình huống và gắn với tình huống đó để giảng viên đối chiếu ngay khi duyệt bài (không coi `COMPLETED` hay số lượng `chunks` đơn lẻ là bằng chứng đủ kiến thức cho mọi chủ đề; cấm dựng điểm chất lượng giả).

### 12. Dữ liệu nghiệp vụ học thuật thực tế (`PX-D`)
Xây dựng và duy trì bộ dữ liệu học thuật đại học nhất quán, có chiều sâu chuyên môn thực sự (giáo trình thật được phép sử dụng, nhiều giảng viên, nhiều học phần, nhiều sinh viên, nhiều tình huống `Branching` & `Review Study`, bài làm, lập luận, phản tư và nhận xét thực chất) được tạo qua luồng nghiệp vụ thật — tuyệt đối không dùng `lorem ipsum`, `Option A / Test Course` sơ sài, cũng không xâm phạm dữ liệu cá nhân thật khi chưa có phép.

### 13. Bảo toàn môi trường dự án sạch sẽ
Kế thừa kết quả `Clean Product Baseline` (`develop @ 8a265d0`): duy nhất 1 repository hoạt động trên ổ `D:`, `0` byte dữ liệu dự án trên ổ `C:`, bảo toàn toàn bộ bản sao lưu và dữ liệu nghiệp vụ hợp lệ.

### 14. Tổ chức 5 khối thực thi (`PX-A` → `PX-E`)
- **`PX-A`**: Educational Business Logic & Information Architecture.
- **`PX-B`**: Human-Centered UX/UI & Interaction.
- **`PX-C`**: AI Experience, Transparency & RAG Quality.
- **`PX-D`**: Real Academic Data & Product Content.
- **`PX-E`**: End-to-End Product Acceptance.

### 15. Phương pháp sửa lỗi theo batch và kiểm chứng lại trên giao diện
Chủ động sửa các vấn đề UI/UX, mật độ chữ, căn chỉnh, điều hướng và hành vi sai rõ ràng theo batch → `QG1` → `Independent Review (QG2)` → PR/CI/Merge → Rebuild Docker → Mở lại trình duyệt thật kiểm chứng. Các đề xuất thay đổi quy tắc nghiệp vụ đã chốt, quyền hạn hoặc mở rộng schema lớn phải gom gọn trình PO phê duyệt.

### 16. Tiêu chuẩn Human Acceptance
Tách bạch tuyệt đối giữa **`Expert Review / Agent Autonomous Browser QA`** với **`Human UAT` (`EBA-82`)** và **nghiệm thu trực tiếp của PO**. Khi người dùng thật thử nghiệm, giao nhiệm vụ theo mục tiêu (`goal-driven`), không chỉ dẫn trước từng nút bấm.

### 17. Tiêu chuẩn báo cáo hướng sản phẩm
Báo cáo ngắn gọn theo giá trị người dùng: *(1) Trước đây người dùng gặp khó khăn gì? (2) Ảnh hưởng tới nghiệp vụ/trải nghiệm ra sao? (3) Đã cải thiện thành gì? (4) Ảnh giao diện trước và sau; (5) Cách PO mở web kiểm tra trực tiếp; (6) Những điểm còn hạn chế; (7) Quyết định/credentials/công cụ cần PO cung cấp*, kèm phiên bản Docker và commit fingerprint đang chạy.

### 18. Mười tiêu chí nghiệm thu sản phẩm cuối cùng (Checklist dành cho PO & Người dùng thật)
1. Tự tìm được chức năng mà không cần hướng dẫn.
2. Giao diện gọn gàng, không có ô lệch hoặc chữ thừa.
3. Các chức năng được sắp xếp đúng nghiệp vụ giáo dục.
4. Giảng viên dễ dàng tạo khóa học và giao tình huống.
5. Biết rõ AI đã đọc được nội dung gì từ giáo trình.
6. Biết rõ AI đang xử lý, hoàn thành hay thất bại.
7. Tình huống AI tạo ra có chất lượng học thuật.
8. Sinh viên dễ dàng thực hiện toàn bộ quá trình học.
9. Dữ liệu, lịch sử và nhận xét hiển thị chính xác.
10. Sẵn sàng đưa sản phẩm cho giảng viên, sinh viên và mentor sử dụng thực tế.

---

## Phần V — Chuẩn Kiến Trúc Giao Diện 5 Tầng, 8 Layout Templates & Clean Code (`2026-12-08`)

Theo chỉ thị **`PROFESSIONAL UI ARCHITECTURE & DESIGN SKILL DIRECTIVE`** (`2026-12-08`), mọi tác vụ giao diện bắt buộc kích hoạt skill chính thức **[`.agents/skills/edubranch-product-design/SKILL.md`](../../.agents/skills/edubranch-product-design/SKILL.md)** (đã liên kết trong [`AGENTS.md`](../../AGENTS.md)):

1. **Kiến trúc 5 tầng thống nhất**: `Design Tokens → Shared Components → 8 Layout Templates (Public, Authentication, Dashboard, Management List/Table, Detail, Editor Workspace, Learning Workspace, Settings) → Business Screens → User Journeys`. Cấm vá lẻ từng thẻ/nút hoặc sinh control/card riêng lẻ lệch khỏi hệ thống dùng chung.
2. **Loại bỏ AI-generated aesthetics & đảm bảo cân đối toàn trang**: Cấm lồng thẻ có viền/bóng chồng nhiều lớp (`card-in-card`); tối đa 1 nút chính (`primary`) trên mỗi thanh công cụ; kiểm tra sự cân đối từ đầu trang tới chân trang và giữa các màn hình cùng loại nghiệp vụ.
3. **Ngôn ngữ giáo dục đại học hướng người dùng**: Tuyệt đối không gắn badge `v1`, `v2`, `v3` mặc định lên các thẻ tình huống/danh sách; không phơi bày thuật ngữ nội bộ (`chunk`, `RAG`, `embedding`, `token`, `case_group_id`, `idempotency`, `HTTP 403`) ra giao diện; giữ trọn vẹn cơ chế Case Versioning ở tầng dữ liệu và hiển thị `Lịch sử chỉnh sửa` theo nguyên tắc *progressive disclosure* trong trình biên tập.
4. **Clean Code & Comment Policy**: Không ghi nhật ký Spec/OPT-D/QG/Recovery hoặc lời dặn `"không được sửa file này"` vào runtime source code; không bao giờ dừng việc cải thiện UI/code hợp lệ vì các comment lịch sử cũ; xóa dứt điểm các component/helper cũ đã được thay thế hoàn toàn.

---

## Phần VI — Phương pháp Vận hành Design-First, Bố cục Quản trị Dạng Bảng & Vòng đời Cảnh báo (`2026-12-08`)

Theo chỉ thị **`DESIGN-FIRST PRODUCT QUALITY CORRECTION`** (`2026-12-08`), chất lượng sản phẩm được đánh giá bằng mắt người dùng thật trên Chrome chứ không bằng số lượng unit test PASS:

1. **Quy trình Design-First & Phân tách Vai trò Kiểm định**: Thực thi theo trình tự `Hiểu nghiệp vụ & dữ liệu thật → Nghiên cứu bố cục tham chiếu → Phân tích trọng lượng nội dung toàn trang → Xác lập bản thiết kế mục tiêu (Target Blueprint) → Visual Review trước khi code → Triển khai từ shared layout/component → Visual Reviewer mở Chrome độc lập + Business QA + QG2`.
2. **Vị trí Chuyển đổi Ngôn ngữ `VI/EN` (Quyết định PO `2026-12-08`)**: Mặc định Tiếng Việt (`vi`), bảo toàn lựa chọn ngôn ngữ đã lưu (`localStorage["edubranch-lang"]`) và khả năng chuyển sang Tiếng Anh (`en`); **gỡ bỏ công tắc `VI/EN` khỏi toàn bộ các trang xác thực** (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/callback`, `/auth/pending-verification`, `/admin/login`), duy trì tại thanh đầu trang ứng dụng (`HeaderActions`), `Hồ sơ tài khoản` và `PublicNav`.
3. **Dashboard Admin Trung tâm Quan sát & Tương tác**: Tổ chức đầy đủ 8 nhóm thông tin từ dữ liệu PostgreSQL thật (KPI trọng yếu, Xu hướng hoạt động theo thời gian có tooltip/hover/cô lập chuỗi số liệu, Cơ cấu người dùng & đăng ký 8 tuần, Phân bố tình huống theo chế độ & trạng thái, Tình hình dịch vụ AI, Tình trạng xử lý tài liệu, Bảng hoạt động gần đây, Vấn đề cần xử lý), tôn trọng `prefers-reduced-motion` và tuyệt đối không làm giả số liệu.
4. **Màn hình Quản lý Dữ liệu Ưu tiên Bảng & Master-Detail**: Thay các thẻ lớn lãng phí chiều cao (như thẻ khóa học 3 tầng hoặc thẻ case có khung icon rỗng `160px`) bằng bảng dữ liệu gọn gàng, danh sách hàng phân tách mảnh và khung chi tiết ngữ cảnh; bố trí chiều cao theo trọng lượng nội dung thực tế, giữ `whitespace-nowrap` cho tiêu đề cột, mã học phần, nhãn trạng thái và nút thao tác.
5. **Vòng đời Thông báo & Cảnh báo Bền vững qua PostgreSQL**: Tách bạch thông báo `Chưa đọc`, `Đã đọc / Lịch sử` và `Cảnh báo hệ thống chưa xử lý`. Xem/đánh dấu thông báo cập nhật `read_at` tức thì và bền vững sau `F5` / đăng nhập lại; bấm `Xem chi tiết` trên cảnh báo chỉ mở trang chẩn đoán chứ không tự xóa lỗi, trong khi thao tác `Ghi nhận đã xem` chuyển cảnh báo sang trạng thái đang theo dõi và tự động bật mới nếu phát sinh lỗi mới.

---

## Phần VII — Chuẩn Thiết kế Dựa trên Tham chiếu Hiện đại & Hệ Chuyển động 60fps (`2026-12-08`)

Theo chỉ thị **`PREMIUM REFERENCE-DRIVEN DESIGN`** và **`BỔ SUNG QUYỀN VÀ ĐỊNH HƯỚNG THIẾT KẾ LẠI`** (`2026-12-08`):

1. **Vòng lặp Reference-Driven Design Bắt buộc**: Mọi thiết kế và cải tiến giao diện thực thi theo chu trình 6 bước: `Reference → Structure Analysis → Design → Implementation → Visual Comparison → Interaction Testing`, đối chiếu cấu trúc DOM/CSS/Motion thực tế từ 7 nguồn chuẩn: `https://motionsites.ai`, `https://cta.gallery`, `https://fontshare.com`, `https://footer.design`, `https://studio.motionsites.ai`, `https://60fps.design` và `https://lucianlabs.dev/en/uxui-prompt/` (không lấy các admin template cũ lỗi thời làm chuẩn thị giác chính).
2. **Tái thiết kế Luồng Thao tác Nghiệp vụ (`Operation-Flow Clarity`)**: Sắp xếp lại điều hướng và bố cục từ gốc (`components/ds/`, `layouts/shell/`) theo mạch `Mục tiêu người dùng → Tìm ở đâu → Cần nhập gì → Thao tác ra sao → Phản hồi tức thì → Bước tiếp theo`; bổ sung bảng tìm kiếm lệnh nhanh `Ctrl+K` xuyên suốt `AppShell` và thanh chuyển ngữ cảnh trực tiếp `Khóa học ↔ Tài liệu ↔ AI Studio ↔ Case Study` để triệt tiêu điều hướng vòng.
3. **Hệ Vi tương tác 60fps Trung thực**: Chuẩn hóa các preset vật lý trong `components/ds/motion.ts` (`SPRING_PILL`, `SPRING_OVERLAY`, `SPRING_TOAST`, `TAP_TACTILE`, `TWEEN_DATA`, `TWEEN_REVEAL`), tích hợp đếm số `tabular-nums`, thanh chỉ báo trượt `layoutId`, điểm ngắm/tooltip biểu đồ mượt mà, tiến trình xử lý AI theo bước thực kèm đồng hồ giây thực tế (cấm thanh `%` giả) và tôn trọng tuyệt đối `prefers-reduced-motion`.
4. **Kỷ luật Typography Tiếng Việt & Footer Hiện đại**: Bảo toàn cặp font `Plus Jakarta Sans` + `Inter` tự lưu trữ cục bộ (SIL OFL 1.1, hỗ trợ 100% dấu Tiếng Việt và `tabular-nums`, vượt qua kiểm định nhị phân WOFF2 so với các font ITF FFL trên Fontshare thiếu ký tự móc `ơ/ư`) cho tới khi PO có quyết định mới; đồng bộ `PublicFooter` dạng thẻ đa cột cân đối theo chuẩn `footer.design` với 100% liên kết điều hướng thật.
