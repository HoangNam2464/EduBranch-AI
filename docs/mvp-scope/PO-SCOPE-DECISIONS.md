# Product Owner — Quyết định phạm vi MVP & Sổ theo dõi quyết định mở

> - **Document Class**: `[PO SCOPE / DECISION]` — Living Decision Ledger (khởi tạo 2026-11-03, cập nhật theo các quyết định PO ngày **2026-11-12**, **2026-11-16**, **2026-11-22**, **2026-11-25**, **2026-11-26**, **2026-11-27**, **2026-12-02**, **2026-12-06**, **2026-12-16**).
> - **Quy tắc**: Mọi mục `OPEN PO DECISION` / `UNRESOLVED` không được tự ý chọn phương án thay mặt PO (`.agents/rules/02-agent-operating-policy.md §5`). Nội dung lịch sử bên dưới mỗi mục (đề xuất ngày 2026-11-03 và các quyết định thu hẹp trung gian trước ngày 2026-12-06) được **bảo toàn nguyên văn** để truy nguyên; khi một quyết định mới ngày `2026-12-06` mở rộng hoặc thay thế quyết định cũ, bản ghi mới nhất ở cuối Mục 0.A có hiệu lực thi hành.

## 0. Bảng tổng hợp trạng thái Quyết định PO (Tra cứu nhanh)

### A. Đã chốt bởi Project Owner (`[DECIDED]`)
| Mã | Quyết định đã duyệt | Ngày chốt | Ghi chú phạm vi còn mở (nếu có) |
|---|---|---|---|
| **OPD-001 → A** | Mã mời, Tham gia lớp, Khóa học của tôi, Bàn học thuộc **MVP** (`07.2–07.4`, `09.2`) | 2026-11-12 | Link trực tiếp tới case `PUBLISHED` vẫn giữ |
| **OPD-006** | Sinh case AI dùng **wizard 3 bước AI Studio** (`07.5–07.7`) trong MVP | 2026-11-12 | Nút "Tạo thủ công từ đầu" chờ `D-07` |
| **OPD-011 → A** | **Rubric đánh giá chất lượng case trong nền tảng** (`07.8`, `10.8`) + CSV ẩn danh thuộc MVP | 2026-11-12 | Survey/thống kê so sánh thực nghiệm theo `EVALUATION-DESIGN.md` |
| **OPD-013** | Màn Admin Dịch vụ AI (`10.7`) chỉ xem (provider cố định qua `.env`) | 2026-11-12 | — |
| **OPD-014** | Khóa học dùng **lưu trữ mềm** (`PATCH /courses/:courseId/archive`), bỏ `DELETE` | 2026-11-16 | Không có luồng khôi phục khóa học; thao tác lưu trữ của Admin (`10.5`/`10.6`) chưa có task |
| **OPD-015 → B** | Cổng **Admin** (đủ 10 màn `10.1–10.10`) thuộc MVP | 2026-11-12 | Xác minh tài khoản giảng viên chờ `OPD-008` |
| **D-05** | **Có Dashboard giảng viên** (`07.1`) thuộc MVP | 2026-11-12 | Màn mặc định sau đăng nhập (`ROLE_HOME.LECTURER`: `/lecturer/dashboard` vs `/lecturer/courses` ở `paths.ts`) giữ ở mục B chờ PO chốt chính thức |
| **PSD-09 (cốt lõi)** | Đăng nhập/đăng ký **Google & Microsoft** (`00.3–00.5`, trừ Admin) thuộc MVP | 2026-11-12 | Chi tiết liên kết email, gán role & domain trường vẫn `OPEN` |
| **UX/UI & UI Auth** | Light theme Navy/Sky (`R01` + Figma làm chuẩn màn hình), font `Plus Jakarta Sans` + `Inter`, cấu trúc SPA module hóa (Target Frontend Architecture), VI mặc định + VI/EN, Quên/Đặt lại mật khẩu (MVP UI) + `rememberMe`; không thiết kế giao diện mới trong khi làm dự án (chỉ cân nhắc update giao diện mở rộng **sau khi hoàn thành dự án, nếu còn thời gian**) | 2026-11-16 / 22 / 25 | BE reset mật khẩu & `rememberMe` TTL chờ triển khai; `ROLE_HOME.LECTURER` & routing Feedback giữ ở mục B |
| **Gỡ `(LATER)` P3/P4** | Xác nhận **Statistics, Lecturer Feedback (`P3`) và Review Study (`P4`) thuộc phạm vi MVP hiện tại**; gỡ nhãn `(LATER)` khỏi `P3`/`P4` | 2026-11-25 | **Phân biệt phạm vi MVP vs triển khai thực tế** (chưa coi là hoàn thành 100%); **`D-04`**, **`OPD-010`**, **`D4-13`** và route Feedback giữ **`OPEN`** ở mục B |
| **D3a–D3d** (Rubric FE-029) | **D3a**: vào Rubric từ sidebar khi chưa chọn case thì hiện danh sách phiếu người dùng được xem (không có form chấm) kèm hướng dẫn chọn case. **D3b**: danh sách gồm mọi phiếu người dùng được xem (giảng viên: khóa của mình; admin: tất cả), mỗi thẻ có tên case. **D3c**: "Xem" ở `10.6` mở rubric của case đó; màn review case của giảng viên có nút "Rubric nghiên cứu" (`/lecturer/cases/:caseId/rubric`). **D3d**: ba tiêu chí ban đầu để trống; nút Lưu khóa đến khi chấm đủ 3 tiêu chí | 2026-11-26 | Triển khai trong `specs/012-case-rubric-ui/` (PR #89) |
| **D6** | Không thêm giới hạn độ dài mới (ví dụ 10–2000 ký tự) khi không có nguồn; dùng ràng buộc đã chốt và giới hạn sẵn có của DB | 2026-11-26 | Áp dụng trong spec 011 (AC-J) |
| **D7** | Không mở lại hay đánh dấu lại BE-016…BE-023; ghi nhận công việc bổ sung bằng task corrective liên kết với task cũ | 2026-11-26 | Khởi tạo EBA-107…EBA-112 (2026-11-27); ngày **2026-11-29** đã gộp comment về QA task gốc (`EBA-30, 49, 90, 104`) & xóa ticket phụ trên Jira |
| **D8** | "PR3 API Integration" không phải deliverable riêng; phần tích hợp nằm trong PR của feature (ví dụ FE-029 tự tích hợp BE-033) | 2026-11-26 | — |
| **Bộ lọc `10.9`** | "Đăng nhập" lọc cả `LOGIN_SUCCEEDED` và `LOGIN_FAILED`; không hiện lựa chọn "Nộp bài" khi backend chưa có sự kiện tương ứng; phân trang và tổng số kết quả phải chính xác; nhãn sự kiện VI/EN | 2026-11-27 | Triển khai trong PR #91 (lịch sử `EBA-110` → đã gộp về `QA-022` `EBA-104`) |
| **Cột "Mã" `10.9`** | Chấp nhận ẩn cột "Mã" dưới 1280px (mã vẫn hiện trong tiêu đề hộp thoại chi tiết) | 2026-11-27 | — |
| **KPI "Lượt đăng nhập" `10.9`** | KPI chỉ đếm `LOGIN_SUCCEEDED`; bộ lọc "Đăng nhập" gồm cả thành công và thất bại | 2026-11-27 | — |
| **N1** | Chấp nhận ô thời gian trên `10.9` xuống 2 dòng ở 1024px; ghi nhận lỗi Low, không chặn MVP | 2026-11-27 | Lịch sử `EBA-114` → đã gộp về `QA-022` `EBA-104` |
| **D5 + OPD-003** | Case đã có ít nhất một attempt không được chuyển `PUBLISHED` → `DRAFT`; case chưa có attempt vẫn chỉnh sửa như hiện tại. Attempt đang làm dở được tiếp tục đến terminal; attempt đã hoàn thành và reflection vẫn xem lại được | 2026-11-27 | Triển khai `specs/013-attempt-publish-lock/` (PR `#95`, lịch sử `EBA-113` → gộp về `QA-011` `EBA-76`); chi tiết PSD-11 |
| **OPD-007** | Chức năng versioning case sau khi xuất bản để **Post-MVP**. Trong MVP, case đã có attempt bị khóa theo D5 (không về `DRAFT`, nên không sửa được) | 2026-11-27 | — |
| **DEC-01 → A** | Sinh Case Study bằng AI **bắt buộc** chọn `>= 1` tài liệu môn học thuộc khóa học ở trạng thái `COMPLETED` và có `document_chunks` có chữ; fail-closed (`400`/`409`/`422`/`502`/`503`/`504`) khi thiếu nguồn, truy xuất rỗng/lỗi hoặc thiếu provider; cấm kiến thức ngoài/Google Search/canned fallback | 2026-11-30 (xác nhận G6/G7 2026-12-01) | Triển khai trong `specs/014-grounded-generation/` (`RCV-01`, `L10N-A` +6 keys `PROPOSED` chờ PO duyệt); **`DEC-02`** và **`DEC-03`** giữ **`OPEN`** ở mục B |
| **D4-13 → A** | `review_study_submissions.student_analysis` **không bắt buộc (optional/nullable)**; `proposed_solution` và `reasoning_text` bắt buộc | 2026-12-02 | Triển khai trong `specs/017-review-study-challenge/` (`RCV-04`) |
| **ReviewStudy D5 → A** | Chặn chuyển `PUBLISHED → DRAFT` với HTTP `409` khi có `>= 1` bài nộp trong `review_study_submissions`; cả `submit` và `updateCaseStatus` khóa hàng `cases` bằng `FOR UPDATE` | 2026-12-02 | Triển khai trong `specs/017-review-study-challenge/` (`RCV-04`) |
| **PO-01, PO-08** | Mở Socratic Challenge trong hộp thoại tại bài học cho cả hai chế độ. | 2026-12-13 | [MVP register](MVP-FIGMA-REGISTER.md) thay thế điều hướng OPD-005, giữ trạng thái hình ảnh 05.5/05.6. |
| **OPD-005 → A (HISTORICAL về điều hướng)** | AI Challenge Support sử dụng **Dedicated Challenge Page** (`/student/cases/:caseId/challenge/:sessionId`) cho cả `BRANCHING_STUDY` và `REVIEW_STUDY`; giữ frame modal `05.5`/`05.6` ở trạng thái **`HOLD`** | 2026-12-02 | Thiết kế mở rộng `R04-DESIGN` đã duyệt dùng DS hiện có; đồng bộ Figma chuyển `RCV-05` |
| **D-07 → A** | **Manual Draft `REVIEW_STUDY`** thuộc MVP (`07.6` OptionCard C); **AI-generated `REVIEW_STUDY`** chuyển sang **Post-MVP (`DEFERRED — NOT PASS`)** | 2026-12-02 | Triển khai trong `specs/017-review-study-challenge/` (`RCV-04`); *(ngày `2026-12-06` phần AI-generated `REVIEW_STUDY` được đưa trở lại phạm vi hoàn thiện bởi **OPT-D C7** bên dưới)* |
| **OPT-D (Tổng thể)** | **Phê duyệt Phương án D — Full Product Completion** (`SLICE-00`..`09`): hoàn thiện đầy đủ 10 chức năng (1. AI sinh Review Study; 2. API & UI đọc đoạn trích RAG; 3. Biểu đồ hoạt động Admin; 4. Google Login; 5. Microsoft Login; 6. Quên & đặt lại mật khẩu; 7. Remember Me; 8. AI gợi ý nhận xét GV; 9. Thông báo nhắc hạn; 10. Case Versioning) cùng toàn bộ findings kiểm toán; không refactor diện rộng ngoài yêu cầu đã duyệt | 2026-12-06 | Tách bạch trạng thái baseline `33d9aea` (`06/12`) và tiến độ triển khai từng `SLICE` |
| **OPT-D A1–A7** | **A1**: Giảng viên đăng ký chờ Admin xác minh trước khi dùng quyền GV (`OPD-008`). **A2**: Người dùng OAuth chọn `Student` hoặc đăng ký `Lecturer` chờ duyệt. **A3**: Chấp nhận mọi email hợp lệ (`PSD-09`). **A4**: Trùng email phải xác minh quyền sở hữu trước khi liên kết. **A5**: Lưu thật Mã sinh viên và Khoa theo vai trò phù hợp (`D-04`). **A6**: Khôi phục mật khẩu bằng liên kết email có thời hạn. **A7**: `Remember Me` dùng thời hạn phiên đăng nhập phù hợp lựa chọn người dùng | 2026-12-06 | Chi tiết UX chờ duyệt (`A1`), hình thức xác minh (`A4`) và TTL (`A7`) đưa vào `Clarify` của `SLICE-03` |
| **OPT-D B1–B6** | **B1**: Mã môn học bắt buộc (`C3`). **B2**: Lưu trữ khóa học dùng nút thông thường và hộp thoại xác nhận (`C1-F1`). **B3**: Dùng nhãn *"Tải lên lại"* cho tài liệu xử lý thất bại (`C2`). **B4**: Chỉ giảng viên sở hữu khóa học được đọc đoạn trích RAG (`BE-PROP-1`). **B5**: Giảng viên sở hữu và Admin có thẩm quyền lưu trữ khóa học. **B6**: Hỗ trợ khôi phục khóa học đã lưu trữ *(mở rộng `OPD-014`)* | 2026-12-06 | Xử lý bản ghi khóa học cũ thiếu mã môn (`B1`) đưa vào `Clarify` của `SLICE-04` |
| **OPT-D C1–C8** | **C1**: Chọn phương án rồi xác nhận trước khi chuyển bước (`PSD-08`). **C2**: Bố cục 2 cột trên desktop, 1 cột trên màn nhỏ (`PSD-07`). **C3**: Lập luận bắt buộc tại điểm quyết định then chốt do GV xác định trong Journey Review (`OPD-002/D-06`). **C4**: GV cấu hình giới hạn số lần làm lại Branching Study (`OPD-004`). **C5**: SV xem nhận xét Branching trong Journey Review và truy cập lại từ lịch sử/phản tư. **C6**: Giữ 1 bài nộp Review Study/SV/case; làm rõ quan hệ với Case Versioning trong Spec. **C7**: Hỗ trợ cả AI sinh Review Study và tạo thủ công *(cập nhật `D-07`)*. **C8**: AI chỉ gợi ý nhận xét; GV chỉnh sửa, xác nhận và gửi (`OPD-010`, Zero AI Grading) | 2026-12-06 | Quan hệ `C6` × `Case Versioning` bắt buộc qua `Clarify` của `SLICE-05`; chi tiết `C3, C4` qua `Clarify` của `SLICE-06` |
| **OPT-D D1–D4** | **D1**: Chỉnh sửa case đã có sinh viên học bắt buộc tạo phiên bản mới *(thay thế `OPD-007`)*. **D2**: Sinh viên đang học tiếp tục phiên bản cũ. **D3**: Phiên bản mới phải qua đầy đủ quy trình duyệt trước khi xuất bản. **D4**: Lưu trữ và cho phép xem lại lịch sử các phiên bản; bảo toàn bài làm, nhận xét, phản tư và thống kê gắn với phiên bản tương ứng | 2026-12-06 | Quy tắc hiển thị phiên bản cũ đối với SV mới khi `v2` lên `PUBLISHED` đưa vào `Clarify` của `SLICE-05` |
| **OPT-D E1–E6** | **E1**: Lecturer đăng nhập chuyển đến Dashboard (`/lecturer/dashboard`, đóng `ROLE_HOME.LECTURER`). **E2**: Nhận xét SV truy cập được từ cả trang tổng hợp và từng Case. **E3**: Biểu đồ Admin hỗ trợ thống kê `7 ngày` và `30 ngày` bằng dữ liệu thật (`DEC-06B`). **E4**: GV thiết lập hạn nộp theo Case. **E5**: Thông báo nhắc hạn trong ứng dụng và qua email (`PSD-03`). **E6**: GV cấu hình chính sách nộp bài muộn | 2026-12-06 | Các mốc giờ nhắc hạn (`E5`) và lựa chọn chính sách nộp muộn (`E6`) đưa vào `Clarify` của `SLICE-07` |
| **OPT-D T1–T10 & Q1–Q9** | **T1**: Idempotency bền vững trong PostgreSQL (`DEC-02`). **T2**: Chunking theo token có overlap (`DEC-03`). **T3**: Gemini chính, OpenAI dự phòng có kiểm soát đảm bảo tương thích embedding. **T4**: Đồng bộ timeout FE/BE/AI theo nghiệp vụ. **T5**: AI sinh Case bắt buộc dựa trên tài liệu nguồn hợp lệ. **T6**: Dọn schema legacy bằng migration an toàn. **T7**: Chuẩn hóa font `Plus Jakarta Sans` + `Inter` (`FIG-01`). **T8**: Giữ Light Theme Navy/Sky. **T9**: Thiết lập required CI checks trước merge. **T10**: Chọn AI model phù hợp từng nghiệp vụ. **Q5**: Bản `C1SE_65-EduBranch-AI-Proposal_V1.2.docx` trong repo là chuẩn chính thức. **Q6**: Giữ `THT154` ở trạng thái `UNKNOWN` tới khi xác minh được danh tính | 2026-12-06 | Chi tiết kiến trúc trong `ADR-003` xem xét tại cổng Plan |
| **Q19-1..Q19-3 (`SLICE-01 / Spec 019`)** | **Q19-1 → B**: Bàn học Sinh viên (`07.2`) hiển thị mọi lượt làm đang dở hợp lệ của chính sinh viên, kể cả direct-link Case `PUBLISHED` chưa ghi danh, không tự ghi danh hoặc mở rộng quyền khóa học. **Q19-2 → A**: Kiểm tra kích thước (`50 MB`) và chữ ký nhị phân tệp (`%PDF-`, `PK\x03\x04`) tại Gateway (`400`), giữ kiểm tra nội dung thực sự tại `ai-service` parser (`FAILED`, `chunk_count = 0`). **Q19-3 → A**: Internal AI Service mặc định chỉ hoạt động trong mạng Docker nội bộ (`docker-compose.yml`), tách `docker-compose.dev.yml` phục vụ phát triển | 2026-12-06 | Đã mã hóa vào `specs/019-core-hardening-db-ci/` và đạt `QG1 + QG2 PASS` + `QG3 PASS WITH CONDITIONS` |
| **ADR-003 (`Spec 020` Plan)** | Phê duyệt kiến trúc cho **`SLICE-02 / Spec 020`**: bảng `case_generation_requests` trong PostgreSQL (`T1`), mục tiêu `600` token chunking / `100` overlap với bộ đếm token phù hợp model (`T2`, `tiktoken`), Gemini chính + dự phòng OpenAI `768d` có kiểm soát kèm cột `embedding_model` cấm trộn không gian vector (`T3`, `T10`), thang timeout mục tiêu `FE 90s / BE 65s / AI 45s` (`T4`), và mở rộng AI sinh `REVIEW_STUDY` bám nguồn (`#1`, `C7`, `T5`) | 2026-12-06 | Các phần còn lại của `ADR-003` (`Spec 021–025`) giữ nguyên `PROPOSED` |
| **Batch Clarify (`Spec 021–025`)** | **A1**: Giảng viên mới đăng ký thấy màn *"Pending Admin Verification"* riêng biệt, chặn toàn bộ quyền nghiệp vụ giảng viên đến khi được Admin xác minh. **A4**: Trùng email OAuth bắt buộc xác minh quyền sở hữu bằng mật khẩu hiện tại HOẶC liên kết xác nhận qua email, cấm tự gộp theo email. **A7**: Không chọn `Remember Me` = `8h`, có chọn = tối đa `30 ngày` kèm cơ chế thu hồi phiên (`session revocation`). **B1**: Khóa học cũ thiếu `course_code` vẫn đọc/hiển thị bình thường, bắt buộc nhập khi tạo mới hoặc lưu chỉnh sửa, cấm tự sinh mã giả. **C6**: Giữ **1 bài nộp `Review Study` / sinh viên / tình huống gốc (`case_group_id`)**, xuất bản phiên bản mới không tự động mở thêm lượt nộp. **D1–D4**: Khi `v2` xuất bản, SV đã tham gia `v1` tiếp tục/xem lại trên `v1`, SV mới vào `v2`; giữ nguyên quy trình duyệt **4 trạng thái** (`DRAFT → REVIEWED → APPROVED → PUBLISHED`), không thêm trạng thái thứ 5. **C3**: Lập luận ở điểm then chốt (`is_pivotal = true`) chỉ yêu cầu khác rỗng sau `trim()` (`D6`). **C4**: Giảm `max_attempts` chỉ chặn lượt mới, bảo toàn lịch sử đã làm. **E5**: Nhắc hạn tự động ở mốc **trước 24 giờ** và **trước 2 giờ** có chống gửi trùng ở scheduler. **E6**: Giảng viên chọn 1 trong 2 chính sách mỗi Case: *Cho phép nộp muộn có nhãn Trễ hạn* (`ALLOW_LATE_WITH_TAG`) hoặc *Đóng cổng khi quá hạn* (`CLOSE_AFTER_DEADLINE`) | 2026-12-06 | Mã hóa trực tiếp vào `Spec 021–025` mà không cần hỏi lại PO |

| **Autonomous QA Addendum** | PO ủy quyền cho Antigravity chủ động thực hiện **QA sản phẩm trên giao diện thật** (Chrome DevTools MCP / Playwright headed trên ổ `D:`, đủ 12 bước người dùng thật, PDF & DOCX thật, đăng nhập/đăng xuất/đăng nhập lại, đủ `1024/1280/1440/1920px`, `VI/EN`, regression luồng cũ) và tự động gom sửa lỗi theo batch mà không chờ PO tự test từng Spec; **kết quả QA của agent không được ghi thành `Human UAT` hay `PO trực tiếp nghiệm thu`**; các cổng bắt buộc chưa cấp quyền (`G0`, `G7`, `QG4`, `QG6`) được gom thành 1 batch duy nhất sau khi hoàn tất mọi việc độc lập được phép | 2026-12-06 | Ghi nhận đầy đủ tại `docs/master-execution/00-MASTER-DIRECTIVE.md §Phần III` |


#### Final Acceptance · 2026-12-13

Quyết định của PO trong phiên nghiệm thu ngày 13/12 thay thế phần mô tả xung đột dưới đây trong các bản ghi trước. Các điều kiện không nêu vẫn giữ hiệu lực.

| Mã | Phạm vi áp dụng |
| --- | --- |
| PO-01 | Thay lựa chọn trang riêng của OPD-005 bằng hộp thoại Socratic Challenge tại bài học cho cả hai chế độ. Giữ điều kiện mở, tối đa hai vòng, không chấm điểm. Không tự duyệt lại các frame lịch sử. |
| PO-02 | Trước lượt mới, cảnh báo nếu lượt đã hoàn thành gần nhất chưa nộp phản tư. Không khóa vì thiếu phản tư. Giữ hạn, số lượt và quyền truy cập. |
| PO-03 | Thống kê chỉ hiển thị số liệu tổng hợp. Khi chưa có hoạt động, hiện 0 và hướng dẫn. Xem thông tin cá nhân trong khu vực phản hồi có phân quyền. |
| PO-04 | AI Studio hiển thị học liệu chưa sẵn sàng ở trạng thái không chọn được kèm lý do. DEC-01 A vẫn yêu cầu nguồn hợp lệ có đoạn trích. |
| PO-05 | Ghép cặp, đánh giá mù và phân tích nghiên cứu ngoại tuyến theo EVALUATION-DESIGN. Không xuất dữ liệu cá nhân. |
| PO-06 | Chấp nhận SVG có điều kiện sau khi xác minh chức năng, khả năng tiếp cận và hiệu năng. |
| PO-07 | Áp dụng hợp đồng chính thức theo từng API và trường. Không suy ra một giới hạn chung cho lập luận, bài phân tích và phản tư. Quyết định này không đặt giá trị Top-K mới. |
| PO-08 | Giữ thiết kế Figma đã duyệt. Đánh giá tính nhất quán và khả năng hoàn thành công việc thực tế. |

#### GĐ0 · Quyết định ngày 16/12/2026

Ngày 16/12, PO đã xác nhận qua tin nhắn các phương án GĐ0 trong bảng dưới đây. PO đã xác nhận bảo vệ chiều 17/12/2026. Máy dự phòng và hạn mức AI sẽ xác nhận sau. Các quyết định dưới đây ghi nhận phạm vi sẽ thực hiện. Việc nghiệm thu và triển khai Production vẫn được theo dõi riêng.

| Mã | Nội dung được duyệt |
|---|---|
| GĐ0 D1–D3 | Dùng bản sao DBS304 local với bài 40P01 có sẵn và ZIP ngoại tuyến. GĐ0 không phát sinh phí API. Chưa cấp ngân sách gọi AI trả phí. |
| GĐ0 D4 | Chỉ dùng những đoạn học liệu demo đã loại định danh cho tác vụ được phép chuyển sang OpenAI. Loại trừ tệp đầy đủ, hồ sơ, bài làm và phản hồi của sinh viên. |
| GĐ0 D5 | Admin quản lý danh mục môn chính thức của khoa. Giảng viên tìm và chọn theo mã hoặc tên. Mã hiển thị in hoa. |
| GĐ0 D6 | Mã mời mới có hạn 1, 2, 24, 48 hoặc 72 giờ, mặc định 2 giờ. Báo trước cho giảng viên. Mã đang hoạt động hết hạn sau 72 giờ từ khi áp dụng, mã tắt giữ nguyên và người đã ghi danh giữ quyền học. |
| GĐ0 D7 | Gắn mã phiên bản tài liệu, vị trí đoạn và mã kiểm tra với phiên bản bài. Giữ trích đoạn khi còn quyền sử dụng. Khi có yêu cầu xóa, gỡ văn bản và đánh dấu nguồn không còn khả dụng. Không ấn định số ngày hoặc mở rộng quyền xem. |
| GĐ0 D8 | Mục tiêu 10 nút quyết định trên toàn cây, loại trừ nút kết thúc. Báo số bước ngắn nhất và dài nhất. |
| GĐ0 D9 | Duyệt đúng hai cặp VI/EN trong [sổ dịch](../l10n/shared-copy-review.md) cho thao tác tải tệp gốc và thông báo khi tải lỗi. |

### B. Chi tiết Kiến trúc / Quản trị Còn Chờ Xác nhận tại Cổng Tương ứng (`[PENDING PLAN / AUTH]`)
| Mã / Hạng mục | Nội dung cần xem xét ở cổng `Plan` hoặc xác minh vận hành | Gói Spec Kit sở hữu |
|---|---|---|
| **ADR-003 (Phần còn lại)** | Xem xét phê duyệt các mục còn `PROPOSED` của `ADR-003` (`nodemailer` + Mailpit, Google/Microsoft OIDC libs, `POST /internal/v1/feedback-assist/suggest`, bảng lineage `V12`) tại cổng Plan tương ứng | Cổng Plan `SLICE-03, 05, 06, 07` (`Spec 021, 023, 024, 025`) |
| **Q6 (`THT154`)** | Xác minh danh tính thành viên sở hữu commit `f6436a8` (`THT154 <thangth.23ns@vku.udn.vn>`) — giữ `UNKNOWN` không suy diễn | `SLICE-09` (`Spec 027`) |
| **Q7 (Figma Connection)** | Khôi phục đăng nhập Figma MCP trước khi đọc/đồng bộ thiết kế giao diện trực tiếp trên từng Slice có UI | Trước cổng UI của `SLICE-02..08` |

*(Lưu ý: Lịch sử bảng mục B trước ngày `2026-12-06` và toàn bộ văn bản đề xuất ngày `2026-11-03` ở Mục 1–3 bên dưới được bảo toàn nguyên vẹn để truy nguyên).*

---

## 1. Điều kiện dừng ban đầu (Hồ sơ lịch sử 2026-11-03)

| Điều kiện (yêu cầu §11) | Gặp? | Mục |
|---|---|---|
| Proposal V1.2 mâu thuẫn backlog | **Có** | PSD-02, PSD-03, PSD-04 |
| Frame không khớp yêu cầu nào | **Có** | PSD-05 (dashboard giảng viên) |
| Task bắt buộc không có màn tương ứng | **Có** | PSD-06 (DES-006, DES-015) |
| Không xác minh được Story Points | Không — SP lấy nguyên văn từ `01_MASTER-TASKS.md` | — |
| OPD đang OPEN chặn quyết định thiết kế | **Có** | PSD-01, PSD-06 |
| Thay đổi có thể sửa frame gốc / component dùng chung | Chưa phát sinh (chưa sửa gì) | PSD-07, PSD-08 sẽ phát sinh khi sửa thiết kế |

Vì vậy tài liệu dừng ở bước phân loại và chờ PO.

## 2. Các quyết định

### PSD-01 — Loại mã mời, Tham gia lớp, Khóa học của tôi, Bàn học sinh viên khỏi MVP
- **Hướng PO**: loại khỏi MVP, giữ frame trong khu lưu trữ; không loại truy cập case qua đường dẫn giảng viên gửi. Đồng thời PO xếp "Student enrollment: OPD-001" vào HOLD.
- **Bằng chứng ủng hộ việc loại**: không có task; P0 §1 và P2 §1 ghi không có trang danh sách cho sinh viên; DB không có bảng ghi danh.
- **Xung đột**: hai phương án của OPD-001 chính là (A) mã mời + dashboard và (B) chỉ đường dẫn trực tiếp. Loại (A) khỏi MVP tương đương chọn (B). PO-25 lại ghi truy cập bằng đường dẫn trực tiếp **chưa được xác nhận**.
- **Đề xuất**: PO quyết định đóng OPD-001 theo phương án B cho MVP. Sau khi có quyết định: 3 frame (`1:1305`, `1:1202`, `1:1084`) chuyển OUT OF SCOPE; gỡ phần tử mã mời/mã tham gia trên `1:2431`, `86:2446`, `86:2107`, `86:2277`, `1:2258`, `16:6`, `1:1465`; đổi nút "Về Bàn học của tôi" trên `1:466`. Cho đến lúc đó, các frame giữ HOLD.
- **ĐÃ QUYẾT ĐỊNH 2026-11-12 (PO):** hướng trên được thay thế. OPD-001 chốt **phương án A**: mã mời, Tham gia lớp, Khóa học của tôi, Bàn học sinh viên thuộc **MVP** (page 08: 07.2–07.4, hồ sơ 09.2). 3 frame `1:1305`, `1:1202`, `1:1084` chuyển MVP; mã mời trên màn giảng viên và nút "Về Bàn học của tôi" giữ nguyên. Việc còn lại: bảng `course_enrollments` + API ghi danh, task BE/FE/QA, sửa P0 §1, P2 §1, SITE-ARCHITECTURE §5.3.

### PSD-02 — Evaluation / Rubric (Proposal có, backlog không có)
- **Bằng chứng**: Proposal ¶140 (Quantitative Evaluation module), Deliverable 6, ¶343 (vai trò "Quantitative Evaluation UI"); 84 task không có task nào.
- **Đề xuất**: giữ HOLD (OPD-011) theo hướng PO. PO cần xác định cách thu dữ liệu cho Deliverable 6, kể cả khi làm ngoài nền tảng.
- **ĐÃ QUYẾT ĐỊNH 2026-11-12 (PO):** OPD-011 chốt **A — rubric trong nền tảng**, thuộc **MVP**: Rubric giảng viên (`1:2081` → page 08 `07.8`) và Admin "Nghiên cứu & Rubric" (`1:4511` → `10.8`). Backlog cần thêm task BE `evaluation/`, FE form rubric, export CSV ẩn danh, QA loại bỏ PII.

### PSD-03 — Notification nhắc hạn (Proposal có, backlog không có)
- **Bằng chứng**: Proposal ¶141; không có task; DB không có cột hạn nộp; không có frame.
- **Đề xuất**: PO chọn Phase 2 hoặc bổ sung task. Hướng PO hiện chưa nhắc mục này.

### PSD-04 — Phạm vi Admin
- **Hướng PO**: HOLD quản lý người dùng và xác minh giảng viên (OPD-015, OPD-008); Phase 2 cho nhật ký, cấu hình AI nâng cao, giám sát chi phí AI và cải tiến quản trị khác.
- **Bằng chứng**: Proposal ¶129 chỉ nêu Lecturer / Student; Deliverable 1 chỉ có giao diện giảng viên và sinh viên; không có task Admin. CPD-07 (Draft) ghi phạm vi module Admin còn mở.
- **Xung đột**: xếp 6 frame Admin vào PHASE 2 đã loại trước phương án B (đủ 10 màn) của OPD-015.
- **Đề xuất**: PO xác nhận cách xếp này. Các frame HOLD: `1:4477`, `1:4025`, `30:1864`, `1:4511`; PHASE 2: `1:3715`, `1:4795`, `1:5043`, `1:5543`, `1:5302`, `1:4345`.
- **ĐÃ QUYẾT ĐỊNH 2026-11-12 (PO):** hướng trên được thay thế. Admin thuộc **MVP**, không chờ duyệt thêm (OPD-015 → B, đủ 10 màn). 9 frame chuyển sang MVP: `1:4477`, `1:3715`, `1:4025`, `30:1864`, `1:4795`, `1:5043`, `1:5543` (chỉ xem, OPD-013), `1:5302`, `1:4345`. `1:4511` (Nghiên cứu & Rubric) chuyển MVP khi OPD-011 chốt A (xem PSD-02). Xác minh giảng viên (OPD-008) vẫn mở. Thiết kế mới: page 08, section `10 · Admin` (10.1–10.10).

### PSD-05 — Dashboard giảng viên (D-05)
- **Hướng PO**: giữ Revision 01 (`34:3183`) làm ứng viên; lưu bản gốc (`1:3490`); không duyệt Revision 01.
- **Bằng chứng**: không có yêu cầu trong Proposal hay task; P1 §1 ghi Courses là màn đầu tiên sau đăng nhập.
- **Phát hiện**: Revision 01 làm nút chính tách khỏi component, và dùng chữ "Bài nộp chờ bạn chấm" (trái nguyên tắc không chấm điểm).
- **Đề xuất**: PO quyết D-05 (có dashboard trong MVP hay không). Nếu có, cần chỉ định task chịu trách nhiệm vì hiện không có SP nào cho màn này.
- **ĐÃ QUYẾT ĐỊNH 2026-11-12 (PO):** D-05 chốt **có dashboard giảng viên**, thuộc **MVP** (`34:3183` → page 08 `07.1 · Bảng điều khiển`). `1:3490` vẫn là bản tham chiếu. Việc còn lại: task FE/BE cho dashboard; sửa P1 §1 (đang ghi Courses là màn đầu tiên sau đăng nhập).

### PSD-06 — Cấu hình sinh case và Challenge Support chỉ có frame HOLD
- **Hướng PO**: giữ AI Case Studio trong MVP và khôi phục dấu chọn ở thẻ chế độ học của AI Studio.
- **Xung đột**: AI Studio là wizard 3 bước (OPD-006), trong khi task là "Case Generation **Modal**" (DES-006). Hướng PO ngầm chọn wizard. Challenge Support có dạng modal (OPD-005), còn SITE-ARCHITECTURE §5.3 là trang riêng.
- **Đề xuất**: PO đóng OPD-006 và OPD-005. Nếu chọn wizard, cần cập nhật DES-006 cho khớp.
- **ĐÃ QUYẾT ĐỊNH 2026-11-12 (PO):** OPD-006 chốt **wizard 3 bước** — AI Studio (`1:3088`, `1:2939`, `1:2818` → page 08 `07.5`–`07.7`) thuộc **MVP**. Cần cập nhật tên/AC của DES-006 và thêm route wizard vào sitemap. OPD-005 (Challenge Support) vẫn mở.

### PSD-07 — Bố cục màn quyết định của sinh viên
- **Hướng PO**: giữ bố cục hai cột (trái: tình huống; phải: phương án).
- **Bằng chứng**: frame `1:906` hiện là **một cột 768px**, hai khối "Cột trái" và "Cột phải" xếp chồng theo chiều dọc. Quy ước student hiện hành là Top Bar + cột 768px (P2 §1 "capped-width column").
- **Đề xuất**: PO xác nhận chuyển sang hai cột (cần quy ước độ rộng mới cho màn này) hay giữ một cột. Đây là thay đổi thiết kế, làm ở giai đoạn sau khi được duyệt.

### PSD-08 — Nút xác nhận sau khi chọn phương án
- **Bằng chứng**: `1:906` có nút "Xác nhận Phương án A & Xem Diễn biến Tiếp theo"; P2 §1 ghi chọn là chuyển ngay, không có bước chặn.
- **Đề xuất**: PO quyết định và cấp mã quyết định. Mục này chưa có mã OPD.

### PSD-09 — Google Sign-In
- **Hướng PO**: loại khỏi MVP.
- **Bằng chứng**: `01_MASTER-TASKS §4.6` xếp OAuth/SSO vào Post-MVP (Phase 2).
- **Đề xuất**: xếp **PHASE 2** (không phải OUT OF SCOPE) theo backlog. Nút Google trên `1:2`, `1:52`, `1:122` sẽ được gỡ khỏi bản MVP khi PO duyệt sửa thiết kế.
- **ĐÃ QUYẾT ĐỊNH 2026-11-12 (PO):** hướng trên được thay thế. Đăng nhập/đăng ký bằng **Google và Microsoft** thuộc **MVP**, trên 00.3, 00.4, 00.5 của page 08 (component `EB/Social Sign-in`); đăng nhập quản trị không có. SSO LDAP/SAML của trường vẫn ngoài phạm vi. Việc còn mở: quy tắc gán vai trò khi đăng nhập lần đầu, liên kết khi trùng email với tài khoản mật khẩu, có giới hạn domain email trường hay không (liên quan OPD-008), và bổ sung task BE/FE/QA vì `01_MASTER-TASKS §4.6` vẫn ghi Post-MVP.

### PSD-10 — Các phần tử MVP còn chờ quyết định
| Phần tử | Frame | Quyết định |
|---|---|---|
| Thông báo kích hoạt giảng viên | `1:122` | OPD-008 |
| Nội dung xóa khóa học | `86:2682` | OPD-014 — **ĐÃ QUYẾT ĐỊNH 2026-11-16: lưu trữ mềm** (hộp thoại lưu trữ) |
| Sửa case sau xuất bản | `88:2343` | OPD-007 — **ĐÃ QUYẾT ĐỊNH 2026-11-27: versioning để Post-MVP**; case có attempt bị khóa (D5) |
| Tiếp tục lượt làm dở | `1:972` | OPD-003 — **ĐÃ QUYẾT ĐỊNH 2026-11-27: tiếp tục đến terminal** |
| Giới hạn số lượt | `86:2712` | OPD-004 |
| Cách xác định quyết định then chốt | `1:619` | OPD-002, D-06 |
| Gợi ý phản hồi bằng AI | `1:1702` | OPD-010 |
| Cột mã số sinh viên | `1:1852` | D-04 |
| Trường `student_analysis` | `1:384` | D4-13 |
| Nút xuất CSV | `1:1493` | Thuộc OPD-011 (đã chốt A 2026-11-12: export CSV ẩn danh trong nền tảng) |
| Sửa khóa học (có route, không có frame) | — | PO xác nhận có trong MVP |
| Phạm vi responsive | Tất cả | PO quyết |

### PSD-11 — D5: attempt khi case rời `PUBLISHED` (ĐÃ QUYẾT ĐỊNH 2026-11-27)
**ĐÃ QUYẾT ĐỊNH 2026-11-27 (PO):** Case đã có ít nhất một attempt không được chuyển `PUBLISHED` → `DRAFT`; case chưa có attempt vẫn chỉnh sửa như hiện tại. Attempt đang làm dở được tiếp tục đến terminal; attempt đã hoàn thành và reflection vẫn xem lại được. OPD-007 (versioning) để Post-MVP. Triển khai: `specs/013-attempt-publish-lock/`, PR `#95` (lịch sử `EBA-113`, đã gộp về `QA-011` `EBA-76` ngày 2026-11-29). Phần dưới là bản tóm tắt trình PO ngày 2026-11-27, giữ lại để truy nguyên.
Mục này chỉ tóm tắt dữ kiện và các lựa chọn để PO quyết. **Không có lựa chọn tạm thời nào được triển khai** (AGENTS rule 5; policy 02 §5).

**Hiện trạng trên `develop` `cf3a6a5`:**
- **Chuyển trạng thái:** backend cho phép `PUBLISHED → DRAFT` (`backend/src/modules/case/case.service.ts`, `ALLOWED_TRANSITIONS`). Giao diện `03.6` không có nút này, nhưng API cho phép giảng viên sở hữu case làm.
- **Sau khi về `DRAFT`:** giảng viên sửa được cấu trúc cây. Sửa case `APPROVED`/`PUBLISHED` vẫn phải về `DRAFT` trước.
- **Attempt mới:** chỉ bắt đầu được khi case `PUBLISHED` (`startAttempt`).
- **Attempt đã tồn tại:** trong `backend/src/modules/branching-attempt/branching-attempt.service.ts`, các đường `getAttempt`, `chooseOption`, `saveRetrospectiveReasoning`, `submitReflection` và `getAttemptsByCase` **không** kiểm tra trạng thái case (`specs/011-case-access-hardening/spec.md` §4, `BLOCKED-ON-D5`). Sinh viên có lượt dở vẫn đi tiếp được trên một case đã về `DRAFT`, kể cả khi cây đang bị sửa. Ngược lại, phần đọc reasoning (`reasoning.service.ts`, `GET reasoning/:id` và `GET branching-attempts/:attemptId/reasonings`) đã lọc case `PUBLISHED`.
- **Quy tắc liên quan:**
  - INV-01: sinh viên không bao giờ thấy case không `PUBLISHED` (`.agents/rules/feature-case-review.md`, FND §4–§6);
  - attempt là bất biến, retry tạo lượt mới;
  - OPD-007 yêu cầu giữ lịch sử attempt khi sửa cấu trúc case đã xuất bản (`version = version + 1`), nhưng chính sách khóa, gỡ xuất bản hay phiên bản mới vẫn mở.

**Ba trường hợp và các lựa chọn PO cần chọn:**

| Trường hợp | Lựa chọn | Phụ thuộc |
|---|---|---|
| 1. Lượt đang làm dở khi case rời `PUBLISHED` | (a) chặn đi tiếp cho tới khi case xuất bản lại; (b) cho làm nốt trên phiên bản cây lúc bắt đầu; (c) đóng hoặc hủy lượt đó | (b) cần lưu phiên bản cây hoặc chặn sửa cấu trúc (OPD-007). Hành vi "tiếp tục làm dở" là OPD-003 |
| 2. Lượt đã hoàn thành trước khi case rời `PUBLISHED` | (a) vẫn xem Journey Review và kết quả, chỉ đọc; (b) ẩn cho tới khi case xuất bản lại | (a) cần xác định nội dung hiển thị nếu cây đã bị sửa (OPD-007) |
| 3. Mở lại lịch sử, kết quả, reflection | (a) xem chỉ đọc, không gửi mới; (b) xem và vẫn gửi reflection / reasoning; (c) ẩn | Liên quan tới việc nhận xét của giảng viên trên lượt cũ |

**Câu hỏi phụ cần PO xác nhận:** có giữ khả năng `PUBLISHED → DRAFT` ở API hay không. Đây là phạm vi OPD-007. Trên `develop`, đây là đường duy nhất trong `ALLOWED_TRANSITIONS` làm case rời `PUBLISHED`.

**Phụ thuộc (lịch sử):** mã tạm `EBA-113` (đã gộp về `QA-011` `EBA-76`) chờ D5; D5 đã chốt ngày 2026-11-27, triển khai xong trong `specs/013` (PR `#95`).

## 3. Thứ tự đề xuất
1. PSD-01 (OPD-001), PSD-04 (OPD-015 + OPD-008) — khung điều hướng.
2. PSD-06 (OPD-006, OPD-005), PSD-07, PSD-08 — các luồng chính.
3. PSD-02, PSD-03 — mâu thuẫn Proposal ↔ backlog.
4. PSD-05, PSD-09, PSD-10.

Sau khi PO duyệt, bước tiếp theo mới là sửa thiết kế trên Figma (cần phê duyệt riêng, kèm kiểm tra không ảnh hưởng frame gốc và component dùng chung).
