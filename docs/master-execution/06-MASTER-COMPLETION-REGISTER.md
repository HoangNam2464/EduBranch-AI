# EDUBRANCH MASTER EXECUTION — 06. MASTER COMPLETION REGISTER

> - **Document Class**: `[MASTER EXECUTION ORCHESTRATION — SINGLE RECONCILED LEDGER]`
> - **Mục đích**: Quản lý tập trung, không bỏ sót bất kỳ hạng mục nào của **Phương án D — Full Product Completion**: **10 chức năng nâng cao**, **50 quyết định/định hướng PO (`31` nghiệp vụ `A1–E6` + `10` kỹ thuật `T1–T10` + `9` quản trị `Q1–Q9`)**, **38 findings kiểm toán gốc** (đối chiếu đúng ID thực tế) + **3 findings giao diện phát hiện mới ở `QG3 Spec 019`**, **toàn bộ sai lệch task thành viên trên 105 Jira issues**, và **điều kiện kiểm thử live tồn đọng**.

---

## Phần A — Tiến độ 10 Chức năng Bắt buộc Hoàn thiện của Phương án D

| # | Tên Chức năng | Quyết định Liên quan | Block / Spec Sở hữu | Trạng thái Hiện tại (`06/12/2026`) |
|---:|---|---|---|---|
| **1** | **AI tự động sinh `Review Study` bám nguồn tài liệu** (song song giữ tạo thủ công) | `OPT-D C7`, `T5`, `DEC-01 → A` | `BLOCK 02` · `Spec 020` | **`MERGED ON DEVELOP` (`PR #115` → `72bee84`, `QG5 6/6 CI GREEN`, `QG6 MERGED`, `QG7 PASS` + Jira `Done`)** |
| **2** | **API `GET /materials/:id/chunks` & giao diện đọc đoạn trích RAG (`02.7`)** | `OPT-D B4` (`BE-PROP-1`) | `BLOCK 02` · `Spec 020` | **`MERGED ON DEVELOP` (`PR #115` → `72bee84`, `QG5 6/6 CI GREEN`, `QG6 MERGED`, `QG7 PASS` + Jira `Done`)** |
| **3** | **Biểu đồ hoạt động Admin `7 ngày` và `30 ngày` bằng dữ liệu thật (`10.2`)** | `OPT-D E3` (`DEC-06B`) | `BLOCK 04` · `Spec 025` | **`QG1 + QG2 (4/4) + BROWSER LIVE PASS`** *(Chờ PO duyệt 31 khóa EN `PROPOSED` + `QG4/Merge`)* |
| **4** | **Đăng nhập / Đăng ký bằng Google OAuth 2.0** | `OPT-D A2, A3, A4` (`PSD-09`) | `BLOCK 03` · `Spec 021` | **`QG1-R2 + QG2-R2 (10/10) + BROWSER LIVE PASS (Local OIDC)`** *(Cloud OAuth `BLOCKED` chờ `GOOGLE_CLIENT_ID`; chờ PO `L10N/QG4/Merge`)* |
| **5** | **Đăng nhập / Đăng ký bằng Microsoft Entra OIDC** | `OPT-D A2, A3, A4` (`PSD-09`) | `BLOCK 03` · `Spec 021` | **`QG1-R2 + QG2-R2 (10/10) + BROWSER LIVE PASS (Local OIDC)`** *(Cloud OAuth `BLOCKED` chờ `MICROSOFT_CLIENT_ID`; chờ PO `L10N/QG4/Merge`)* |
| **6** | **Quên và đặt lại mật khẩu qua liên kết email có thời hạn (`08`)** | `OPT-D A6` | `BLOCK 03` · `Spec 021` | **`QG1-R2 + QG2-R2 (10/10) + BROWSER LIVE + MAILPIT PASS`** *(Chờ PO duyệt 60 khóa EN `PROPOSED` + `QG4/Merge`)* |
| **7** | **`Remember Me` theo thời hạn phiên đăng nhập người dùng chọn** | `OPT-D A7` | `BLOCK 03` · `Spec 021` | **`QG1-R2 + QG2-R2 (10/10) + BROWSER LIVE PASS`** *(Chờ PO duyệt 60 khóa EN `PROPOSED` + `QG4/Merge`)* |
| **8** | **AI gợi ý nháp nhận xét định tính cho Giảng viên** (`Zero AI Grading`, GV sửa & xác nhận) | `OPT-D C8` (`OPD-010`) | `BLOCK 04` · `Spec 024` | **`QG1-R2 + QG2-R2 (4/4) + BROWSER LIVE PASS (Live Gemini 3.5 Flash)`** *(Chờ PO duyệt 30 khóa EN `PROPOSED` + `QG4/Merge`)* |
| **9** | **Thiết lập hạn nộp, chính sách nộp muộn & Thông báo nhắc hạn (In-App + Email)** | `OPT-D E4, E5, E6` (`PSD-03`) | `BLOCK 04` · `Spec 025` | **`QG1 + QG2 (4/4) + BROWSER LIVE + MAILPIT PASS`** *(Chờ PO duyệt 31 khóa EN `PROPOSED` + `QG4/Merge`)* |
| **10** | **`Case Versioning` toàn trình (`v1, v2...`) bảo toàn lịch sử bài làm & nhận xét** | `OPT-D D1–D4`, `C6` | `BLOCK 04` · `Spec 023` | **`QG1-R3 + QG2-R3 (4/4) + BROWSER LIVE PASS`** *(Chờ PO duyệt 17 khóa EN `PROPOSED` + `QG4/Merge`)* |

---

## Phần B — Sổ Theo dõi 50 Quyết định & Định hướng PO Đã Duyệt (`A1–E6`, `T1–T10`, `Q1–Q9`) + Clarifications

### B.1. 31 Quyết định Nghiệp vụ (`A1–A7`, `B1–B6`, `C1–C8`, `D1–D4`, `E1–E6`) + `Q19-1..3`
| Nhóm | Mã & Nội dung Chốt | Gói Triển khai | Quy tắc `Clarify` Chi tiết Đã Chốt bởi PO (`06/12/2026`) | Trạng thái |
|---|---|---|---|---|
| **Auth & Hồ sơ** | `A1` (Admin duyệt GV), `A2` (OAuth chọn SV / đăng ký GV chờ duyệt), `A3` (mọi email hợp lệ), `A4` (trùng email phải xác minh sở hữu), `A5` (lưu Mã SV & Khoa), `A6` (email reset link có hạn), `A7` (`Remember Me` TTL) | `Spec 021` (`BLOCK 03`) | **`A1`**: Màn *"Pending Admin Verification"* riêng biệt, chặn toàn bộ quyền nghiệp vụ GV đến khi Admin duyệt.<br>**`A4`**: Xác minh bằng mật khẩu hiện tại HOẶC liên kết xác nhận qua email, cấm tự gộp theo email.<br>**`A7`**: Không chọn = `8h`; có chọn = tối đa `30 ngày` kèm cơ chế thu hồi phiên (`session revocation`). | `CLARIFIED — READY FOR SPEC 021` |
| **Khóa học & RAG** | `B1` (Mã môn bắt buộc), `B2` (nút lưu trữ thường + hộp thoại xác nhận), `B3` (nhãn *"Tải lên lại"* trên `02.5b`), `B4` (chỉ GV sở hữu đọc chunks `02.7`), `B5` (GV sở hữu & Admin được lưu trữ), `B6` (hỗ trợ khôi phục khóa đã lưu trữ) | `B4` → `Spec 020`<br>`B1..B3, B5, B6` → `Spec 022` | **`B1`**: Khóa học cũ thiếu `course_code` vẫn đọc/hiển thị bình thường; bắt buộc nhập khi tạo mới hoặc lưu chỉnh sửa; cấm tự sinh mã giả. | `B4: G6 PASS (Spec 020)` · `B1..3,5,6: CLARIFIED` |
| **Học tập & AI Assist** | `C1` (chọn rồi xác nhận phương án), `C2` (2 cột desktop / 1 cột nhỏ), `C3` (lập luận bắt buộc tại điểm then chốt), `C4` (GV cấu hình trần Retry), `C5` (SV đọc nhận xét Branching ở Review/History/Reflect), `C6` (1 bài Review Study/SV/Case gốc), `C7` (AI sinh + tạo tay Review Study), `C8` (AI gợi ý nhận xét, GV xác nhận) | `C7` → `Spec 020`<br>`C6` → `Spec 023`<br>`C1..C5, C8` → `Spec 024` | **`C6`**: **1 bài nộp `Review Study` / SV / tình huống gốc (`case_group_id`)**, xuất bản version mới không tự mở thêm lượt nộp.<br>**`C3`**: Khác rỗng sau `trim()` (`D6`, không đặt ngưỡng ký tự tùy ý).<br>**`C4`**: Giảm `max_attempts` chỉ chặn tạo lượt mới, bảo toàn toàn bộ lịch sử đã làm. | `C7: G6 PASS (Spec 020)` · `C1..6,8: CLARIFIED` |
| **Phiên bản hóa Case** | `D1` (sửa Case đã có SV học bắt buộc tạo version mới), `D2` (SV đang học đi tiếp version cũ), `D3` (version mới qua đủ 4 bước duyệt), `D4` (lưu & xem lại lịch sử version + dữ liệu gắn từng version) | `Spec 023` (`BLOCK 04`) | **`D1–D4`**: Khi `v2` xuất bản, SV đã tham gia `v1` tiếp tục/xem lại trên `v1`, SV mới vào `v2`; **bảo toàn tuyệt đối quy trình 4 trạng thái (`DRAFT → REVIEWED → APPROVED → PUBLISHED`)**, không sinh thêm trạng thái thứ 5. | `CLARIFIED — READY FOR SPEC 023` |
| **Điều hướng, Admin & Nhắc hạn** | `E1` (`ROLE_HOME.LECTURER = '/lecturer/dashboard'`), `E2` (mở nhận xét từ cả tổng hợp & từng Case), `E3` (biểu đồ Admin `7d/30d` thật), `E4` (hạn nộp theo Case), `E5` (nhắc hạn In-App + Email), `E6` (chính sách nộp muộn) | `E1` → `Spec 021`<br>`E2` → `Spec 024`<br>`E3..E6` → `Spec 025` | **`E5`**: Nhắc hạn trước `due_at` ở mốc **`24 giờ`** và **`2 giờ`**, có chống gửi trùng ở scheduler.<br>**`E6`**: GV chọn 1 trong 2 chính sách: `ALLOW_LATE_WITH_TAG` (*Cho phép nộp muộn có nhãn Trễ hạn*) hoặc `CLOSE_AFTER_DEADLINE` (*Đóng cổng khi quá hạn*). | `CLARIFIED — READY FOR SPEC 021/024/025` |
| **Clarify `Spec 019`** | `Q19-1 → B` (Bàn học hiện mọi lượt dở của chính SV gồm direct-link `PUBLISHED`, không tự ghi danh), `Q19-2 → A` (`50 MB` + magic bytes ở Gateway, giữ kiểm tra nội dung ở parser), `Q19-3 → A` (`ai-service` nội mạng Docker mặc định + `docker-compose.dev.yml`) | `Spec 019` (`BLOCK 01`) | `0` câu hỏi mở | **`MERGED ON DEVELOP` (`PR #114` -> `fa78101`, `QG5/QG6/QG7 PASS` + Jira `EBA-85`, `EBA-97` `Done`)** |

### B.2. 10 Định hướng Kỹ thuật (`T1–T10`) & 9 Hạng mục Quản trị (`Q1–Q9`)
| Mã | Nội dung | Gói Triển khai | Trạng thái Hiện tại |
|---|---|---|---|
| `T1` | Idempotency sinh Case bền vững trong PostgreSQL (`DEC-02`) | `Spec 020` (`V10`) | **`QG2-R2 + BROWSER LIVE + POST-RESTART REPLAY PASS` (`Spec 020`, chờ `QG4/Merge`)** |
| `T2` | Chunking `600/100` tokens với bộ đếm token phù hợp model (`DEC-03`, `tiktoken`) | `Spec 020` (`V10`) | **`QG2-R2 + BROWSER LIVE PASS` (`Spec 020`: PDF `20` chunks max `596` tokens, DOCX `16` chunks)** |
| `T3` | Gemini chính, OpenAI dự phòng `768d` + cô lập `embedding_model` cấm trộn không gian vector | `Spec 020` (`V10`) | **Gemini Live + Vector Isolation + OpenAI HTTP Wire Contract `PASS`** *(Cloud OpenAI `BLOCKED-ON-OPENAI-API-KEY`)* |
| `T4` | Đồng bộ bậc thang timeout `FE > BE > AI` theo từng nghiệp vụ | `Spec 019` (Upload `75s>60s`) + `Spec 020` (Case Gen `90s>65s>45s` [attempt `38s`], Challenge `40s>30s>22s`) | Upload: **`MERGED` (`fa78101`)** · Case Gen/Challenge: **`QG2-R2 + BROWSER LIVE PASS` (`Spec 020`)** |
| `T5` | AI sinh Case (Branching & Review Study) bắt buộc bám nguồn tài liệu hợp lệ | `RCV-01` (Branching) + `Spec 020` (Review Study) | Branching: `MERGED` · Review Study: **`QG2-R2 + BROWSER LIVE PASS` (`Spec 020`, chờ `QG4/Merge`)** |
| `T6` | Dọn 4 bảng V1 legacy rỗng & thêm `UNIQUE` index `lecturer_feedback` an toàn | `Spec 019` (`V9`) | **`MERGED ON DEVELOP` (`PR #114` -> `fa78101`, `QG7 PASS`)** |
| `T7` | Chuẩn hóa font `Plus Jakarta Sans` + `Inter` xuyên suốt Web & Figma (`FIG-01`) | `Spec 026` (`BLOCK 05`) | `PENDING SPEC 026` |
| `T8` | Giữ Light Theme Navy `#2A4E7F` / Sky `#00A5F5`, gỡ icon Dark Mode còn sót | Toàn dự án + `Spec 026` | Đang thực thi nghiêm ngặt |
| `T9` | Chuẩn hóa CI checks fail-closed (`PG16 + MinIO + L10N --release`) & bật Required Checks | Workflows: `Spec 019` · Ruleset `25134486`: `Spec 027` cùng PO | Workflows: **`MERGED & 4/4 GREEN ON GITHUB ACTIONS` (`PR #114` -> `fa78101`)** · Ruleset: `PENDING PO ACTION` |
| `T10` | Chọn model AI theo nghiệp vụ & tách `retrieval_document` / `retrieval_query` | `Spec 020` (`BLOCK 02`) | **`QG2-R2 + BROWSER LIVE PASS` (`Spec 020`, chờ `QG4/Merge`)** |
| `Q1, Q2` | Rà soát toàn bộ 105 Jira issues, `JR-01` 11 tasks & chuẩn hóa `statusCategory` của `review` | Cuốn chiếu từng Block → chốt ở `Spec 027` | Đã lập bảng đối chiếu đủ 105 issues; cập nhật cuốn chiếu sau mỗi `QG7` |
| `Q3` | Xử lý đóng/lưu trữ an toàn `PR #102, #103, #111` và nhánh thành viên (sau khi bundle) | `Spec 019` (port xong `#103`) → `Spec 027` (đóng & lưu trữ) | Bundle đã tạo ở `SLICE-00`; port `#103` đạt `QG2/QG3 PASS` ở `Spec 019` |
| `Q4` | Hợp nhất về duy nhất 1 repo làm việc `D:/CAPSTONE_2026/EduBranch-AI` trên ổ `D:` | `SLICE-00` (gỡ 11 worktrees sạch) → `BLOCK 05 / Spec 027` (gỡ nốt sau tích hợp) | Giai đoạn 1 xong (`SLICE-00`); giữ nguyên 2 workspace đang dùng cho tới `BLOCK 05` |
| `Q5` | `docs/C1SE_65-EduBranch-AI-Proposal_V1.2.docx` (`a85279c6...`) là bản gốc chuẩn chính thức | Toàn dự án (`SLICE-00`) | **`COMPLETED`** |
| `Q6` | Giữ `THT154 <thangth.23ns@vku.udn.vn>` (`f6436a8`) ở trạng thái `UNKNOWN` tới khi xác minh | `SLICE-00` → `Spec 027` | Đang giữ đúng `UNKNOWN` |
| `Q7` | Khôi phục đăng nhập Figma MCP khi đối chiếu / cập nhật thiết kế các màn hình UI | Trước cổng UI của `Spec 020..026` | `BLOCKED ON FIGMA AUTH` *(Cần PO đăng nhập lại plugin Figma khi sang `Spec 020`)* |
| `Q8` | Mở Release PR `develop → main`, gắn tag Release & triển khai Pilot cho Mentor | `BLOCK 06` (`Spec 027`) | `PENDING BLOCK 06` |
| `Q9` | Đồng bộ `DOCUMENTATION-HANDOFF.md` (`06/12`) & toàn bộ `README`, SRS, SAD, ERD, Links | `SLICE-00` (bản `06/12` xong) → `BLOCK 05 / 06` (bản cuối kỳ) | Bản `06/12` @ `33d9aea` đạt **`QG2 PASS`** (`F-05` đã đính chính sạch) |

---

## Phần C — Toàn bộ 38 Findings Kiểm toán Gốc + 3 Findings Mới ở `QG3` (Đối chiếu Đúng Mã ID Thực tế)

> **Lưu ý kiểm chứng số lượng ID thực tế**: Báo cáo Kiểm toán `06/12/2026` gom một số cặp mã cùng dòng bảng nhưng tổng cộng gồm các mã định danh cụ thể sau đây (đã tách từng mã riêng để không sót bất kỳ chi tiết nào):

### C.1. Nhóm Đã Hợp nhất Trên `develop` (`fa78101`, `PR #114`, `Spec 019` `QG7 PASS`)
1. **`BE-A01` (`High`)**: SQL Cartesian fan-out trên Bàn học Sinh viên `07.2` (`course.service.ts:348`, `Q19-1 → B`) — **`MERGED ON DEVELOP` (`fa78101`) + `QG7 BROWSER PASS`**.
2. **`BE-A03` (`High`)**: `FileInterceptor` `limits.fileSize` (`50 MB` biên chính xác `F-01`), chữ ký `%PDF-`/`PK\x03\x04` (`Q19-2 → A`), `ParseUUIDPipe` 5 routes, timeout `60s` + chống ghi đè `StaleIngestionError` (`F-07`) — **`MERGED ON DEVELOP` (`fa78101`) + `QG7 BROWSER PASS`**.
3. **`BE-A04` (`High`)**: Cô lập `ai-service` nội mạng Docker mặc định + `docker-compose.dev.yml` (`Q19-3 → A`), tham số hóa network/volume bảo toàn `casetree-ai_postgres_data` (`F-06`), chặn secret `changeme*` ở `production` (`F-03`), `hmac.compare_digest` — **`MERGED ON DEVELOP` (`fa78101`)**.
4. **`BE-A05` (`High`)**: Fail-closed PostgreSQL check trên cả `9/9` tệp `*.integration.e2e-spec.ts` (`require-postgres.ts`) — **`MERGED ON DEVELOP` (`fa78101`)**.
5. **`BE-A06` (`Medium`)**: Chống giả mạo `X-Forwarded-For` bằng `TrustedProxyResolver` hop-0 + khóa `email` (`F-02`) — **`MERGED ON DEVELOP` (`fa78101`)**.
6. **`BE-A08` (`Medium`)**: Migration giao dịch an toàn `V9` gỡ 4 bảng V1 legacy rỗng + 2 `UNIQUE` partial indexes trên `lecturer_feedback` + xóa bản sao `infrastructure/postgres/migrations/` — **`MERGED ON DEVELOP` (`fa78101`)**.
7. **`BE-A09` *(phần build/lint/deps)***: Khôi phục `npm run lint` (`eslint`), `dist/main.js` (`Rule B1`), gỡ `@nestjs/swagger` & `@nestjs/throttler` — **`MERGED ON DEVELOP` (`fa78101`)** *(phần khóa `PUT /reasoning/:id` sau `reflection` nằm ở `Spec 024`)*.
8. **`GH-02` (`High`)**: Port chọn lọc sạch `EBA-114` (tìm kiếm nhãn `VI/EN` trên Admin Logs `10.9`) & `EBA-115` (`MigrationRunner` `PoolClient` error listener) từ PR `#103`, không chạm `Terminal A` — **`MERGED ON DEVELOP` (`fa78101`) + `QG7 BROWSER PASS`**.
9. **`GH-06` (`Medium`)**: Cập nhật cả 4 tệp `.github/workflows/*.yml` (`pgvector:pg16`, `cgr.dev/chainguard/minio`, skip-ban fail-closed `F-04`, `l10n-approval-check --release`) — **`MERGED & 4/4 GREEN ON GITHUB ACTIONS` (`PR #114` -> `fa78101`)**.
10. **`AI-A04` (`Medium`)**: Sửa `test_live_flow2.py` & `test_live_flow1.py` (`F-04`) đọc host/port động, chạy thật PG16+MinIO không skip và tách `QA_LIVE=1` cho LLM thật — **`MERGED ON DEVELOP` (`fa78101`)**.
11. **`DOC-02`, `DOC-07`, `GH-05`, `GH-08`**: Hoàn thành trong `SLICE-00` (`DOCUMENTATION-HANDOFF.md` đính chính sạch `F-05`, chốt Proposal `a85279c6...`, sao lưu `git bundle` + zip worktrees trên ổ `D:`, giữ `THT154 = UNKNOWN`) — **`MERGED ON DEVELOP` (`fa78101`)**.

### C.2. Nhóm Findings Đang Mở / Chờ Tích hợp — Phân Bổ Đích Danh Vào `BLOCK 02` → `BLOCK 06` (`0` Mục Bị Bỏ Sót)
| Mã Finding | Mức độ | Tóm tắt Nội dung Cần Xử lý Dứt điểm | Block / Spec Đích |
|---|---|---|---|
| **`AI-A01`** | `High` | **`[MERGED ON DEVELOP — 72bee84, QG7 PASS]`** Đã sửa `OpenAIProvider`: truyền `dimensions=768`, xử lý `json_mode` → `response_format={"type":"json_object"}`, cô lập `embedding_model` trên `document_chunks` + unit/PG16 tests *(Cloud OpenAI `BLOCKED-ON-OPENAI-API-KEY`)* | `BLOCK 02` · `Spec 020` |
| **`AI-A02`** | `High` | **`[MERGED ON DEVELOP — 72bee84, QG7 PASS]`** Nâng bậc thang timeout sinh Case (`FE 90s > BE 65s > AI 45s` [attempt `38s`], Challenge `40s > 30s > 22s`) & bảng `case_generation_requests` khử trùng bền vững qua khởi động lại | `BLOCK 02` · `Spec 020` |
| **`AI-A03`** | `Medium` | **`[MERGED ON DEVELOP — 72bee84, QG7 PASS]`** Đồng nhất cấu hình chunking theo token (`tiktoken`, `600/100` tokens) giữa code, Compose và `.env.example` (`DEC-03`) | `BLOCK 02` · `Spec 020` |
| **`AI-A06`** | `Medium` | **`[MERGED ON DEVELOP — 72bee84, QG7 PASS]`** Tách `task_type="retrieval_query"` khi truy vấn Gemini, đưa parse PDF/DOCX đồng bộ sang `asyncio.to_thread` & dùng `asyncpg.Pool` | `BLOCK 02` · `Spec 020` |
| **`AI-A07`** | `Low` | **`[MERGED ON DEVELOP — 72bee84, QG7 PASS]`** Đã xóa `DebateAssistantException` (thuật ngữ cấm), thư mục rỗng `ai-service/app/evaluation/` và 6 gói Python dư thừa | `BLOCK 02` · `Spec 020` |
| **`BE-A07`** | `Medium` | **`[QG2-R2 + QG3 PASS — Chờ PO L10N/QG4/Merge]`** Đã triển khai đầy đủ Backend cho Google/MS OAuth, Forgot/Reset Password qua email, `rememberMe` TTL & Admin xác minh `LECTURER` | `BLOCK 03` · `Spec 021` |
| **`FE-A02`** | `Medium` | **`[QG2-R2 + QG3 PASS — Chờ PO L10N/QG4/Merge]`** Lưu thật `student_code` & `department` trên `RegisterPage` + dịch 29 Khoa sang EN (`A5` / `D-04`) | `BLOCK 03` · `Spec 021` |
| **`RUN-06` (`+ UI-ADM-01`)** | `Low` | **`[QG2-R2 + QG3 PASS — Chờ PO L10N/QG4/Merge]`** Chưa đăng nhập truy cập `/admin/*` **và khi bấm Đăng xuất từ `/admin/*`** chuyển hướng chính xác về `/admin/login` (`PrivateRoute.tsx` & Admin shell logout) | `BLOCK 03` · `Spec 021` |
| **`UI-MAT-01`** *(Mới QG3)* | `Low` | **`[QG2 + QG3 PASS — Chờ PO L10N/QG4/Merge]`** Đã sửa thông báo phụ trên modal tải tài liệu khi HTTP `400` (hiển thị đúng lỗi định dạng/chữ ký/dung lượng thay vì *"lỗi kết nối"*), kiểm chứng trực tiếp trên Chrome | `BLOCK 03` · `Spec 022` |
| **`FE-A04` & `RUN-04`** | `Medium` | **`[QG2-R3 + QG3-R2 PASS — Chờ PO L10N/QG4/Merge]`** Bổ sung nút lùi `REVIEWED → DRAFT` trên `CaseGovernanceBar.tsx` và `aria-label` cho nút icon trên màn sửa cây `03.4` | `BLOCK 04` · `Spec 023` |
| **`BE-A02`** | `High` | **`[QG2-R2 + QG3-R2 PASS — Chờ PO L10N/QG4/Merge]`** Trả `lecturerFeedback` của `Branching Study` về cho Sinh viên và hiển thị đầy đủ trên `JourneyReviewPage` (`05.4`), `StudentAttemptsHistoryPage` (`05.9`) & `ReflectionPage` (`05.8`) (`C5`) | `BLOCK 04` · `Spec 024` |
| **`UI-DC-01`** *(Mới QG3 Supplement)* | `Low` | **`[QG2-R2 + QG3-R2 PASS — Chờ PO L10N/QG4/Merge]`** Trả kèm `courseName` trong `GET /api/v1/cases/:id` cho Case `PUBLISHED`, loại bỏ `100%` request phụ `GET /courses/:id` (`0` dòng `403` trên Console) | `BLOCK 04` · `Spec 024` |
| **`UI-CR-01`** *(Mới QG3 `Spec 020` — `OPEN`)* | `Low` | **`[OPEN]`** Thẻ cột phải *"Đoạn nguồn được trích"* trên màn `03.4` / `03.7` hiện hiển thị chưa có dữ liệu do `GET /cases/:id` chưa lưu/trả danh sách `source_chunk_ids` sau khi sinh; bổ sung ở `Spec 026` | `BLOCK 05` · `Spec 026` |
| **`BE-A09` *(logic)*** | `Low` | **`[QG2-R2 + QG3-R2 PASS — Chờ PO L10N/QG4/Merge]`** Khóa cập nhật `PUT /reasoning/:id` & `PUT /branching-attempts/:id/reasoning` (`409`) sau khi `reflection_status = 'SUBMITTED'` | `BLOCK 04` · `Spec 024` |
| **`AI-A05`** | `Low` | **`[QG2-R2 + QG3-R2 PASS — Chờ PO L10N/QG4/Merge]`** Đã làm giàu ngữ cảnh có cấu trúc câu hỏi phản biện trong khung Controlled Renderer Zero-Grading | `BLOCK 04` · `Spec 024` |
| **`R05-FA-M01`** | `Medium` | **`[QG2-R2 + QG3-R2 PASS — Chờ PO L10N/QG4/Merge]`** Khôi phục focus bàn phím tất định sau lỗi mạng trên màn chấm nhận xét `04.2b` | `BLOCK 04` · `Spec 024` |
| **`FE-A03` / `RUN-02`** | `Medium` | **`[QG2 + QG3 PASS — Chờ PO L10N/QG4/Merge]`** Đã sửa `R16` trên `AdminUsersPage` (`10.3`): cập nhật tức thời `0ms` thẻ KPI *"Tài khoản bị khóa"* ngay sau khi khóa/mở khóa người dùng | `BLOCK 04` · `Spec 025` |
| **`FE-A01`** | `High` | Sửa 3 class màu không tồn tại trong Tailwind v4 (`bg-danger-bg`, `text-danger-text`, `bg-error-surface` → `bg-error-bg text-error-text`) trên `ReviewStudyPage` & `ProfileEditPage` | `BLOCK 05` · `Spec 026` |
| **`FE-A05` & `RUN-01`** | `Medium` | Khắc phục tràn ngang `458px` trên `LandingPage` ở mobile `390px`; bọc `ErrorBoundary` toàn cục + thêm route `/500` (`01.7`) + thêm `tsx` devDep | `BLOCK 05` · `Spec 026` |
| **`UI-SD-01`** *(Mới QG3 — `OPEN`)* | `Medium` | **`[OPEN]`** Dịch huy hiệu `"Lượt làm #N"` sang khóa i18n trên `StudentDashboardPage` (`07.2` `EN`); chỉ đóng sau khi sửa và kiểm chứng trên trình duyệt thật | `BLOCK 05` · `Spec 026` |
| **`UI-SD-02`** *(Mới QG3 — `OPEN`)* | `Medium` | **`[OPEN]`** Co giãn lưới thẻ KPI trên `StudentDashboardPage` (`07.2`) ở `EN 1024px` để không tràn viền thẻ (`+14..19px`, cùng xác minh `RUN-03`); chỉ đóng sau khi sửa và kiểm chứng trên trình duyệt thật | `BLOCK 05` · `Spec 026` |
| **`RUN-05`** | `Low` | Sửa nhãn `"AI-assisted"` trên màn VI (`05.4`, `06.2`), thay từ cấm `"Simulation"` trên Landing EN, sửa số ít `"1 steps"`, đồng bộ `document.title` theo `VI/EN` | `BLOCK 05` · `Spec 026` |
| **`FE-A06`** | `Low` | Xóa đúng 3 file mã chết `0` imports (`caseStudyStore.ts`, `pages/StatisticsPage.tsx`, `pages/student/ReviewFeedbackPage.tsx`) và dọn `30 STALE` L10N keys | `BLOCK 05` · `Spec 026` |
| **`FIG-01..06`** | `Medium` | Chuẩn hóa font `Plus Jakarta Sans` + `Inter` trên Web & Figma (`FIG-01`), gỡ icon Dark Mode & copy cũ trên Figma (`FIG-03`), cập nhật `MVP-FIGMA-REGISTER.md` (`FIG-04`) & bộ PNG Visual QA + màn Student (`FIG-02`), kết nối lại Figma (`FIG-06`) | `BLOCK 05` · `Spec 026` *(đối chiếu từng màn ngay từ `Spec 020..025`)* |
| **`DOC-01, 03..06`** | `High/Med` | Sửa script chụp ảnh `edubranch-lang` & `/history` (`DOC-01`), sửa 129 link thoát/gãy (`DOC-03`), đồng bộ `PROJECT_OVERVIEW.md`, `README.md`, `DATA-FLOW.md`, `REASONING-CHALLENGE-SUPPORT.md`, `FEATURE-COURSE-AND-MATERIALS.md`, `REQUIREMENT-TRACEABILITY.md`, `specs/001..018` (`DOC-04..06`) | `BLOCK 05` · `Spec 026 / 027` |
| **`JR-01..07`** | `High/Med` | Chuẩn hóa toàn bộ 105 Jira issues: xử lý 11 task `JR-01`, tách mã `DEC-06A/B` (`JR-02`), đối chiếu lệch tên `EBA-5..7` (`JR-03`), đổi `statusCategory` của `review` (`JR-04`), cập nhật `JIRA-KEY-MAP.md` (`JR-05`) & sổ Known Issues (`JR-06`) | `BLOCK 05` · `Spec 027` |
| **`GH-01, 03, 04, 07, 09`** | `Medium/Low` | Cùng PO bật Required Checks trên Ruleset `25134486` (`GH-01`), đóng/lưu trữ `PR #102, #103, #111` (`GH-03`), mở Release PR `develop → main` (`GH-04`), giữ nguyên lịch sử Git & ghi nhận kiểm toán (`GH-07, 09`) | `BLOCK 05 & 06` · `Spec 027` |

---

## Phần D — Quản lý Sai lệch Task Thành viên (`105` Canonical Jira Issues `EBA-1..106`)

1. **11 Task Frontend bị bấm `Done` sớm không qua QG7 (`JR-01`)**:
   - `EBA-95` (`FE-031` Admin Dashboard): Đang thiếu biểu đồ hoạt động → hoàn thiện thật tại `Spec 025` rồi nghiệm thu `QG7`.
   - `EBA-92` (`FE-028` Student Desk): Đã vá xong lỗi Backend `BE-A01` ở `Spec 019`; còn sửa 2 chi tiết UI `EN 1024px` (`UI-SD-01/02`) ở `Spec 026` rồi ghi biên bản `QG7`.
   - `EBA-94` (`FE-030` Profile): Vá lỗi token `bg-error-surface` (`FE-A01`) ở `Spec 026` rồi ghi biên bản `QG7`.
   - `EBA-56, 57, 58, 59, 60, 61` (`FE-012..017` Branching Flows): Hoàn thiện `C1..C5` & `BE-A02` ở `Spec 024`, sửa `"AI-assisted"` ở `Spec 026` rồi ghi biên bản `QG7` đầy đủ.
   - `EBA-65` (`FE-021` Challenge UI) & `EBA-93` (`FE-029` Rubric UI — ghi đúng đóng góp Hướng Nguyễn): Đã có bằng chứng live đạt chuẩn, bổ sung comment truy vết `QG7` ở `BLOCK 05`.
2. **39 Issues đang ở `review` (`23`), `In Progress` (`15`), `To Do` (`1` — `EBA-83`)**:
   - Được ánh xạ khép kín 100% vào `Spec 019` → `Spec 027` (chi tiết từng issue tại `EDUBRANCH-CROSS-REFERENCE-MATRIX.md §2`) và chỉ chuyển `Done` sau khi vượt qua `QG7` thực tế trên `develop`.

---

## Phần E — Điều kiện Kiểm thử Live & Nghiệm thu Vận hành Chưa Đóng (`Open Verification Items`)

- **`5` Backend `QA_LIVE=1` Suites (`43` tests — `OPEN`)**: `feedback-stats.live.spec.ts`, `ingestion-pipeline-integration.spec.ts`, `material-storage-security.spec.ts`, `material-upload.spec.ts`, `reasoning-access.live.spec.ts` → giữ nguyên trạng thái **`OPEN`**, thực thi và đóng tại `BLOCK 05 / BLOCK 06`.
- **`3` AI Service `QA_LIVE=1` LLM Tests (`OPEN`)**: `test_live_qa015.py` (x2) & `test_live_flow2.py::test_full_flow2_generation_and_lifecycle` (x1, gồm chỉnh vector seed giả lập `[0.05]*768` ghi nhận ở `F-QG2-09`) → giữ nguyên trạng thái **`OPEN`**, sửa trong allowlist và chạy đóng tại `BLOCK 05 / BLOCK 06` (`Spec 026 / 027`).
- **`QA-016` (`EBA-81`)**: Chiến dịch đo tải kết hợp luồng AI thật sau khi hoàn tất `Spec 020..025` → `BLOCK 06`.
- **`QA-018` (`EBA-83`)**: Kiểm toán trợ năng toàn diện WCAG 2.1 AA & đa trình duyệt → `BLOCK 05 / 06`.
- **`QA-017` (`EBA-82`)**: Team Testing & UAT với giảng viên/sinh viên thật → `BLOCK 06` *(cấm tự đóng khi chưa có người thật tham gia)*.
- **`QA-019` (`EBA-84`) & `QA-024` (`EBA-106`)**: Clean-room install, diễn tập backup/restore DB, khôi phục Docker chính `localhost:5173`, User Guide hoàn chỉnh & Pilot Release online cho Mentor → `BLOCK 05 & 06`.
