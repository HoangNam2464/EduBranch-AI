# QA-017 — Báo cáo Expert Review Giao diện Thật, Phân loại Lỗi (`Defect Triage`) & Đối chiếu Tiêu chí Capstone 1

> - **Document Class**: `[LIVING ARCHITECTURE / OPS SPEC]` (Hồ sơ Kiểm thử Nghiệp vụ & Phân loại Lỗi `EBA-82` / `EBA-101` / `EBA-105`)
> - **Jira Tasks liên quan**: `EBA-82` (`[QA-017] UAT Execution & Defect Triage`), `EBA-101` (`[BE-034]`), `EBA-105` (`[QA-023]`)
> - **Ngày thực hiện**: `2026-12-07` · **Môi trường**: Docker 7 container tại `http://localhost:5173` · **Trình duyệt**: Google Chrome `158.0.8127.108` (Headed mode, `1440×900` + đối chiếu đa độ phân giải, `VI/EN`)
> - **Thư mục bằng chứng đi kèm**: Các tệp ảnh chụp và báo cáo JSON nêu tên ngắn trong tài liệu này (`oauth-01..04-*.png`, `uat-01..02-*.png`, `persona-uat-and-screenshots-report.json`, `rag-and-branching-supplement-report.json`) nằm tại `D:/CAPSTONE_2026/EduBranch-AI-evidence/final-four-2026-12-07/browser-walkthrough/`.
> - **PHÂN LOẠI TRUNG THỰC BẮT BUỘC (`AGENTS.md Rule 8 & 10`)**:
>   - Toàn bộ kết quả đóng vai người dùng mới trong báo cáo này là **`EXPERT REVIEW / AGENT AUTONOMOUS BROWSER QA`**.
>   - **Tuyệt đối không dùng báo cáo này thay thế `Human UAT` người thật.** `EBA-82` giữ nguyên trạng thái `In Progress` cho đến khi giảng viên/sinh viên thật thực hiện bộ nhiệm vụ theo mục tiêu tại [`HUMAN-UAT-READINESS-PACK.md`](HUMAN-UAT-READINESS-PACK.md) và PO ký nghiệm thu.

---

## 1. Kết quả Thực thi Đóng vai Người dùng Mới Trên Trình duyệt Thật (`http://localhost:5173`)

### 1.1. Luồng Xác thực Google & Microsoft OAuth (`EBA-101` & `EBA-105`)

| Mã kiểm tra | Thao tác thực tế trên nút trình duyệt & luồng giao thức | Ngôn ngữ | Kết quả | Bằng chứng |
|---|---|:---:|---|---|
| `OAUTH-UI-01` | Bấm nút **Google** và **Microsoft** trên `/login` khi chưa cấu hình khóa đám mây | `VI` | **`PASS (Thực thi thật)`** | Hiển thị hộp thông báo thân thiện, không lộ mã `OAUTH_PROVIDER_NOT_CONFIGURED` hay stack trace (`oauth-01-login-vi-unconfigured.png`). |
| `OAUTH-UI-02` | Chuyển `EN` trên `/login`, bấm nút **Google** & **Microsoft** | `EN` | **`PASS (Thực thi thật)`** | Hiển thị thông báo tiếng Anh thuần nhất (`oauth-02-login-en-unconfigured.png`). |
| `OAUTH-UI-03` | Chuyển vai trò trên `/register`, bấm nút **Google** & **Microsoft** | `VI` | **`PASS (Thực thi thật)`** | Thông báo rõ ràng, giữ nguyên lựa chọn vai trò của người dùng. |
| `OAUTH-UI-04` | Người dùng từ chối cấp quyền (`/auth/oauth/callback?error=access_denied`) | `VI/EN` | **`PASS (Thực thi thật)`** | Hiển thị màn thông báo hủy đăng nhập lịch sự kèm nút quay lại `/login` (`oauth-03-callback-cancelled.png`). |
| `OAUTH-UI-05` | Chống Login-CSRF trên trình duyệt (`/auth/oauth/callback?code=...&state=forged` không khớp `sessionStorage.expectedState`) | `VI` | **`PASS (Thực thi thật)`** | Chặn ngay trên trình duyệt (`0` request `POST /exchange` gửi đi — `oauth-04-callback-csrf-blocked.png`). |
| `OAUTH-UI-06` | Mở cổng quản trị `/admin/login`, kiểm tra sự hiện diện của OAuth | `VI/EN` | **`PASS (Thực thi thật)`** | `0` nút Google, `0` nút Microsoft; tách biệt hoàn toàn quyền `ADMIN` (`PSD-09`). |
| `OAUTH-E2E-01..04` | Toàn bộ 14 yêu cầu giao thức trên PostgreSQL 16 + RS256 OIDC + SMTP cục bộ (tài khoản mới `STUDENT`/`LECTURER -> PENDING`, tài khoản đã liên kết, chống chiếm tài khoản trùng email bằng mật khẩu & email link 1 lần, khóa `ADMIN`, khóa tài khoản thu hồi phiên, `Remember Me` `8h`/`30d`, đăng xuất & đăng nhập lại) | `VI/EN` | **`PASS (Mock / Local OIDC)`** | `oauth.service.spec.ts` (`7/7 PASS`), `auth-oauth-recovery.integration.e2e-spec.ts` (`4/4 PASS`), `authPage.spec.ts` (`18/18 PASS`). |
| `OAUTH-CLOUD-01` | Đăng nhập thực tế qua máy chủ Google Cloud & Microsoft Entra ID | `VI/EN` | **`BLOCKED`** | Chờ cấu hình `GOOGLE_CLIENT_ID`/`SECRET` & `MICROSOFT_CLIENT_ID`/`SECRET` vào `.env` local (xem Mục 5). |

### 1.2. Hành trình Đóng vai 3 Vai trò Lần đầu Sử dụng (`EBA-82` Expert Review)

| Vai trò | Chuỗi nghiệp vụ thực hiện từ đầu đến cuối | Kết quả kỹ thuật | Đánh giá tính hợp lý sư phạm & khả năng tự thực hiện |
|---|---|---|---|
| **Giảng viên mới & Giảng viên chính** | Đăng ký tài khoản GV mới (`TS. Phạm Quốc Bảo`) → Bị giữ ở màn *Chờ xác minh* → Được Admin duyệt → Đăng nhập vào thẳng Dashboard (`07.1`) → Mở học phần `BUS302`, kiểm tra mã mời `BUS302VKU`, tải tệp PDF giáo trình thật → Xem tiến trình xử lý `COMPLETED` & mở màn đoạn trích RAG (`02.7`) → Mở AI Studio 3 bước (`07.6`) → Mở Kho tình huống & Không gian biên tập cây quyết định / hạn nộp / nút trọng tâm / phiên bản (`03.4`) → Mở hàng đợi nhận xét định tính (`04.1–04.2`), thống kê nhánh (`04.3`), rubric (`07.8`) & hồ sơ (`09.1`). | **`PASS`** (`0` lỗi console, `0` lỗi `5xx`) | Quy trình kiểm duyệt 4 bước (`DRAFT → REVIEWED → APPROVED → PUBLISHED`) và cổng xác minh giảng viên rất chặt chẽ về mặt quản trị đại học. Tuy nhiên, lối bấm từ thẻ học phần sang trang giáo trình, mật độ chữ ở màn `03.4` và chỉ báo tổng hợp độ phủ nguồn RAG cần tinh gọn hơn ở Giai đoạn 4 (`PX-02, PX-03, PX-05, PX-06, PX-07`). |
| **Sinh viên mới & Sinh viên đang học** | Đăng ký tài khoản SV mới (`Lê Hoàng Minh Khuê`, lưu Mã SV) → Vào Bàn học (`07.2`) → Sang *Khóa học của tôi* / *Tham gia lớp học* mở hộp thoại nhập mã mời `BUS302VKU` (`07.4`) → Quay về Bàn học thấy học phần & bài tập đã xuất bản → Trải nghiệm `Branching Study` Pha 1 (`05.1`, không lộ hệ quả/ô lập luận giữa chừng) → Pha 2 *Journey Review* (`05.4`, mở hệ quả & viết lập luận hồi cứu) → Pha 3 *Phản tư*, *Phản biện Socratic AI* (tối đa 2 vòng, 0 chấm điểm) & đọc *Nhận xét Giảng viên* (`05.8`) → Mở trực tiếp bài `Review Study` (`06.1–06.3`) → Xem lịch sử & hồ sơ (`09.2`). | **`PASS`** (`0` lỗi console, `0` lỗi `5xx`) | Thiết kế 3 pha của `Branching Study` và phản biện Socratic 2 vòng phản ánh rất đúng phương pháp học tình huống bậc đại học. Điểm gây bỡ ngỡ cho sinh viên lần đầu là ngay trong vùng nội dung chính của Bàn học trống chưa có nút *Tham gia lớp* (chỉ có trên thanh bên trái hoặc trang *Khóa học của tôi*) và bấm thẻ môn học đang chuyển vòng qua lại giữa `/student` ↔ `/student/courses` (`PX-01`). |
| **Quản trị viên (`Admin`)** | Đăng nhập `/admin/login` (`admin.qtht@vku.udn.vn`) → Xem Dashboard & biểu đồ hoạt động `7/30 ngày` (`10.2`) → Tìm và phê duyệt giảng viên chờ xác minh trên `/admin/users` (`10.3`) → Duyệt qua quản lý học phần (`10.5`), tình huống (`10.6`), dịch vụ AI (`10.7`), rubric (`10.8`), nhật ký (`10.9`) và cài đặt (`10.10`). | **`PASS`** (`0` lỗi console, `0` lỗi `5xx`) | Khu vực quản trị gọn, phân quyền rõ ràng, bảo vệ đúng quyền riêng tư bài làm của sinh viên và thu hồi phiên tức thì khi khóa tài khoản. |

---

## 2. Phân loại Lỗi & Theo dõi Xử lý (`Defect Triage Matrix`)

### 2.1. Các lỗi ảnh hưởng trực tiếp Acceptance Criteria / Bảo mật — Đã sửa và kiểm thử lại trong Batch này

| Mã lỗi | Mức độ & Ảnh hưởng | Luồng bị ảnh hưởng | Bước tái hiện trước khi sửa | Xử lý trong Batch | Kết quả kiểm thử lại |
|---|---|---|---|---|---|
| **`DEF-OAUTH-01`** | **High** (Bảo mật Login-CSRF — `EBA-101` AC1, `EBA-105` AC2) | `/login`, `/register` → `/auth/oauth/callback` | Mở `/auth/oauth/callback?code=<code_của_kẻ_tấn_công>&state=<state_ký_hợp_lệ_từ_phiên_khác>` hoặc `?idToken=...` trên trình duyệt nạn nhân: trang callback vẫn gửi request lên `/exchange` vì chưa đối chiếu `expectedState` của tab khởi tạo. | Lưu `expectedState` + `provider` vào `sessionStorage` khi gọi `/authorize`; thêm `validateOAuthBrowserCallback()` chặn ngay trên trình duyệt nếu thiếu/lệch `state` hoặc `provider`, đồng thời loại bỏ nhánh nhận `?idToken=` qua URL. | **`PASS`** (`authPage.spec.ts` + Chrome thật `OAUTH-UI-05`: `exchangeRequestsFired = 0`). |
| **`DEF-OAUTH-02`** | **Medium** (Cô lập vai trò `ADMIN` — `EBA-101` AC2, `EBA-105` AC3) | `verify-link-password`, `request-link-email`, `confirm-link-email` | Nếu tài khoản trùng email được nâng quyền lên `ADMIN` trong khoảng 15 phút hiệu lực của `linkTicket`, 3 hàm hoàn tất liên kết chưa kiểm tra lại `role === "ADMIN"` trong transaction `FOR UPDATE`. | Bổ sung chặn `ForbiddenException` khi `role === "ADMIN"` tại cả 3 phương thức trong `oauth.service.ts`. | **`PASS`** (`oauth.service.spec.ts` & `QA-023` E2E). |
| **`DEF-OAUTH-03`** | **High** (Bắt buộc `state` & `nonce` — `EBA-101` AC1, `EBA-105` AC2) | `POST /api/v1/auth/oauth/:provider/exchange` | Gửi payload `{ "idToken": "..." }` không kèm `state` vào `/exchange` vẫn đi qua nhánh kiểm tra `state` (vì điều kiện cũ chỉ bắt buộc `state` khi `!dto.idToken`). | Bắt buộc `dto.state` hợp lệ và có `nonce` trên **mọi** lời gọi `exchange()` trong `oauth.service.ts`. | **`PASS`** (`oauth.service.spec.ts` & `QA-023` E2E trả `400`). |
| **`DEF-OAUTH-04`** | **Medium** (Thông báo lỗi có cấu trúc — `EBA-101` AC4, `EBA-105` AC4) | `GET /authorize` & `POST /exchange` | 1) Thiếu `CLIENT_SECRET` (luồng web không PKCE) chỉ báo lỗi muộn ở bước `/token`.<br>2) Nếu upstream `/token` trả trang HTML lỗi (`200`), `res.json()` ném `SyntaxError` (`500`). | Kiểm tra `clientSecret` ngay tại `getAuthorizationUrl` (`503 OAUTH_PROVIDER_NOT_CONFIGURED`) và bọc `res.json()` trả `502 BadGatewayException` có cấu trúc. | **`PASS`** (`oauth.service.spec.ts` `7/7 PASS`). |

### 2.2. Các phát hiện Trải nghiệm Sản phẩm & Sư phạm diện rộng — Đưa vào Backlog Giai đoạn 4

Toàn bộ `7` phát hiện trải nghiệm quan sát được từ góc nhìn người dùng lần đầu (`PX-01` điều hướng vòng lặp & thiếu nút *Tham gia lớp* trên Bàn học SV; `PX-02` lối mở trang giáo trình 2 bước & chỉ số `"—"` ở ngăn tóm tắt khóa học; `PX-03` mật độ chữ dày `1.937` từ trên màn `03.4`; `PX-04` lệch chiều cao thẻ `77px` ở AI Studio & icon mũi tên lịch; `PX-05` thanh tiến trình AI & phân loại lỗi quota `429`; `PX-06` huy hiệu tổng hợp độ phủ nguồn RAG trên AI Studio/Case Review; `PX-07` cảnh báo thay đổi chưa lưu trước khi chuyển bước vòng đời) đã được đặc tả chi tiết tại [`../master-execution/13-PRODUCT-EXPERIENCE-BACKLOG.md`](../master-execution/13-PRODUCT-EXPERIENCE-BACKLOG.md) để thực hiện tập trung ở **Giai đoạn 4** sau khi hoàn tất dọn dẹp hệ thống.

---

## 3. Đối chiếu với Tiêu chí Nghiệm thu Dự án Capstone 1 (`Proposal V1.2`)

| Trụ cột nghiệm thu Proposal V1.2 | Hiện trạng thực tế trên bản build `http://localhost:5173` | Đánh giá |
|---|---|---|
| 1. Phân quyền 3 vai trò (`Giảng viên`, `Sinh viên`, `Quản trị viên`) + cổng xác minh GV mới | Thực thi đầy đủ JWT + phiên `auth_sessions` + RBAC + cổng `PENDING` cho GV mới; cô lập `100%` endpoint `/api/v1/admin/*`. | **Đáp ứng** *(riêng Cloud Live Google/Microsoft OAuth chờ khóa `.env`)* |
| 2. Quản lý học phần, tải học liệu PDF/DOCX & RAG `pgvector(768)` có ranh giới `<sources>` | Lưu MinIO, tách đoạn theo token, vector `768` chiều, xem trực tiếp đoạn trích trên màn `02.7`, bọc `<sources>...</sources>` chống prompt injection. | **Đáp ứng** |
| 3. AI sinh nháp cả `Branching Study` (kiểm tra DAG không chu trình) và `Review Study` | Hoạt động đầy đủ qua `AI Studio` 3 bước, luôn khởi tạo ở `DRAFT`. | **Đáp ứng** *(lưu ý giới hạn `20 req/ngày` của khóa Gemini Free Tier hiện tại)* |
| 4. Vòng đời kiểm duyệt 4 bước bắt buộc có giảng viên (`DRAFT → REVIEWED → APPROVED → PUBLISHED`) & `Case Versioning` | Sinh viên bị chặn tuyệt đối ở tầng SQL (`WHERE status = 'PUBLISHED'`); hỗ trợ tạo phiên bản `v2` không ảnh hưởng bài làm `v1`. | **Đáp ứng** |
| 5. Luồng học `Branching Study` 3 pha chuẩn sư phạm (không lộ hệ quả ở Pha 1, lập luận hồi cứu ở Pha 2, phản tư & làm lại ở Pha 3) | Đúng 100% quy tắc sư phạm; có cổng bắt buộc lập luận ở nút trọng tâm (`is_pivotal`) và giới hạn số lượt làm (`max_attempts`). | **Đáp ứng** |
| 6. Luồng học `Review Study` phân tích mở + Nhận xét định tính của Giảng viên (có gợi ý nháp AI không chấm điểm) | Đi thẳng từ Bàn học, nộp 3 phần phân tích, giảng viên nhận xét định tính kèm gợi ý nháp AI không tự lưu. | **Đáp ứng** |
| 7. Phản biện Socratic `AI Challenge Support` tối đa 2 vòng & `Zero AI Grading` | Ràng buộc cứng `<= 2` vòng ở cả Backend, AI Service và DB (`CHECK`); `0` điểm số, `0` phán xét đúng/sai hay đạt/trượt trên toàn hệ thống. | **Đáp ứng** |
| 8. Phiên kiểm thử chấp nhận với người dùng thật (`Human UAT`) | Đã hoàn tất bộ kịch bản theo mục tiêu người dùng ([`HUMAN-UAT-READINESS-PACK.md`](HUMAN-UAT-READINESS-PACK.md)) và môi trường mẫu sẵn sàng. | **Đang chờ người dùng thật thực hiện & PO ký duyệt** |

---

## 4. Rủi ro Vận hành & Ngoại lệ Còn Tồn tại (Báo cáo Trung thực)

1. **Chưa cấu hình khóa OAuth đám mây (`EBA-101` & `EBA-105`)**: Các biến `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` hiện để trống trong `.env` nên chưa chạy được bước xác thực trực tiếp với máy chủ Google/Microsoft.
2. **Hạn mức khóa Gemini Free Tier (`20` lượt gọi sinh nội dung/ngày)**: Khi chạy liên tiếp nhiều lượt sinh tình huống hoặc gợi ý nhận xét trong ngày bằng khóa miễn phí, Google AI Studio trả `429 RESOURCE_EXHAUSTED` (giao diện xử lý an toàn không sập trang, nhưng nên gắn khóa Gemini Tier-1 trả phí theo mức dùng hoặc bổ sung `OPENAI_API_KEY` dự phòng trước buổi Human UAT và ngày bảo vệ `15/12/2026`).
3. **Chưa thực hiện Human UAT người thật (`EBA-82`) và chờ PO duyệt tài liệu (`EBA-106`)**: Cả hai task được giữ mở đúng quy trình quản trị, không tự ý đóng `Done`.

---

## 5. Hướng dẫn Cấu hình Google & Microsoft Cloud OAuth Để PO Kiểm chứng Live (`Không Gửi Secrets Qua Chat`)

Để kích hoạt và nghiệm thu đăng nhập Google & Microsoft thật trên `http://localhost:5173`:

1. **Google Cloud Console (`APIs & Services → Credentials`)**:
   - Tạo **OAuth 2.0 Client ID** loại **Web application**.
   - **Authorized JavaScript origins**: `http://localhost:5173`
   - **Authorized redirect URIs** *(chính xác tuyệt đối theo code hiện hành)*:
     `http://localhost:5173/auth/oauth/callback`
   - Trong **OAuth consent screen**: bật scopes `openid`, `email`, `profile` (nếu để chế độ *Testing*, thêm địa chỉ Gmail thử nghiệm vào danh sách *Test users*).
2. **Microsoft Entra Admin Center / Azure Portal (`App registrations → New registration`)**:
   - **Supported account types**: chọn *Accounts in any organizational directory (Any Microsoft Entra ID tenant - Multitenant) and personal Microsoft accounts (e.g. Skype, Xbox)* (tương ứng `MICROSOFT_TENANT_ID=common` theo quyết định `OPT-D A3`).
   - **Redirect URI**: chọn nền tảng **Web** và nhập chính xác:
     `http://localhost:5173/auth/oauth/callback`
   - Tại **Certificates & secrets → New client secret**: tạo secret mới và sao chép cột **Value** (không phải Secret ID).
   - Tại **API permissions**: đảm bảo có quyền ủy quyền Microsoft Graph `openid`, `email`, `profile`.
3. **Cập nhật trực tiếp vào tệp `.env` local tại `D:\CAPSTONE_2026\EduBranch-AI\.env` (tuyệt đối không commit lên Git)**:
   ```dotenv
   FRONTEND_URL=http://localhost:5173
   GOOGLE_CLIENT_ID=<your-google-client-id>
   GOOGLE_CLIENT_SECRET=<your-google-client-secret>
   GOOGLE_REDIRECT_URI=http://localhost:5173/auth/oauth/callback

   MICROSOFT_CLIENT_ID=<your-microsoft-application-client-id>
   MICROSOFT_CLIENT_SECRET=<your-microsoft-client-secret-value>
   MICROSOFT_TENANT_ID=common
   MICROSOFT_REDIRECT_URI=http://localhost:5173/auth/oauth/callback
   ```
4. Khởi động lại container Backend để nhận biến môi trường mới:
   ```powershell
   docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d backend
   ```
