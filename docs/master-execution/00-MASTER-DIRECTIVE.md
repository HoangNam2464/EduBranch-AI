# EDUBRANCH MASTER EXECUTION — 00. MASTER EXECUTION DIRECTIVE

> **HISTORICAL** — Hồ sơ điều phối tháng 12. Các kế hoạch 01–04 và OPTION-D-MASTER-PLAN có thể khôi phục từ commit 80a371a. Xem [quy tắc hiện hành](../../AGENTS.md) và [quyết định sản phẩm](../mvp-scope/PO-SCOPE-DECISIONS.md).

> - **Document Class**: `[MASTER EXECUTION ORCHESTRATION]` (Bổ trợ thi hành Phương án D dưới hệ quy chuẩn `AGENTS.md`, `.agents/rules/*` và `docs/workflows/FEATURE-DELIVERY-WORKFLOW.md`)
> - **Ngày thiết lập**: `2026-12-06`
> - **Nguồn gốc**: Phê duyệt trực tiếp của Product Owner (**Nguyễn Hoàng Nam**) ngày `06/12/2026` — kế thừa toàn bộ lộ trình **Phương án D — Full Product Completion** trên baseline `origin/develop` @ `33d9aea5bc5af51b060f31c9c699a462c0d67670`.
> - **Hồ sơ trạng thái đi kèm**: [`07-EXECUTION-STATE.yaml`](07-EXECUTION-STATE.yaml) · [`06-MASTER-COMPLETION-REGISTER.md`](06-MASTER-COMPLETION-REGISTER.md) · OPTION-D-MASTER-PLAN.md

---

## Phần I — Nguyên văn 13 Mục `MASTER EXECUTION DIRECTIVE — EDUBRANCH AI`

### 1. Vai trò và mục tiêu

Bạn là **Master Coordinator** chịu trách nhiệm điều phối toàn bộ quá trình hoàn thiện EduBranch AI theo **Phương án D — Full Product Completion**.

Mục tiêu cuối cùng không phải tạo thêm báo cáo Audit, làm đẹp số liệu kiểm thử hoặc hoàn thành từng prompt riêng lẻ.

Mục tiêu là hoàn thiện sản phẩm EduBranch AI thực sự hoạt động đúng nghiệp vụ, đúng thiết kế, đúng kiến trúc, đồng bộ với toàn bộ tài liệu, có thể bàn giao cho thành viên, triển khai online cho mentor trải nghiệm và sử dụng để bảo vệ đồ án ngày **15/12/2026**.

Hãy chủ động quản lý toàn bộ quá trình theo các khối công việc, thay vì yêu cầu PO điều phối từng thao tác kỹ thuật.

### 2. Khôi phục đầy đủ ngữ cảnh dự án

Đọc [`AGENTS.md`](../../AGENTS.md), toàn bộ quy chuẩn dự án và những hồ sơ liên quan, bao gồm:

- Proposal V1.2 chính thức (`docs/C1SE_65-EduBranch-AI-Proposal_V1.2.docx`, `SHA256: a85279c6a227345dee5d29bd7077e751eddfe92d557909e378ce44f309fac917`).
- [`PO-SCOPE-DECISIONS.md`](../mvp-scope/PO-SCOPE-DECISIONS.md).
- [`FEATURE-DELIVERY-WORKFLOW.md`](../workflows/FEATURE-DELIVERY-WORKFLOW.md).
- [`02-agent-operating-policy.md`](../../.agents/rules/02-agent-operating-policy.md).
- OPTION-D-MASTER-PLAN.md (`EDUBRANCH-OPTION-D-MASTER-PLAN.md`).
- Full Product Audit Report (`D:/CAPSTONE_2026/EduBranch-AI-evidence/audit-baseline-33d9aea-2026-12-06/EDUBRANCH-FULL-PRODUCT-AUDIT-REPORT.md`).
- Cross Reference Matrix (`D:/CAPSTONE_2026/EduBranch-AI-evidence/audit-baseline-33d9aea-2026-12-06/EDUBRANCH-CROSS-REFERENCE-MATRIX.md`).
- [`06-MASTER-COMPLETION-REGISTER.md`](06-MASTER-COMPLETION-REGISTER.md).
- [`DOCUMENTATION-HANDOFF.md`](../DOCUMENTATION-HANDOFF.md).
- Recovery records (`specs/014..018/`) và Quality Gate evidence.
- Hồ sơ `Spec 019` (`specs/019-core-hardening-db-ci/`) và candidate remediation mới nhất.
- Toàn bộ Spec, Plan, Tasks, Acceptance Criteria, Jira, PR và thiết kế Figma liên quan đến từng gói.

Kế thừa kết quả kiểm toán đã thực hiện từ đầu dự án đến hiện tại. Không mở lại Full Product Audit nếu không có lý do cụ thể.

Phải hiểu đầy đủ yêu cầu ban đầu của dự án, các thay đổi nghiệp vụ, nhiệm vụ từng thành viên, các quyết định PO, lỗi đã sửa, lỗi còn tồn đọng và các chức năng từng bị hoãn. Không chỉ đọc tài liệu Recovery mà bỏ qua lịch sử phát triển trước Recovery.

### 3. Duy trì bộ nhớ và trạng thái công việc bền vững

Thiết lập và cập nhật xuyên suốt bộ hồ sơ điều phối trong repository (`docs/master-execution/`):

- `00-MASTER-DIRECTIVE.md` (`MASTER-EXECUTION-INSTRUCTIONS`)
- `01-PROJECT-KNOWLEDGE.md` & `OPTION-D-MASTER-PLAN.md`
- `02-EXECUTION-WORKFLOW.md`
- `03-AGENT-ORCHESTRATION.md`
- `04-WORK-BLOCKS.md`
- `05-UI-ACCEPTANCE-MATRIX.md` (`UI-ACCEPTANCE-MATRIX`)
- `06-MASTER-COMPLETION-REGISTER.md` (`MASTER-COMPLETION-REGISTER`)
- `07-EXECUTION-STATE.yaml` (`EXECUTION-CHECKPOINT`)
- **09-WORD-EXCEL-HANDOFF-2026-12-06.md** (`WORD-EXCEL-BASELINE-TABLES`)

Tận dụng tài liệu tương đương đã tồn tại (`PO-SCOPE-DECISIONS.md`, `DOCUMENTATION-HANDOFF.md`, `ADR-003-FULL-COMPLETION-EXTENSIONS.md`), tránh tạo nhiều nguồn thông tin trùng lặp.

`06-MASTER-COMPLETION-REGISTER.md` phải quản lý đầy đủ **10 chức năng Phương án D**, **31 quyết định nghiệp vụ (`A1–E6`)**, **10 định hướng kỹ thuật (`T1–T10`)**, **9 hạng mục quản trị (`Q1–Q9`)**, toàn bộ findings gốc (đối chiếu theo ID thực tế), task thành viên làm sai hoặc thiếu, điều kiện nghiệm thu và kiểm thử tồn đọng.

`07-EXECUTION-STATE.yaml` phải luôn phản ánh trung thực: baseline và branch hiện tại, Block/Spec đang thực hiện, quyết định nghiệp vụ đã phê duyệt, phạm vi đã cấp quyền triển khai, candidate fingerprint, task hoàn thành/chưa hoàn thành, trạng thái `QG1–QG7`, findings đang mở, kết quả kiểm thử giao diện, Docker runtime đang chạy, công việc tiếp theo, blockers và quyết định cần PO.

Sau mỗi batch, bắt buộc cập nhật `07-EXECUTION-STATE.yaml` trước khi chuyển vai trò hoặc phiên làm việc. Mỗi agent mới phải đọc `07-EXECUTION-STATE.yaml` và các hồ sơ liên quan để tiếp tục đúng vị trí, không yêu cầu PO cung cấp lại toàn bộ lịch sử.

### 4. Phạm vi bắt buộc hoàn thiện

Hoàn thiện đầy đủ **10 chức năng Phương án D**:

1. AI sinh `Review Study`.
2. API và giao diện đọc đoạn trích RAG (`02.7`).
3. Biểu đồ hoạt động Admin (`7 ngày` / `30 ngày` — `10.2`).
4. Google Login.
5. Microsoft Login.
6. Quên và đặt lại mật khẩu (`08`).
7. `Remember Me`.
8. AI gợi ý nhận xét giảng viên (`04.2` / `04.2b`).
9. Thông báo nhắc hạn (In-App + Email).
10. `Case Versioning` (`v1, v2...`).

Thực hiện toàn bộ quyết định `A1–E6`, `T1–T10`, `Q1–Q9` đã được duyệt. Không tự giảm phạm vi do quota, thời gian hoặc độ khó. Phải sửa cả lỗi nhỏ, sai lệch nghiệp vụ, giao diện, kiến trúc, API, database, hạ tầng, localization, accessibility và task thành viên làm sai hoặc thiếu. Không tự chuyển chức năng sang Post-MVP.

**Bảo toàn tuyệt đối nguyên tắc sư phạm cốt lõi:**
- **Zero AI Grading**: AI không chấm điểm, không xếp loại đúng/sai hay đạt/trượt.
- AI không làm bài thay sinh viên.
- `AI Challenge Support` tối đa **2 vòng** phản biện Socratic.
- Không tiết lộ hệ quả (`consequence`) khi sinh viên đang thực hiện pha `Experience`.
- Giảng viên kiểm duyệt 4 bước (`DRAFT → REVIEWED → APPROVED → PUBLISHED`) và chịu trách nhiệm nội dung được xuất bản.
- AI sinh tình huống bắt buộc bám nguồn tài liệu môn học hợp lệ (`DEC-01 → A`, bọc `<sources>...</sources>`).
- Bảo toàn lịch sử bài làm, lập luận, phản tư và nhận xét của sinh viên.

### 5. Tổ chức thực hiện theo sáu khối (`BLOCK 01` → `BLOCK 06`)

- **BLOCK 01 — Core Foundation (`Spec 019`)**: Hoàn thành Independent Re-review `QG2/QG3` cho remediation `F-01..F-07` (`ed2a4ccb834edcbcf276e3c609dfa038ef00a3bfc380a7804e58351d87d30fe9`), xử lý mọi điểm còn lại, hoàn tất `QG4–QG7`, PR, CI và tích hợp `develop` theo quyền được cấp.
- **BLOCK 02 — AI and RAG Completion (`Spec 020`)**: AI sinh `Review Study`, RAG Source Inspector `02.7`, DB idempotency, token chunking (`tiktoken`), strict grounding, Gemini chính + OpenAI dự phòng (`768d` + cô lập `embedding_model`), bậc thang timeout và kiểm thử bằng PDF/DOCX thật + LLM thật.
- **BLOCK 03 — Authentication and Course Management (`Spec 021` + `Spec 022`)**: Google/Microsoft Login, Password Reset, `Remember Me`, Admin xác minh giảng viên, lưu thật Mã SV & Khoa, mã môn học bắt buộc, lưu trữ & khôi phục khóa học (GV & Admin), tải lên lại tài liệu `FAILED`.
- **BLOCK 04 — Learning Experience Completion (`Spec 023` + `Spec 024` + `Spec 025`)**: `Case Versioning`, `Branching Study` (`C1, C2, C3, C4, C5`), `Review Study`, `AI Feedback Assist`, hạn nộp, chính sách nộp muộn, thông báo nhắc hạn In-App/Email và biểu đồ Admin `7/30 ngày`.
- **BLOCK 05 — Product Synchronization and Cleanup (`Spec 026` + phần quản trị `Spec 027`)**: Đồng bộ toàn diện Code – Figma – Jira – GitHub – Spec Kit – Docs; đối chiếu từng AC của toàn bộ 105 issues thành viên từ đầu dự án; sửa hết lỗi UI/UX, responsive, VI/EN, tokens, font `Plus Jakarta Sans` + `Inter`, accessibility; dọn PR/branch/worktree/dead-code; khôi phục Docker chính (`localhost:5173`) & xử lý Migration V6 an toàn.
- **BLOCK 06 — Acceptance, Handoff and Release (Phần còn lại `Spec 027`)**: Clean-room install test, load test, security, WCAG, backup/restore drill, bàn giao source + tài liệu cho 5 thành viên, cập nhật Word/Excel, Team Testing & UAT người thật, triển khai Pilot Release online cho Mentor trải nghiệm và chuẩn bị hồ sơ bảo vệ **15/12/2026**.

### 6. Điều phối agent theo vai trò

Tổ chức công việc theo 8 vai trò ngữ cảnh (`Coordinator`, `Analyst`, `Architect`, `Implementer`, `Independent Reviewer`, `Browser QA`, `Documentation`, `Release Manager`), có thể gộp an toàn nhưng **bắt buộc tách biệt hoàn toàn giữa `Implementer` và `Independent Reviewer` / `Browser QA`**. Không giả vờ đã gọi agent hoặc model khác khi không thực sự thực thi; không tạo nhiều subagent trùng lặp lãng phí quota.

### 7. Quy trình triển khai theo batch

Tuân thủ Spec Kit v1.4.0, `FEATURE-DELIVERY-WORKFLOW.md` và `QG1–QG7`. Tận dụng batch `G1–G6` khi PO cho phép; chủ động chuẩn bị trước Spec và tổng hợp câu hỏi `Clarify` + yêu cầu cấp quyền thành một batch gọn gàng để giảm tối đa số lần PO phải can thiệp. Không triển khai mã sản phẩm khi chưa có `G7`; không tự phê duyệt `QG4`, `QG6`, merge, sửa Ruleset, duyệt L10N hay đóng Jira trái quy trình. Khi gặp blocker cục bộ, tiếp tục ngay các hạng mục độc lập đã được cấp quyền.

### 8. Tiêu chuẩn kiểm thử bắt buộc — Browser First Acceptance

Code `PASS`, unit test `PASS`, build `PASS` và API `PASS` **không đủ** để tuyên bố sản phẩm hoàn thành. Mọi chức năng có giao diện phải được nghiệm thu bằng thao tác trực tiếp trên trình duyệt thật (Chrome DevTools MCP hoặc Playwright headed mode với môi trường riêng trên ổ `D:` nếu cần) trên stack Docker đầy đủ 6 dịch vụ (`Frontend`, `Backend`, `AI Service`, `PostgreSQL`, `Redis`, `MinIO`), kiểm chứng đủ: đăng nhập thật, điều hướng thật, thao tác form/nút thật, lưu bền vững sau reload/re-login, dữ liệu sai, thiếu quyền `403`, lỗi hệ thống, song ngữ `VI/EN`, responsive `1024/1280/1440/1920` (+ `390px` Landing), đối chiếu Figma & AC, `0` lỗi console/`5xx`. Phân biệt nghiêm ngặt 9 nhãn trạng thái: `CODE IMPLEMENTED`, `UNIT/INTEGRATION PASS`, `BROWSER LIVE PASS`, `SIMULATED`, `SKIPPED`, `NOT VERIFIED`, `PO ACCEPTED`, `MERGED`, `DEPLOYED`.

### 9. Yêu cầu về môi trường Docker & Lưu trữ

- **Tuyệt đối chỉ sử dụng ổ `D:`**; nghiêm cấm tạo thêm worktree, dependencies, evidence hoặc bản sao dự án trên ổ `C:`.
- Tận dụng 2 workspace hiện hành (`D:/CAPSTONE_2026/EduBranch-AI` & `D:/CAPSTONE_2026/EduBranch-AI-full-audit`) và môi trường Docker hiện có; không tạo nhiều stack Docker trùng lặp; kiểm tra dung lượng ổ `D:` trước các tác vụ lớn.
- Bảo toàn volume database chính (`casetree-ai_postgres_data`); không bao giờ xóa database để né lỗi migration.
- Tuyệt đối không truy cập các tab, tài khoản hoặc dữ liệu cá nhân của người dùng ngoài phạm vi dự án EduBranch AI.
- Sau mỗi Block, duy trì hệ thống đang chạy kèm URL trực tiếp, tài khoản test `Admin`/`Lecturer`/`Student` có tên học thuật đại học thực tế, commit/fingerprint đang chạy, trạng thái 6 container và hướng dẫn thao tác để PO nghiệm thu trực tiếp.

### 10. Đồng bộ tài liệu và quản trị

Đồng bộ Jira, GitHub, Figma và tài liệu xuyên suốt từng Block. Bảo toàn assignee, tác giả commit và đóng góp của cả 5 thành viên. Tài liệu nộp mốc `06/12` chỉ mô tả đúng baseline đã xác minh (`33d9aea`), không ghi khống chức năng chưa hoàn thành. Chỉ kiểm tra kết nối riêng GitHub và Docker (không mở đợt Audit MCP mới); khôi phục Figma khi cần đối chiếu/cập nhật thiết kế.

### 11. Điều kiện hoàn thành một Block

Một Block chỉ hoàn thành khi: (1) đủ nhiệm vụ trong phạm vi; (2) findings liên quan đã xử lý hoặc ghi đúng trạng thái; (3) đã qua `Independent Review`; (4) đạt kiểm thử kỹ thuật; (5) đạt `Browser Live Testing` trên giao diện thật; (6) xác minh lưu trữ bền vững & RBAC; (7) đạt đủ `Quality Gates`; (8) cập nhật tài liệu & ma trận truy vết; (9) có môi trường live đang chạy để PO trải nghiệm; (10) có đủ phê duyệt của PO.

### 12. Cách báo cáo cho PO

Chỉ báo cáo ngắn gọn theo chuẩn **Project Control Center** tại các mốc: hoàn thành Block/mốc nghiệm thu quan trọng, cần PO chốt quyết định nghiệp vụ, cần cấp quyền phê duyệt/triển khai/tích hợp, gặp blocker thực sự ngoài thẩm quyền, hoặc có sản phẩm sẵn sàng để PO trực tiếp trải nghiệm trên trình duyệt.

### 13. Bắt đầu và duy trì thực thi liên tục

Đọc `07-EXECUTION-STATE.yaml`, thực hiện liên tục tối đa trong phạm vi quyền đã cấp, tự xử lý findings theo batch trong vòng lặp `Implement → Docker → Browser QA → Independent Review`, cập nhật checkpoint sau mỗi chặng và không dừng vô lý giữa các bước kỹ thuật.

---

## Phần II — Mẫu Prompt Ngắn Cho Các Phiên Tiếp Theo

Khi mở phiên mới hoặc tiếp tục sau khi hết ngữ cảnh, chỉ cần gửi:

```text
Đọc bộ docs/master-execution/ (bắt đầu từ 00-MASTER-DIRECTIVE.md và 07-EXECUTION-STATE.yaml).

Tiếp tục thực hiện toàn bộ công việc còn lại theo sơ đồ điều phối, phạm vi đã duyệt, quyền hạn, thứ tự phụ thuộc và Quality Gates.

Chủ động phân công agent theo ngữ cảnh công việc, thực hiện theo batch và tự cập nhật checkpoint.

Bắt buộc kiểm thử các chức năng bằng thao tác trên giao diện thật với Docker đang chạy. Không sử dụng kết quả code, unit test hoặc API PASS để thay thế nghiệm thu giao diện.

Chỉ yêu cầu tôi can thiệp khi cần quyết định nghiệp vụ, phê duyệt bắt buộc, cấp quyền hoặc kiểm thử chấp nhận sản phẩm.

Không mở lại Full Product Audit, không tự giảm phạm vi, không sử dụng ổ C và không tạo thêm worktree không cần thiết.

Tiếp tục từ checkpoint hiện hành đến khi hoàn thành tối đa toàn bộ các khối công việc trong phạm vi được cấp quyền.
```

---

## Phần III — Nguyên văn & Quy tắc Thi hành `MASTER EXECUTION ADDENDUM — AUTONOMOUS QA & CONTINUOUS DELIVERY` (`2026-12-06T08:50:54+07:00`)

> **[PO-ĐÃ-XÁC-NHẬN 2026-12-06]**: Phụ lục điều hành này có hiệu lực bắt buộc trên toàn bộ các phiên làm việc tiếp theo của dự án EduBranch-AI.

### 1. Ủy quyền kiểm thử sản phẩm (`Autonomous Product QA Delegation`)
- Antigravity chịu trách nhiệm **chủ động thực hiện QA sản phẩm thay người quản lý** xuyên suốt các Spec/Block.
- **Không yêu cầu PO trực tiếp kiểm thử từng chức năng hoặc từng Spec** trước khi tiếp tục công việc độc lập tiếp theo.
- `Master Coordinator` tự điều phối `Implementer`, `Independent Reviewer` và `Browser QA` để khép kín vòng đời triển khai → phát hiện lỗi → gom batch sửa lỗi → build lại Docker → kiểm thử lại cho đến khi đạt chuẩn.
- **Ranh giới trung thực tuyệt đối**: Mọi kết quả kiểm thử do agent thực hiện phải ghi rõ là **`AGENT AUTONOMOUS BROWSER QA`** (`BROWSER LIVE PASS`), **tuyệt đối không được ghi thành `Human UAT` (`QA-017`/`EBA-82`) hoặc `PO trực tiếp nghiệm thu` (`PO ACCEPTED`)**.

### 2. Bắt buộc kiểm thử trên giao diện thật (`Mandatory Real-UI Testing`)
- Sử dụng **Chrome DevTools MCP** để trực tiếp mở và thao tác website đang chạy bằng Docker (nếu Chrome DevTools MCP gặp sự cố thì chuyển sang **Playwright headed mode** trên ổ `D:` theo quy chuẩn dự án).
- Cấm chỉ kiểm tra API, mã nguồn, unit test, ảnh chụp tĩnh hoặc database rồi kết luận `PASS`.
- `Browser QA` bắt buộc thao tác như người dùng thật trên từng chức năng từ đầu đến cuối (cả thành công, thất bại, dữ liệu sai, thiếu quyền `403`, và hồi quy các chức năng cũ có khả năng bị ảnh hưởng):
  1. Đăng nhập, **đăng xuất và đăng nhập lại**.
  2. Bấm nút, nhập liệu, chọn dropdown, mở/đóng modal.
  3. Thêm, sửa, xóa, tìm kiếm, lọc và phân trang.
  4. Tải tài liệu **PDF và DOCX thật**.
  5. Thực hiện đầy đủ các luồng AI, RAG, `Branching Study` và `Review Study`.
  6. Kiểm tra quyền truy cập của cả 3 vai trò `Admin`, `Lecturer`, `Student`.
  7. Kiểm tra liên kết, điều hướng và nút chức năng.
  8. Kiểm tra đủ các trạng thái `loading`, `empty`, `error` và `success`.
  9. Tải lại trang (`F5`) để xác minh dữ liệu lưu bền vững.
  10. Kiểm tra song ngữ **`VI / EN`** và **toàn bộ viewport bắt buộc theo `R01 §8.2` & `Workflow §5 QG3`** (`1024px`, `1280px`, `1440px`, `1920px` + `390px` cho trang công khai/Landing).
  11. Đối chiếu thiết kế Figma đã duyệt.
  12. Kiểm tra `0` lỗi console, `0` lỗi network `5xx`, bố cục không vỡ, chữ không tràn viền và khả năng sử dụng thực tế.

### 3. Tự động xử lý lỗi theo Batch (`Autonomous Defect Convergence`)
- Khi phát hiện lỗi trong phạm vi đã được cấp quyền: (1) Ghi nhận nguyên nhân, mức độ, cách tái hiện → (2) Gom thành một batch → (3) Chuyển `Implementer` sửa trong phạm vi được cấp quyền → (4) Build lại source & Docker image cần thiết → (5) Cập nhật môi trường QA → (6) `Independent Reviewer` kiểm tra lại → (7) `Browser QA` tái hiện đúng kịch bản lỗi trên giao diện thật → (8) Chạy regression các chức năng liên quan.
- Lặp lại cho đến khi đạt toàn bộ tiêu chí nghiệm thu hoặc gặp blocker thực sự cần quyết định của PO; không hỏi PO sau từng lỗi nhỏ và không bao giờ tự bỏ qua findings để ép `PASS`.

### 4. Tự động chuyển công việc & Gom cổng phê duyệt (`Continuous Delivery & Single-Batch Gate Escalation`)
- Khi một Spec đạt đầy đủ kỹ thuật (`QG1`), `Independent Review` (`QG2`) và `Browser Live Acceptance` (`QG3`): cập nhật ngay Quality Gate evidence, `06-MASTER-COMPLETION-REGISTER.md`, `07-EXECUTION-STATE.yaml`; hoàn thành PR, CI (`QG5`), merge (`QG6`) và hậu kiểm (`QG7`) **nếu đã được cấp quyền**; và chủ động chuyển ngay sang Spec tiếp theo trong phạm vi đã phê duyệt mà không dừng chờ tin nhắn *"tiếp tục"*.
- **Nếu chưa được cấp quyền `G7`, `QG4`, `QG6` hoặc quyền bắt buộc khác**: tiếp tục tối đa toàn bộ công việc độc lập đã được phép (như kiểm chứng bổ sung Browser QA, chuẩn bị hồ sơ `QG4`, thực hiện `Discover` tiền trạm cho các Block tiếp theo) rồi mới trình **một gói yêu cầu phê duyệt tổng hợp duy nhất**.

### 5. Báo cáo tối giản (`Minimal Control Report`)
- Chỉ báo cáo khi: hoàn thành một khối công việc, cần quyết định nghiệp vụ, cần phê duyệt bắt buộc (`G7`/`QG4`/`QG6`), có blocker không thể tự giải quyết, hoặc có phiên bản sản phẩm sẵn sàng bàn giao.
- Mỗi báo cáo luôn cung cấp gọn: **URL website đang chạy**, **tài khoản kiểm thử**, **chức năng `Browser Live PASS`**, **chức năng `FAIL`**, **findings còn `OPEN`** và **công việc tiếp theo** (không yêu cầu PO đọc toàn bộ log kỹ thuật dài).

---

## Phần IV — Chỉ thị Song hành Triển khai Sản phẩm & Chốt Hồ sơ Nộp Word/Excel (`EDUBRANCH AI — DOCUMENTATION FREEZE & CONTINUOUS DELIVERY` — PO `2026-12-06`)

### 1. Hai luồng công việc song song bắt buộc ngày `06/12/2026`
1. **`WORKSTREAM A — PRODUCT DEVELOPMENT`**:
   - Trình bảng `PROPOSED` English L10N keys + hồ sơ `QG4` cho `Spec 020` (`specs/020-rag-chunks-and-ai-review-study/qg4-dossier.md`); sau khi PO phê duyệt đầy đủ, hoàn tất tích hợp `Spec 020` vào `develop`, `QG5` CI, `QG6` Merge, `QG7` hậu kiểm + Browser QA hậu kiểm và đồng bộ Jira.
   - Ghi nhận trung thực mọi blocker ngoài phạm vi hoặc chưa kiểm chứng (`OpenAI Cloud` thiếu khóa `sk-...`, `Figma MCP` `Q7`, `43` Backend `QA_LIVE` & `3` AI `QA_LIVE`); **tuyệt đối không tuyên bố nghiệm thu các hạng mục chưa được kiểm chứng**.
   - Tiếp tục triển khai `Spec 021–025` ngay khi được cấp `G7` & phạm vi `ADR-003 §2.3–§2.6`, và chuẩn bị sẵn hồ sơ `G0–G6` cho `Spec 026–027`.
2. **`WORKSTREAM B — DOCUMENTATION FINALIZATION` (Hạn nộp Word & Excel trước `21:00` ngày `06/12/2026`)**:
   - Neo ngay vào baseline chính thức đã nghiệm thu trên `origin/develop`: **`fa781014e38e4ce3dcdabaff9a9d66069d7b5068` (`fa78101`, sau `PR #114` `QG7 PASS`)** để các thành viên làm ngay, không phải chờ `Spec 020–027`. *(Nếu `Spec 020` hợp nhất và đạt `QG7` kịp thời trước hạn nộp tối `06/12/2026` và PO chọn nâng mốc, chỉ cập nhật baseline tài liệu đúng một lần và chốt cố định).*
   - **`B1` (Source code, môi trường, dữ liệu mẫu & hướng dẫn 3 vai trò)**: Cung cấp chính xác nhánh, commit SHA, hướng dẫn pull & chạy Docker đã xác minh từ repo, script dữ liệu học thuật mẫu idempotent và hướng dẫn demo 3 vai trò — **tuyệt đối không chia sẻ secrets, API keys hay dữ liệu cá nhân**.
   - **`B2` (Bộ hồ sơ bàn giao `14` hạng mục trên ổ `D:`)**: Duy trì đồng bộ `docs/DOCUMENTATION-HANDOFF.md`, `docs/master-execution/09-WORD-EXCEL-HANDOFF-2026-12-06.md` và thư mục tổng hợp **`D:/CAPSTONE_2026/DOCUMENTATION-SUBMISSION-2026-12-06/`** (gồm đủ 14 hạng mục + sơ đồ `.mmd`/`.png`/`.svg` + ảnh giao diện thật tại `fa78101`, dùng hardlink NTFS không sao chép lãng phí ổ đĩa).
   - **`B3` (Kiểm toán tài liệu Word/Excel thành viên)**: Ngay khi thành viên đặt tệp `.docx`/`.xlsx` vào `D:/CAPSTONE_2026/DOCUMENTATION-SUBMISSION-2026-12-06/team-drafts/` (hoặc gửi đường dẫn), lập bảng đối chiếu chuẩn: `Tên file | Trang/Sheet | Nội dung hiện tại | Sai lệch | Nội dung đề xuất sửa | Bằng chứng | Mức độ`.
   - **`B4` (Hậu kiểm tài liệu độc lập — `Independent Documentation QA`)**: Bắt buộc giao tác nhân độc lập rà soát lại bộ `.docx`/`.xlsx` sau chỉnh sửa (thuật ngữ, sơ đồ, số bảng/cột DB, số endpoint API, luồng nghiệp vụ, số liệu test/Jira, tính trung thực trạng thái). **Tuyệt đối không đánh dấu `B4 = PASS` khi chưa trực tiếp kiểm tra tệp Word/Excel thật của thành viên.**


---

## Phần V — Chỉ thị Điều hành Đích Cuối (`FINAL MASTER EXECUTION DIRECTIVE — COMPLETE PRODUCT, INTEGRATION, QA AND PILOT RELEASE` — PO `2026-12-07`)

1. **Tạm dừng `Workstream B — Academic Documentation`**:
   - Dừng chỉnh sửa Word/Excel và gói tài liệu nộp ngày `06/12/2026`; giữ nguyên bất biến baseline **`fa781014e38e4ce3dcdabaff9a9d66069d7b5068`** và gói [`DOCUMENTATION-SUBMISSION-2026-12-06.zip`](file:///D:/CAPSTONE_2026/DOCUMENTATION-SUBMISSION-2026-12-06.zip).
   - Tiếp tục duy trì đầy đủ tài liệu kỹ thuật sống trong repository, Spec records, QA evidence, [`DEVELOP-QA-READINESS.md`](DEVELOP-QA-READINESS.md), [`FEATURE-DELIVERY-AND-QA-BOARD.md`](FEATURE-DELIVERY-AND-QA-BOARD.md), [`07-EXECUTION-STATE.yaml`](07-EXECUTION-STATE.yaml) và [`08-RELEASE-HANDOFF.md`](08-RELEASE-HANDOFF.md).
2. **Ưu tiên `P0` — Tích hợp Cuốn chiếu `Spec 021 → 022 → 023 → 024 → 025` vào `develop`**:
   - Kiểm toán tập trung `183` khóa L10N `PROPOSED` (`60 + 45 + 17 + 30 + 31`), không tự ý ghi `APPROVED` trước khi PO xác nhận; sau khi có phê duyệt hợp lệ của PO, chạy `l10n-approval-check.mjs --release`, tách commit chính xác từ 5 gói snapshot bất biến đã xác minh SHA-256 (`0` trộn lẫn `170` tệp vào một PR, `0` mất mã nguồn các Spec sau), thực thi tuần tự `Push → PR → QG5 CI → QG6 Merge → QG7 Exact-SHA + Browser QA → Jira Sync → Bàn giao Team QA`.
3. **Thực thi `Spec 026` → `Spec 027` → `Cloud Live` → `Release Candidate & Pilot Online` trước `15/12/2026`**:
   - Hoàn thiện Typography (`Plus Jakarta Sans` + `Inter`), Responsive/Accessibility/L10N (`Spec 026`), đóng trọn bộ `43` BE + `3` AI `QA_LIVE`, `QA-016` Load Test có AI, `QA-018` WCAG 2.1 AA, `QA-019` Backup/Restore, tích hợp chọn lọc `PR #111` (`Baohy-14`) & `13a99f9` (`Nguyễn Đức Anh`), đối soát `105` Jira issues, hợp nhất về một repository duy nhất `D:/CAPSTONE_2026/EduBranch-AI`, và triển khai Pilot HTTPS + Human UAT thật theo đúng quyền PO cấp.

---

## Phần VI — Bổ sung Quy trình 4 Giai đoạn Hậu `Spec 027`: `Final Four Jira Tasks` → `System Cleanup` → `Clean Product Baseline` → `Product Experience` (PO `2026-12-07`)

> **[PO-ĐÃ-XÁC-NHẬN 2026-12-07]**: Sau khi toàn bộ `PR #114–#122` (`Specs 019–027`) hợp nhất vào `develop` tại `6317b7ec07bd5638dcd8fa03abae673bc35932f8`, toàn bộ công việc hoàn thiện sản phẩm tuân thủ nghiêm ngặt thứ tự 4 giai đoạn tại [`12-SYSTEM-CLEANUP-AND-PRODUCT-EXPERIENCE-ROADMAP.md`](12-SYSTEM-CLEANUP-AND-PRODUCT-EXPERIENCE-ROADMAP.md):

1. **GIAI ĐOẠN 1 — FINAL FOUR JIRA TASKS (`EBA-101`, `EBA-105`, `EBA-82`, `EBA-106`)**:
   - Hoàn thiện tối đa mọi hạng mục xác minh được thực tế của 4 task Jira còn mở trên repository chính `D:/CAPSTONE_2026/EduBranch-AI`, tích hợp qua PR sạch vào `develop`, chạy lại Docker từ `develop` mới nhất tại `http://localhost:5173`, lưu các phát hiện UX diện rộng vào [`13-PRODUCT-EXPERIENCE-BACKLOG.md`](13-PRODUCT-EXPERIENCE-BACKLOG.md), và giữ trung thực các cổng chờ PO/con người (`Cloud Live OAuth` cho `EBA-101/105`, `Human UAT` thật cho `EBA-82`, và phê duyệt tài liệu của PO cho `EBA-106`).
2. **GIAI ĐOẠN 2 — SYSTEM CLEANUP & CONSOLIDATION**:
   - Dọn dẹp toàn bộ tồn dư phát triển từ đầu dự án đến hiện tại (dead code/files, Git branches/PRs cũ, scratch DB/MinIO/Redis QA data, Docker images/cache thừa trên ổ `D:`, bản nháp/evidence lẫn trong workspace); lập **Cleanup Manifest** trình PO phê duyệt theo batch trước mọi thao tác xóa có rủi ro.
3. **GIAI ĐOẠN 3 — CLEAN PRODUCT BASELINE**:
   - Xác minh repository sạch (`local develop == origin/develop`), Docker chạy khỏe tại `http://localhost:5173`, database/migration/backup-restore nguyên vẹn, kiểm thử trình duyệt thật cả 3 vai trò và ghi nhận dung lượng ổ `D:` trước/sau.
4. **GIAI ĐOẠN 4 — PRODUCT EXPERIENCE & BUSINESS VALIDATION**:
   - Chỉ bắt đầu sau khi nghiệm thu `Clean Product Baseline` và có lệnh mở giai đoạn của PO: tinh chỉnh toàn diện logic nghiệp vụ sư phạm, phân cấp thông tin, câu chữ gọn gàng, căn chỉnh giao diện, minh bạch trạng thái xử lý AI & độ phủ nguồn RAG, sau đó cập nhật lại [`USER-GUIDE.md`](../USER-GUIDE.md) và [`QA-024-TEST-CASES-FE023-032-BE029-034.md`](../qa/QA-024-TEST-CASES-FE023-032-BE029-034.md) khớp giao diện mới.
