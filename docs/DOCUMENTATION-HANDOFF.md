# TÀI LIỆU BÀN GIAO KỸ THUẬT & NGHIỆP VỤ EDUBRANCH-AI (HẠN NỘP 06/12/2026)

- **Ngày chốt bàn giao**: `06/12/2026`
- **Product Owner phê duyệt**: Nguyễn Hoàng Nam
- **Baseline mã nguồn chính thức đã nghiệm thu (`QG5 + QG6 + QG7 PASS`)**: `origin/develop` tại commit **`fa781014e38e4ce3dcdabaff9a9d66069d7b5068`** (`fa78101` — sau khi hợp nhất `PR #114` `Spec 019: Core Security, V9 Schema Cleanup & Fail-Closed CI Gates`)
- **Bộ hồ sơ bàn giao đầy đủ 14 hạng mục trên ổ `D:` (ĐÃ CHỐT CỐ ĐỊNH `fa78101`)**: `D:/CAPSTONE_2026/DOCUMENTATION-SUBMISSION-2026-12-06/` · Gói nén gửi thành viên: `D:/CAPSTONE_2026/DOCUMENTATION-SUBMISSION-2026-12-06.zip`
- **Tài liệu đề cương gốc chuẩn (`Q5`)**: `docs/C1SE_65-EduBranch-AI-Proposal_V1.2.docx` (`SHA256: a85279c6a227345dee5d29bd7077e751eddfe92d557909e378ce44f309fac917`)
- **Tham chiếu nội bộ**: [Danh mục tài liệu](README.md) · [ADR-001 Công nghệ](architecture/ADR-001-TECHNOLOGY-STACK.md) · [Ranh giới dịch vụ](architecture/SERVICE-BOUNDARIES.md) · [Mô hình dữ liệu](database/DATA-MODEL.md) · [Sổ quyết định PO](mvp-scope/PO-SCOPE-DECISIONS.md)

> [!IMPORTANT]
> **Nguyên tắc bắt buộc khi cập nhật bộ tài liệu nộp ngày `06/12/2026`:**
> 1. Chỉ mô tả là **"Đã triển khai / Đang vận hành"** đối với các chức năng, API và bảng dữ liệu thực sự có trên baseline `fa78101` (chi tiết tại Mục 1–5 dưới đây và trong `D:/CAPSTONE_2026/DOCUMENTATION-SUBMISSION-2026-12-06/`).
> 2. Ngày `06/12/2026`, PO đã phê duyệt **Phương án D — Full Product Completion** (`BLOCK 01` → `BLOCK 06`, trong đó `BLOCK 01 / Spec 019` đã hợp nhất tại `fa78101`). Trong tài liệu nộp hôm nay, các mục thuộc `Spec 020–027` phải được ghi đúng trạng thái **"Đã phê duyệt phạm vi — Đang triển khai ở giai đoạn hoàn thiện sản phẩm (`06/12–15/12`)"**, tuyệt đối không ghi thành đã hoàn thành trên `develop` tại mốc chốt này, và tuyệt đối không ghi `Agent Autonomous Browser QA` thành `Human UAT`.

---

## 1. Tổng quan Sản phẩm, Vai trò & Trạng thái Chức năng Thực tế

### 1.1. Định vị Sản phẩm & Ba Vai trò Hệ thống
**EduBranch-AI** là nền tảng học tập tình huống thực nghiệm và rèn luyện tư duy ra quyết định bậc Đại học có AI hỗ trợ, xoay quanh hai chế độ học:
- **`BRANCHING_STUDY` (Tình huống phân nhánh)**: Sinh viên đi qua cây quyết định nhiều bước dựa trên tài liệu môn học, sau đó xem lại hệ quả từng lựa chọn và viết lập luận/phản tư.
- **`REVIEW_STUDY` (Tình huống phân tích mở)**: Sinh viên đọc bối cảnh và vấn đề mở, độc lập đề xuất giải pháp kèm lập luận, nhận phản hồi định tính từ giảng viên và viết phản tư.
- **Nguyên tắc sư phạm cốt lõi**: AI chỉ đóng vai trò sinh bản nháp tình huống bám nguồn giáo trình cho giảng viên duyệt và đặt câu hỏi phản biện Socratic (tối đa 2 vòng) cho sinh viên; **AI tuyệt đối không chấm điểm, không xếp loại đúng/sai hay đạt/trượt**.

| Vai trò | Mã `role` | Phạm vi quyền hạn đang hoạt động trên baseline cố định `fa78101` |
|---|---|---|
| **Giảng viên** | `LECTURER` | Đăng ký/đăng nhập; tạo/sửa/lưu trữ mềm khóa học mình sở hữu; tạo/bật-tắt/thu hồi mã mời lớp học; tải lên giáo trình PDF/DOCX để băm vector RAG; dùng AI Studio sinh nháp `Branching Study` từ nguồn giáo trình hoặc tạo nháp thủ công `Review Study`; chỉnh sửa cây quyết định và duyệt xuất bản 4 bước (`DRAFT → REVIEWED → APPROVED → PUBLISHED`); xem lượt làm/bài nộp của sinh viên thuộc khóa mình, gửi nhận xét định tính; xem thống kê nhánh/kết cục; chấm phiếu Rubric chất lượng Case và xuất CSV nghiên cứu. |
| **Sinh viên** | `STUDENT` | Đăng ký/đăng nhập; tham gia lớp bằng mã mời; xem Bàn học và danh sách Khóa học của tôi; mở tình huống `PUBLISHED` (qua khóa học đã ghi danh hoặc qua đường dẫn trực tiếp do giảng viên chia sẻ); thực hiện lượt học `Branching Study` (3 pha) và làm lại nhiều lần độc lập; nộp bài phân tích `Review Study`; xem nhận xét giảng viên ở `Review Study`; tham gia phản biện với AI (tối đa 2 vòng); cập nhật hồ sơ và ngôn ngữ ưa thích (VI/EN). |
| **Quản trị viên** | `ADMIN` | Đăng nhập cổng quản trị riêng (`/admin/login`); xem tổng quan toàn hệ thống; tra cứu và khóa/mở khóa hoặc đổi vai trò tài khoản người dùng; giám sát danh sách khóa học, danh sách Case Study, trạng thái dịch vụ AI và tiến trình index tài liệu; tra cứu nhật ký kiểm toán (`audit_events`); cấu hình cài đặt hệ thống; xem toàn bộ phiếu Rubric và xuất dữ liệu nghiên cứu ẩn danh. |

### 1.2. Phân biệt Rõ: Đã Chạy tại `fa78101` (`06/12`) vs Hoàn thiện ở Phương án D (Sau `06/12`)

| Nhóm nghiệp vụ | Đã triển khai & Chạy thực tế trên `fa78101` (`06/12/2026`) | Thuộc Phương án D — Triển khai sau mốc `06/12` (`Spec 020–027`) |
|---|---|---|
| **Tài khoản & Xác thực** | Đăng ký (`STUDENT`/`LECTURER`), đăng nhập Email + mật khẩu (BCrypt + JWT Bearer `8h`), khóa tài khoản bị vô hiệu hóa (`is_active = false`), đổi tên hiển thị & ngôn ngữ VI/EN. | **(1)** Google Login; **(2)** Microsoft Login; **(3)** Quên & đặt lại mật khẩu qua email link có hạn (hiện mới có giao diện thông báo); **(4)** `Remember Me` theo thời hạn phiên; **(5)** Admin xác minh tài khoản `LECTURER` mới trước khi cấp quyền; **(6)** Lưu thật Mã SV & Khoa trên DB. |
| **Khóa học & Tài liệu RAG** | CRUD khóa học, lưu trữ mềm (`archive`), mã mời ghi danh lớp, tải PDF/DOCX lên MinIO, tự động trích xuất văn bản, chia đoạn và nhúng vector `768` chiều vào `pgvector`. | **(7)** API `GET /materials/:id/chunks` và giao diện xem trực tiếp danh sách đoạn trích trên màn `02.7` (hiện màn `02.7` mới hiển thị metadata tệp); bắt buộc Mã môn học; quyền lưu trữ cho Admin & khôi phục khóa học đã lưu trữ; chuẩn hóa chunking theo token (`tiktoken`). |
| **Khởi tạo & Duyệt Case Study** | AI Studio 3 bước sinh `Branching Study` bắt buộc có nguồn tài liệu `COMPLETED` (`DEC-01 → A`); tạo thủ công `Review Study`; trình sửa cây ReactFlow chuẩn `Terminal A` (không chu trình, `2–4` lựa chọn/nút quyết định, nút kết thúc tường minh `0` lựa chọn); cổng duyệt 4 bước; khóa rút xuất bản khi đã có bài làm (`D5`). | **(8)** AI tự động sinh `Review Study` bám nguồn tài liệu; **(9)** **Case Versioning** (chỉnh sửa Case đã có sinh viên học sẽ tạo phiên bản mới `v2, v3...` đi qua quy trình duyệt riêng, giữ nguyên phiên bản cũ cho sinh viên đang học và lưu lịch sử phiên bản); chống tạo trùng Case bằng bảng idempotency trong PostgreSQL. |
| **Học tập, Nhận xét & Phản biện AI** | Đầy đủ 3 pha `Branching Study` (Experience → Journey Review → Reflection & Retry); đầy đủ luồng `Review Study` (Submit → Lecturer Feedback → Student View & Reflection); trang riêng `AI Challenge Support` trần 2 vòng cho cả 2 chế độ học. | **(10)** **AI gợi ý nháp nhận xét định tính cho giảng viên** (giảng viên sửa và xác nhận trước khi gửi); hiển thị nhận xét của giảng viên cho sinh viên ngay trên màn Journey Review / Lịch sử của `Branching Study`; gắn cờ điểm quyết định then chốt bắt buộc lập luận (`is_pivotal`) và cấu hình giới hạn số lượt làm lại (`max_attempts`). |
| **Quản trị, Thống kê & Thông báo** | Thống kê luồng học tập cho giảng viên; phiếu Rubric chất lượng Case & xuất CSV ẩn danh; cổng Admin 8 phân khu; nhật ký hệ thống; chuyển đổi song ngữ VI/EN toàn ứng dụng (`2.116` khóa EN được duyệt / `2.146` đã đăng ký). | **(11)** **Biểu đồ hoạt động Admin 7 ngày & 30 ngày** bằng dữ liệu chuỗi thời gian thật; **(12)** **Thiết lập hạn nộp, chính sách nộp muộn & Thông báo nhắc hạn** (trong ứng dụng và qua Email). |

---

## 2. Kiến trúc Hệ thống & Công nghệ Thực tế (System Architecture)

```mermaid
flowchart LR
    Browser["Trình duyệt Người dùng (VI / EN)"] --> Web["Frontend SPA (React 19 + Vite / Nginx :5173->80)"]
    Web -->|"/api/v1/* (HTTP trên Docker local · HTTPS ở triển khai mục tiêu + JWT)"| API["Backend API Gateway (NestJS 10 + Node 20 :8080)"]
    API -->|"SQL & Transactions"| PG["PostgreSQL 16 + pgvector (:5432)"]
    API -->|"S3 Object API"| S3["MinIO Object Storage (:9000)"]
    API -.->|"Health Check TCP"| Redis["Redis 7 (:6379)"]
    API -->|"/internal/v1/* (X-Internal-API-Key nội mạng)"| AI["Internal AI Service (Python 3.12 + FastAPI :8000)"]
    AI -->|"Đọc tệp PDF/DOCX"| S3
    AI -->|"Ghi/Truy xuất Vector HNSW"| PG
    AI -->|"HTTPS SDK"| LLM["Google Gemini 3.5 Flash & gemini-embedding-001"]
```

> **Lưu ý phân biệt giao thức môi trường**: Trên Docker Compose phát triển cục bộ (`local`), trình duyệt và Gateway giao tiếp qua **HTTP thuần** (`http://localhost:5173` / `http://localhost:8080/api/v1/*`); **HTTPS / TLS 1.2+** là kiến trúc triển khai mục tiêu trên máy chủ Production (`QA-019`, đặt phía sau Reverse Proxy có chứng chỉ số).

| Tầng hệ thống | Công nghệ & Phiên bản tại `fa78101` | Trách nhiệm chính & Quy tắc cô lập |
|---|---|---|
| **Frontend Web (`frontend/`)** | React 19, TypeScript, Vite 8, TailwindCSS v4, React Router, Zustand (`authStore`), Axios (`apiClient.ts`), i18next (`vi.json`/`en.json`), ReactFlow, Lucide Icons; đóng gói Docker bằng Nginx 1.27 (`client_max_body_size 52m`). | Hiển thị giao diện 3 vai trò theo chủ đề sáng (Light Navy `#2A4E7F` / Sky `#00A5F5`), đồ thị cây quyết định và chuyển ngữ tức thời. **Chỉ gọi duy nhất tới Backend Gateway (`/api/v1/*`)**, tuyệt đối không gọi trực tiếp AI Service. |
| **Backend Gateway (`backend/`)** | Node.js 20 LTS, NestJS 10, TypeScript, truy vấn SQL tham số hóa trực tiếp qua `pg` Pool (không dùng ORM), `class-validator`, `passport-jwt`, `bcrypt` (`12` rounds), `minio` SDK. | Đầu mối bảo mật và nghiệp vụ duy nhất (`16` Controllers, **`66` REST endpoints `/api/v1/*`**): xác thực JWT (`>= 128-bit` + tái kiểm tra `users.is_active` trong DB), `TrustedProxyResolver` chống giả mạo IP, phân quyền `@Roles()`, kiểm tra chữ ký tệp `%PDF-`/`PK\x03\x04` & trần `50 MB`, cổng `INV-01` (`WHERE status = 'PUBLISHED'`), và tự động chạy migrations **`V1..V9`** khi khởi động (`MigrationRunner` có khóa `pg_advisory_lock`). |
| **Internal AI Service (`ai-service/`)** | Python 3.12, FastAPI, Pydantic v2, `pypdf`, `python-docx`, `langchain-text-splitters`, `asyncpg`, `pgvector`, `google-genai` / `openai` SDK qua `providers/factory.py`. | Dịch vụ nội bộ cô lập mạng Docker (`expose: 8000` — `Q19-3 → A`), bảo vệ bằng `X-Internal-API-Key` (`hmac.compare_digest`, **`5` endpoints** gồm `/health` và `4` `/internal/v1/*`): đọc tệp từ MinIO, làm sạch và chia đoạn văn bản (`512/64` ký tự trong Compose tại `fa78101`; nâng cấp `600/100` tokens ở `Spec 020`), sinh vector `768` chiều, truy xuất tương đồng cosine bọc trong thẻ `<sources>...</sources>`, sinh JSON cây tình huống kèm kiểm tra đồ thị DFS 3 màu và sinh câu hỏi phản biện Socratic 2 vòng. |
| **Dữ liệu & Lưu trữ** | **PostgreSQL 16 + `pgvector`** (dữ liệu quan hệ + chỉ mục HNSW cosine `vector(768)`, volume Docker mặc định `casetree-ai_postgres_data`), **MinIO** (lưu tệp nhị phân PDF/DOCX gốc trong bucket `edubranch-materials`), **Redis 7** (hiện kiểm tra kết nối tại `/api/v1/health`). | Hợp nhất dữ liệu nghiệp vụ ACID và vector tìm kiếm ngữ nghĩa trong cùng một hệ quản trị PostgreSQL 16. |
| **Mô hình AI đang ghim chuẩn** | LLM: **`gemini-3.5-flash`** · Embedding: **`gemini-embedding-001` (`768` chiều)**. | Đã xác minh chạy thực tế đầu-cuối (nạp PDF/DOCX, sinh tình huống phân nhánh có nguồn và hội thoại phản biện 2 vòng). |

---

## 3. Danh mục API Thực tế tại `fa78101` (`66` REST Gateway `/api/v1/*` + `5` Internal AI Service)

> **Lưu ý số lượng chính xác từ mã nguồn `fa78101`:** Khi tách riêng từng cặp `(HTTP Method, Route)` trên `16` NestJS Controllers đang gắn trong `AppModule`, Backend Gateway có chính xác **`66` endpoints dưới `/api/v1/*`** (cộng **`5` endpoints** trên FastAPI `ai-service` gồm `/health` và `4` `/internal/v1/*`, tổng cộng **`71` endpoints** — bảng kê chi tiết từng dòng từ `#1` đến `#66` nằm tại `D:/CAPSTONE_2026/DOCUMENTATION-SUBMISSION-2026-12-06/05-API-CATALOG-FA78101.md`). Không sử dụng các đường dẫn cũ trong tài liệu nháp trước đây (như `DELETE /courses/:id` hay `/internal/v1/challenge-support/question`).

### 3.1. Public & REST APIs tại Backend Gateway (`/api/v1/*`)

| Phân hệ | Phương thức & Đường dẫn chính xác trên Code | Quyền truy cập | Mô tả chức năng thực tế |
|---|---|---|---|
| **Sức khỏe hệ thống** | `GET /api/v1/health` | Public | Kiểm tra trạng thái sống của Gateway, PostgreSQL và Redis. |
| **Xác thực & Hồ sơ** | `POST /api/v1/auth/register`<br>`POST /api/v1/auth/login`<br>`GET /api/v1/auth/me`<br>`GET /api/v1/users/me`<br>`PATCH /api/v1/users/me` | Public (có Rate Limit)<br>Public (có Rate Limit)<br>JWT (mọi vai trò)<br>JWT (mọi vai trò)<br>JWT (mọi vai trò) | Đăng ký tài khoản (`email, password, fullName, role`); đăng nhập lấy `accessToken`; lấy thông tin phiên hiện tại; xem và cập nhật `fullName`, `preferredLanguage` (`vi`/`en`). |
| **Khóa học, Mã mời & Bàn học** | `POST /api/v1/courses`<br>`GET /api/v1/courses`<br>`GET /api/v1/courses/:courseId`<br>`PUT /api/v1/courses/:courseId`<br>`PATCH /api/v1/courses/:courseId/archive`<br>`GET / POST / DELETE /api/v1/courses/:courseId/invite-code`<br>`POST /api/v1/courses/enroll`<br>`GET /api/v1/student/courses`<br>`GET /api/v1/student/dashboard`<br>`GET /api/v1/lecturer/dashboard` | `LECTURER`<br>JWT (theo vai trò)<br>`LECTURER` sở hữu / `STUDENT` đã ghi danh / `ADMIN`<br>`LECTURER` sở hữu<br>`LECTURER` sở hữu<br>`LECTURER` sở hữu<br>`STUDENT`<br>`STUDENT`<br>`STUDENT`<br>`LECTURER` | Tạo, liệt kê, xem chi tiết, cập nhật và **lưu trữ mềm** khóa học (`is_active = false`); xem/tạo mới/vô hiệu hóa mã mời lớp; sinh viên nhập mã mời để ghi danh; dữ liệu tổng hợp Bàn học Sinh viên và Bảng điều khiển Giảng viên. |
| **Tài liệu giảng dạy (RAG)** | `POST /api/v1/courses/:courseId/materials`<br>`GET /api/v1/courses/:courseId/materials`<br>`GET /api/v1/materials/:id`<br>`PATCH /api/v1/materials/:id`<br>`DELETE /api/v1/materials/:id` | `LECTURER` sở hữu | Tải lên tệp `multipart/form-data` (`file`: PDF/DOCX ≤ 50MB) lên MinIO và gọi đồng bộ sang AI Service để băm vector; liệt kê danh sách tài liệu kèm `processing_status` & `chunk_count`; xem chi tiết, cập nhật trạng thái và xóa tài liệu. |
| **Quản lý & Sinh Case Study** | `POST /api/v1/cases/generate`<br>`POST /api/v1/cases`<br>`GET /api/v1/courses/:courseId/cases`<br>`GET /api/v1/cases/:id`<br>`PUT /api/v1/cases/:id`<br>`PUT /api/v1/cases/:id/nodes/:nodeId`<br>`PATCH /api/v1/cases/:id/status` | `LECTURER` sở hữu<br>`LECTURER` sở hữu<br>`LECTURER` sở hữu / `STUDENT` đã ghi danh / `ADMIN`<br>JWT (`STUDENT` chỉ đọc được `PUBLISHED`, hỗ trợ cả link trực tiếp)<br>`LECTURER` sở hữu<br>`LECTURER` sở hữu<br>`LECTURER` sở hữu | Gọi AI sinh nháp `BRANCHING_STUDY` từ danh sách `materialIds[]` hợp lệ; tạo nháp thủ công `REVIEW_STUDY`; xem danh sách/chi tiết tình huống (ẩn `consequence` với sinh viên); cập nhật nội dung Case và nút/phương án cây quyết định (kiểm tra đồ thị `Terminal A`); chuyển trạng thái `DRAFT → REVIEWED → APPROVED → PUBLISHED`. |
| **Học tập `Branching Study` & Lập luận** | `POST /api/v1/cases/:caseId/branching-attempts`<br>`GET /api/v1/cases/:caseId/attempts`<br>`GET /api/v1/branching-attempts/:id`<br>`POST /api/v1/branching-attempts/:id/step`<br>`PUT /api/v1/branching-attempts/:id/reasoning`<br>`POST /api/v1/branching-attempts/:id/reflection`<br>`GET /api/v1/branching-attempts/:attemptId/reasonings`<br>`GET /api/v1/reasoning/:id` | `STUDENT` (chính chủ) | Bắt đầu lượt làm mới (hoặc Retry tăng `attempt_number`); xem lịch sử lượt làm; đọc trạng thái lượt làm (chỉ mở khóa `consequence` và đường đi khi `is_completed = true`); ghi bước chọn phương án trong pha Experience; lưu lập luận hồi cố qua `PUT /branching-attempts/:id/reasoning` trong pha Journey Review; nộp bài phản tư tổng kết (`reflection`); đọc danh sách/chi tiết bản ghi lập luận. |
| **Học tập `Review Study`** | `POST /api/v1/cases/:caseId/review-study/submit`<br>`GET /api/v1/cases/:caseId/review-study/submissions/me`<br>`GET /api/v1/review-study/submissions/:submissionId`<br>`GET /api/v1/review-study/submissions/:submissionId/feedback`<br>`POST /api/v1/review-study/submissions/:submissionId/reflection` | `STUDENT` (chính chủ; xem chi tiết cho phép `LECTURER` sở hữu) | Nộp phân tích mở (`proposedSolution`, `reasoningText` bắt buộc; `studentAnalysis` tùy chọn — tối đa 1 bài/SV/Case); đọc bài nộp của mình; xem nhận xét định tính của giảng viên; nộp phản tư sau khi có nhận xét (`SUBMITTED → REVIEWED → REFLECTED`). |
| **Phản biện AI (`Challenge Support`)** | `POST /api/v1/challenge-support/sessions`<br>`GET /api/v1/challenge-support/sessions/:id`<br>`POST /api/v1/challenge-support/sessions/:id/replies`<br>`POST /api/v1/challenge-support/sessions/:id/complete` | `STUDENT` (chính chủ) | Khởi tạo phiên phản biện gắn với `reasoningId` (Branching) hoặc `reviewSubmissionId` (Review Study) và nhận câu hỏi vòng 1; gửi phản hồi nhận câu hỏi vòng 2 (chặn cứng `409 Conflict` nếu vượt quá 2 vòng); chủ động kết thúc phiên. |
| **Nhận xét GV & Thống kê** | `POST /api/v1/lecturer-feedback`<br>`GET /api/v1/lecturer-feedback/submissions`<br>`GET /api/v1/cases/:caseId/statistics` | `LECTURER` sở hữu | Ghi nhận xét định tính cho lượt làm Branching hoặc bài nộp Review Study; xem hàng đợi bài cần nhận xét (màn chi tiết chấm `04.2b` kết hợp dữ liệu hàng đợi này và `GET /review-study/submissions/:submissionId`); truy vấn thống kê tỷ lệ hoàn thành, phân bố lựa chọn theo nhánh và kết cục. |
| **Rubric Nghiên cứu & Quản trị Admin** | `GET / POST /api/v1/evaluation/rubrics`<br>`GET / PUT / DELETE /api/v1/evaluation/rubrics/:id`<br>`GET /api/v1/evaluation/export`<br>`GET /api/v1/admin/{overview,users,courses,cases,ai-service,logs,settings}`<br>`PATCH /api/v1/admin/users/:id/{status,role}`<br>`PUT /api/v1/admin/settings` | `LECTURER` / `ADMIN`<br><br><br>`ADMIN` | Tạo/sửa/xóa phiếu chấm Rubric đánh giá chất lượng tình huống và xuất CSV ẩn danh mã hóa định danh sinh viên bằng HMAC-SHA256; toàn bộ các API quản trị người dùng, khóa học, tình huống, nhật ký kiểm toán và cài đặt hệ thống. |

### 3.2. Internal Endpoints giữa Gateway và FastAPI AI Service (`/internal/v1/*`)
*(Chỉ gọi nội bộ từ `AiClientService` của NestJS kèm header `X-Internal-API-Key`, không mở cho trình duyệt)*:
1. `POST /internal/v1/ingestion/process` — Đọc tệp từ MinIO, trích xuất chữ, chia đoạn, sinh embedding `768` chiều và lưu vào `document_chunks`.
2. `POST /internal/v1/retrieval/query` — Truy xuất top-K đoạn trích tương đồng cosine theo `course_id` và bọc `<sources>...</sources>`.
3. `POST /internal/v1/generation/generate-case` — Truy xuất nguồn tài liệu được chọn, gọi LLM sinh cây tình huống `BRANCHING_STUDY` và kiểm tra đồ thị DAG / `Terminal A`.
4. `POST /internal/v1/challenge-support/generate` — Sinh câu hỏi phản biện Socratic không chấm điểm cho vòng `1..2`.

---

## 4. Thiết kế Cơ sở Dữ liệu & ERD Thực tế (`backend/migrations/V1..V9` @ `fa78101`)

Nguồn schema duy nhất đang thực thi là **9 tệp SQL tuần tự** trong `backend/migrations/V1__init_schema.sql` đến `V9__legacy_cleanup_and_constraints.sql` (thư mục trùng lặp cũ `infrastructure/postgres/migrations/` và 4 bảng khung V1 rỗng đã được gỡ bỏ hoàn toàn trong `V9` / `PR #114`).

```mermaid
erDiagram
    USERS ||--o{ COURSES : "lecturer_id"
    USERS ||--o{ COURSE_ENROLLMENTS : "student_id"
    COURSES ||--o{ COURSE_ENROLLMENTS : "course_id"
    COURSES ||--o{ TEACHING_MATERIALS : "course_id"
    USERS ||--o{ TEACHING_MATERIALS : "uploaded_by"
    TEACHING_MATERIALS ||--o{ DOCUMENT_CHUNKS : "material_id"
    COURSES ||--o{ DOCUMENT_CHUNKS : "course_id"
    COURSES ||--o{ CASES : "course_id"
    USERS ||--o{ CASES : "created_by"
    CASES ||--o{ CASE_NODES : "case_id"
    CASE_NODES ||--o{ CASE_OPTIONS : "node_id"
    CASE_NODES o|--o{ CASE_OPTIONS : "next_node_id"
    USERS ||--o{ BRANCHING_ATTEMPTS : "student_id"
    CASES ||--o{ BRANCHING_ATTEMPTS : "case_id"
    BRANCHING_ATTEMPTS ||--o{ STUDENT_REASONING : "attempt_id"
    CASE_NODES ||--o{ STUDENT_REASONING : "node_id"
    CASE_OPTIONS ||--o{ STUDENT_REASONING : "selected_option_id"
    USERS ||--o{ REVIEW_STUDY_SUBMISSIONS : "student_id"
    CASES ||--o{ REVIEW_STUDY_SUBMISSIONS : "case_id"
    STUDENT_REASONING o|--o| CHALLENGE_SUPPORT_SESSIONS : "reasoning_id"
    REVIEW_STUDY_SUBMISSIONS o|--o| CHALLENGE_SUPPORT_SESSIONS : "review_submission_id"
    CHALLENGE_SUPPORT_SESSIONS ||--o{ CHALLENGE_MESSAGES : "session_id"
    BRANCHING_ATTEMPTS o|--o{ LECTURER_FEEDBACK : "branching_attempt_id"
    REVIEW_STUDY_SUBMISSIONS o|--o{ LECTURER_FEEDBACK : "review_submission_id"
    USERS ||--o{ LECTURER_FEEDBACK : "lecturer_id"
    CASES ||--o{ CASE_RUBRIC_EVALUATIONS : "case_id"
    USERS ||--o{ CASE_RUBRIC_EVALUATIONS : "evaluator_id"
    USERS o|--o{ AUDIT_EVENTS : "actor_id"
    USERS o|--o{ SYSTEM_SETTINGS : "updated_by"
```

### Bảng Tóm tắt 17 Bảng Nghiệp vụ Đang Hoạt động (`V1`–`V9`)

*(Trên PostgreSQL 16 thực tế sau `V1..V9` tại `fa78101` có tổng cộng đúng **`18` bảng vật lý**: **17 bảng nghiệp vụ đang hoạt động** dưới đây + `1` bảng quản trị phiên bản `schema_migrations`, **`0` bảng di sản rỗng**).*

| STT | Tên bảng | Migration | Khóa chính & Ràng buộc quan trọng | Vai trò dữ liệu |
|---|---|---|---|---|
| 1 | `users` | `V1, V3, V6` | `email UNIQUE`, `role IN ('LECTURER','STUDENT','ADMIN')`, `is_active`, `preferred_language IN ('vi','en')` | Tài khoản người dùng toàn hệ thống. |
| 2 | `courses` | `V1, V5` | `lecturer_id FK`, `invite_code UNIQUE`, `invite_code_active`, `is_active` | Khóa học, mã mời tham gia lớp và cờ lưu trữ mềm. |
| 3 | `course_enrollments` | `V5` | `UNIQUE (course_id, student_id)` | Ghi danh sinh viên vào khóa học. |
| 4 | `teaching_materials` | `V1` | `processing_status IN ('PENDING','PROCESSING','COMPLETED','FAILED')`, `chunk_count` | Siêu dữ liệu tệp PDF/DOCX lưu trên MinIO (`chunk_count = 0` khi `FAILED`). |
| 5 | `document_chunks` | `V4` | `embedding vector(768)` + chỉ mục `HNSW (vector_cosine_ops)`, `UNIQUE (material_id, chunk_index)` | Các đoạn văn bản và vector ngữ nghĩa phục vụ truy xuất RAG theo `course_id`. |
| 6 | `cases` | `V1, V2` | `learning_mode IN ('BRANCHING_STUDY','REVIEW_STUDY')`, `status IN ('DRAFT','REVIEWED','APPROVED','PUBLISHED')`, `root_node_id` (Branching), `context_text` & `problem_text` (Review Study) | Tình huống học tập của cả hai chế độ. |
| 7 | `case_nodes` | `V1` | `case_id FK ON DELETE CASCADE`, `is_terminal BOOLEAN`, `node_index` | Các điểm tình huống và điểm kết cục (`is_terminal = true`) của cây quyết định. |
| 8 | `case_options` | `V1` | `node_id FK ON DELETE CASCADE`, `next_node_id FK`, `option_text`, `consequence` | Các phương án lựa chọn và hệ quả tương ứng tại mỗi nút quyết định. |
| 9 | `branching_attempts` | `V2` | `UNIQUE (student_id, case_id, attempt_number)`, `current_node_id`, `outcome_node_id`, `is_completed`, `reflection_status` | Mỗi lượt đi cây độc lập của sinh viên (làm lại tạo dòng mới tăng `attempt_number`). |
| 10 | `student_reasoning` | `V2` | `UNIQUE (attempt_id, node_id)`, `selected_option_id NOT NULL`, `reasoning_text NULL` | Ghi lựa chọn tức thời ở pha Experience và cập nhật lập luận hồi cố ở pha Journey Review. |
| 11 | `review_study_submissions` | `V2` | `UNIQUE (student_id, case_id)`, `submission_status IN ('SUBMITTED','REVIEWED','REFLECTED')` | Bài phân tích, đề xuất giải pháp, lập luận và phản tư ở chế độ `Review Study`. |
| 12 | `challenge_support_sessions` | `V2` | `CHECK (reasoning_id XOR review_submission_id)`, `CHECK (current_round BETWEEN 0 AND 2)` | Phiên hỗ trợ phản biện Socratic với AI (tối đa 2 vòng). |
| 13 | `challenge_messages` | `V2` | `CHECK (round_number BETWEEN 1 AND 2)`, `role IN ('CHALLENGE_SUPPORT','STUDENT')` | Lịch sử tin nhắn hỏi–đáp trong phiên phản biện AI. |
| 14 | `lecturer_feedback` | `V2, V9` | `CHECK (branching_attempt_id XOR review_submission_id)`, `uq_feedback_branching_attempt`, `uq_feedback_review_submission`, `feedback_text NOT NULL` | Nhận xét chuyên môn định tính của giảng viên (không có cột điểm số). |
| 15 | `audit_events` | `V7` | `actor_id FK NULL`, `event_type VARCHAR`, `meta JSONB`, `created_at` | Nhật ký sự kiện bảo mật và vận hành phục vụ màn Admin `10.9`. |
| 16 | `system_settings` | `V7` | `key VARCHAR PK`, `value TEXT NOT NULL`, `updated_by FK NULL` | Lưu trữ cấu hình vận hành cấp hệ thống của cổng Admin (`10.10`). |
| 17 | `case_rubric_evaluations` | `V8` | `UNIQUE (case_id, evaluator_id)`, điểm tiêu chí `1..5` cho đánh giá chất lượng tình huống | Phiếu chấm Rubric nghiên cứu chất lượng Case Study (`07.8`, `10.8`) và xuất CSV ẩn danh. |

---

## 5. Kết quả Kiểm chứng Thực tế tại `fa78101` (Dùng cho Báo cáo Kiểm thử & Traceability)

- **Kiểm thử chạy mới 100% trực tiếp trên baseline chính thức `origin/develop` @ `fa78101` (`PR #114`, `06/12/2026`)**:
  - **GitHub Actions CI (`QG5` trên Ubuntu 24.04)**: **`4 / 4` workflows `SUCCESS`** (`Backend CI`, `AI Service CI`, `Frontend CI`) chạy thật với `pgvector:pg16` và `cgr.dev/chainguard/minio` fail-closed.
  - **Backend Gateway (`QG7` @ `fa78101`)**: `lint` & `build` (`dist/main.js`) sạch (`exit 0`); **`42/42` suites (`501/501` unit tests) PASS**; **`17/22` suites (`430` HTTP/DB E2E tests trên PG16 `V1..V9`) PASS**, giữ nguyên **`5` suites (`43` tests) `QA_LIVE=1` opt-in** ở trạng thái `OPEN` cho `BLOCK 05–06`.
  - **Internal AI Service (`QG7` @ `fa78101`)**: **`794 passed, 3 skipped`** trên `pgvector:pg16` + MinIO (`0` skip hạ tầng DB/MinIO; chỉ `3` bài `QA_LIVE` LLM opt-in giữ `OPEN`); cộng kiểm chứng trực tiếp với `gemini-3.5-flash` & `gemini-embedding-001` (`768d`).
  - **Frontend & Song ngữ `VI/EN` (`QG7` @ `fa78101`)**: `oxlint` `0` errors; **`373/373` unit tests PASS** (`99` suites); `vite build` sạch (`exit 0`); cổng `l10n-approval-check.mjs --release` **`exit 0` (`2.116/2.116` khóa EN active `APPROVED`, `30` khóa `STALE`)**; **`Agent Autonomous Browser QA`** trên Chrome thật qua cả 3 vai trò (`390/1024/1280/1440/1920px` `VI/EN`, tải PDF+DOCX `50 MB`, Bàn học Sinh viên `Q19-1 → B` `Bài làm đang dở = 2`, Admin `10.9` tìm kiếm nhãn `VI/EN` & `10.10` `50 MB`; `0` lỗi JS, `0` lỗi `5xx` — **không ghi thành `Human UAT`**).
  - **Live Jira `EBA` (`105` Canonical Issues tại `fa78101`)**: **`68` `Done` · `21` `review` · `15` `In Progress` · `1` `To Do`**.
- **Các giới hạn & hạng mục chưa xác minh cần ghi trung thực trong báo cáo `06/12`**:
  1. Thử nghiệm chấp nhận người dùng thật (`UAT` — `QA-017`/`EBA-82`), kiểm toán trợ năng toàn diện WCAG 2.1 AA (`QA-018`/`EBA-83`), chiến dịch đo tải kết hợp gọi LLM thật (`QA-016`/`EBA-81`) và triển khai máy chủ Production có TLS/diễn tập khôi phục sao lưu (`QA-019`/`EBA-84`) giữ trạng thái **`NOT VERIFIED / Đang thực hiện ở chặng cuối`**.
  2. Một số lỗi giao thoa và điều kiện nghiệm thu ghi nhận tại baseline `06/12` (như lặp dòng lượt làm trên Bàn học khi lớp có nhiều sinh viên `BE-A01`, hiển thị nhận xét Branching cho sinh viên `BE-A02`, giới hạn kích thước tệp ở tầng Multer `BE-A03`, nhánh dự phòng OpenAI `AI-A01`, đồng bộ thang timeout `F-RCV01-M1`, đồng bộ KPI trang Admin Users `R16`, chuyển tiêu điểm bàn phím màn `04.2b` `R05-FA-M01`, tràn ngang trang chủ ở màn hình điện thoại `390px` `RUN-01`) đã được đưa vào **`SLICE-01`..`08`** của kế hoạch hoàn thiện Phương án D ngay sau mốc nộp tài liệu này.

---

## 6. Bảng Chỉ dẫn Nhanh Cho Từng Thành viên Khi Cập nhật Hồ sơ Nộp `06/12`

| Tài liệu nhóm cần nộp | Mục tham chiếu trực tiếp trong file này | Lưu ý quan trọng để đồng nhất 100% giữa các thành viên |
|---|---|---|
| **1. SRS (Đặc tả Yêu cầu Phần mềm)** | **Mục 1.1, 1.2 & Mục 3.1** | Giữ nguyên 3 tác nhân (`Lecturer`, `Student`, `Admin`) và 2 chế độ học; đánh dấu rõ 10 chức năng mở rộng của Phương án D (OAuth, Quên mật khẩu, Chunks Inspector, AI sinh Review Study, AI gợi ý nhận xét, Nhắc hạn, Versioning...) thuộc lộ trình hoàn thiện sản phẩm sau baseline `06/12`. |
| **2. System Architecture & Detailed Design** | **Mục 2 & Mục 3.1–3.2** | Vẽ đúng kiến trúc `Browser → NestJS Gateway (/api/v1) → Internal FastAPI (/internal/v1) + PG16/pgvector + MinIO + Redis`; ghim đúng tên model `gemini-3.5-flash` và `gemini-embedding-001` (`768` chiều); dùng đúng đường dẫn API ở Mục 3. |
| **3. Database Design & ERD** | **Mục 4** | Vẽ ERD theo đúng **17 bảng nghiệp vụ đang hoạt động** của `backend/migrations/V1..V8` (tách riêng `audit_events`, `system_settings`, `case_rubric_evaluations`); ghi rõ ràng buộc `XOR` trên `challenge_support_sessions` và `lecturer_feedback`, chỉ mục `HNSW` trên `document_chunks.embedding vector(768)`. |
| **4. Test Cases, Test Report & Traceability (`QA-024`)** | **Mục 5** | Phân biệt rõ số liệu **chạy mới tại `33d9aea`** (`Live Gemini 3.5-flash`, `372 FE unit`, `2.116/2.116 EN approved`, `62 Chrome VI/EN checks`, `16 security probes`) với **bằng chứng tái sử dụng từ `RCV-04` (`ef5ca79` / PR `#112`)** (`485 BE unit`, `427 BE E2E PG16` + `43 QA_LIVE` skip, `778 AI offline PG16`); giữ nhãn `NOT VERIFIED` cho UAT người thật và Production deploy. |
| **5. User Guide Prelim (`QA-024`)** | **Mục 1.1 & Mục 3.1** | Mô tả hướng dẫn thao tác theo đúng giao diện thực tế đang chạy trên `33d9aea` (tạo khóa học → lấy mã mời → tải PDF/DOCX → AI Studio sinh Branching / tạo tay Review Study → duyệt 4 bước → sinh viên vào lớp làm bài → xem Journey Review / phản biện AI 2 vòng → giảng viên nhận xét → sinh viên phản tư). |
