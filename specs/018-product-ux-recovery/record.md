# Feature Record: RCV-05 — Product UI/UX Recovery

## 1. Baseline và Discover

- [DỮ-KIỆN 04/12/2026] Repository HoangNam2464/EduBranch-AI, base `ef5ca793813f10dea2041c472ff4b0819638803d`, tree `38abde7eb4890f06c535c398a989ef592c2fc442`, khớp remote `develop` lúc bắt đầu. PR #112 là mốc bàn giao. Nhánh local `feature/product-ux-recovery` mở từ worktree Discover sạch. [PR #112](https://github.com/HoangNam2464/EduBranch-AI/pull/112)
- [DỮ-KIỆN] Discover dùng Figma MCP read-only và Playwright Chrome với backend thật, DB/Redis/MinIO QA cô lập. 239 ảnh Chrome gồm 182 ảnh tái sử dụng, bốn ảnh Figma đối chiếu và manifest ở checkpoint ngoài Git. R04-QG3-M02/M03, R18, History, Editor, Statistics, Sidebar và ngôn ngữ có bằng chứng trước sửa. RCV-04 QG7 PASS WITH CONDITIONS theo ledger, các điều kiện live chưa xác minh giữ nguyên.
- [DỮ-KIỆN] Checkpoint ngoài Git `EduBranch-AI-recovery-audit/docs/recovery/RCV05-G0-DISCOVER.md`, ledger `RCV04-QG7-LEDGER.md`, evidence `rcv05-evidence/2026-12-04-g0/evidence-index.json` trong workspace Recovery. Bằng chứng mới 04.2b là probe gateway cô lập khi lập spec, đi cùng [đối chiếu hợp đồng](contracts/existing-feedback.md).
- [DỮ-KIỆN] Parent package là RCV-05 theo giao việc PO. Jira riêng UNKNOWN. Truy vết bên dưới dựa trên Master/Group/Jira hiện có và spec đã duyệt. Nguồn trạng thái là Discover live Jira ngày 04/12, đây là dữ kiện tra cứu tại thời điểm đọc.

| Cụm | Master Task / Group / Jira | Nguồn và trạng thái |
| --- | --- | --- |
| Feedback, Review Study và Challenge | EBA-414 / FE-019 / EBA-63 · EBA-413 / FE-018 / EBA-62 · EBA-415 / FE-020 / EBA-64 · EBA-431 / QA-015 / EBA-80 · EBA-424 / BE-026 / EBA-73 | EBA-62/63/64/80 Done tại Discover. EBA-73 theo Jira map. [Spec 002](../002-feedback-stats-api/spec.md) · [Spec 017](../017-review-study-challenge/spec.md) |
| Branching, History và Reflection | EBA-407 / FE-012 / EBA-56 · EBA-409 / FE-014 / EBA-58 · EBA-411 / FE-016 / EBA-60 · EBA-412 / FE-017 / EBA-61 · EBA-429 / QA-013 / EBA-78 | EBA-56 In Progress, EBA-58/60/61/78 Done tại Discover. [Spec 015](../015-enrollment-access-qa/spec.md) · [Spec 016](../016-explicit-terminal-consistency/spec.md) |
| AI Studio, Editor và Statistics | EBA-305 / FE-007 / EBA-35 · EBA-307 / FE-009 / EBA-37 · EBA-309 / FE-011 / EBA-39 · EBA-417 / FE-022 / EBA-66 · EBA-426 / BE-028 / EBA-75 | EBA-35 In Progress, EBA-37/39 review, EBA-75 Done tại Discover. EBA-66 theo Jira map. [Danh mục nguồn](../../docs/04_JIRA/JIRA-KEY-MAP.md) |
| Shell, copy và Admin regression | FE-025 / EBA-88 · FE-032 / EBA-96 · EBA-104 / FE-002 / EBA-4 | EBA-88/96/4 review tại Discover. EBA-96 giữ R16. [R01](../../.agents/rules/01-ui-design-standards.md) |

## 2. G0 Approval — PO Nguyễn Hoàng Nam · 04/12/2026

> # RCV-05 — G0 APPROVAL
>
> PO Nguyễn Hoàng Nam phê duyệt G0 cho RCV-05 theo kết quả Discover.
>
> Phê duyệt M02, R18, các phần đồng bộ R04-DESIGN, M03, History, Editor, Statistics, Sidebar, VI/EN, accessibility và các cải tiến User Journey đã đề xuất.
>
> Đưa việc khôi phục luồng chi tiết Lecturer 04.2b vào phạm vi. Nếu cần thay đổi API hoặc nghiệp vụ ngoài quyền hạn hiện hành, trình PO quyết định.
>
> Chuyển Auth Recovery/OAuth và API đoạn trích tài liệu sang RCV-06, giữ nguyên trạng thái và yêu cầu đánh giá trước Pilot Release.
>
> RCV-05 không chỉ sửa findings mà còn nâng cấp chất lượng UI/UX tổng thể: visual hierarchy, design consistency, interaction, user journey và bản sắc sản phẩm.
>
> Chủ động áp dụng các pattern phù hợp từ Studyield và Lucian UX/UI, sử dụng Design System hiện hành. Đề xuất cải tiến Figma khi thiết kế hiện tại chưa tối ưu.
>
> Ưu tiên chất lượng thực tế, tránh redesign không cần thiết, bảo toàn nghiệp vụ đã nghiệm thu.
>
> Tiếp tục Spec Kit từ G1 đến G6 theo workflow. Chuẩn bị phương án thiết kế, Acceptance Criteria, phạm vi file, task và kế hoạch verification để PO phê duyệt theo các gate.
>
> Tự lựa chọn giải pháp chuyên môn, chỉ hỏi PO khi có quyết định nghiệp vụ hoặc mở rộng phạm vi thực sự cần thiết.
>
> Chưa triển khai product code trước G7.

## 3. Gate log

[PO-ĐÃ-XÁC-NHẬN] G0 và G1–G6 đã được PO duyệt. Phê duyệt batch ở §6 gồm thiết kế 04.2b, sidebar màn hẹp và các đầu ra Spec 018. PO phê duyệt quyền triển khai và chỉnh các frame đã trình tại G7, ghi ở §8.

| Gate | Trạng thái | Hồ sơ |
| --- | --- | --- |
| G0 | **PO APPROVED** 04/12/2026 | §2 |
| G1 | **PO APPROVED** 04/12/2026 | [Spec](spec.md) · [Kiểm tra cấu trúc yêu cầu](checklists/requirements.md) |
| G2 | **PO APPROVED** 04/12/2026 | [Clarifications](spec.md#clarifications) · [Ranh giới 04.2b](contracts/existing-feedback.md) |
| G3 | **PO APPROVED** 04/12/2026 | [Plan](plan.md) · [Phương án thiết kế](design.md) · [Research](research.md) · [Data model](data-model.md) · [Verification](quickstart.md) |
| G4 | **PO APPROVED** 04/12/2026 | [UX, quyền và L10N](checklists/pilot-ux.md) |
| G5 | **PO APPROVED** 04/12/2026 | [Tasks](tasks.md) |
| G6 | **PO APPROVED** 04/12/2026 | [Kết quả Analyze](#4-analyze-và-bằng-chứng) |
| G7 | **PO APPROVED** 04/12/2026 | [Phạm vi triển khai và Figma](#7-phạm-vi-trình-g7) · [Plan](plan.md) · [Tasks](tasks.md) |

## 4. Analyze và bằng chứng

**[DỮ-KIỆN] Analyze read-only trên hồ sơ và baseline, ngày 04/12/2026.** `.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks` nhận đúng spec 018. Kiểm tra truy vết ở draft cuối cho thấy 12/12 FR có AC và task, 12 AC có ca kiểm, 4 tiêu chí thành công, 20 task, 9 nhóm verification. Các link local hợp lệ và task không nêu source path ngoài Plan. Hai đường dẫn source mới trong Plan là tùy chọn theo task G7: composer dùng chung và suite 04.2b. Các checklist G1/G4 khi Analyze giữ ô chưa đánh dấu. Phê duyệt của PO được ghi nguyên văn ở §6.

| ID | Mức | Đối chiếu hoặc điều kiện |
| --- | --- | --- |
| G6-01 | Đã xử lý trong draft | 04.2b dùng quyền chính thức từ E3 và binding E7/Case Detail. Bỏ dữ liệu/response cũ khi đổi bài hoặc tài khoản, và xử lý E6 201/409/refresh failure theo đúng target. Điều kiện này có trong T011/T012 và V06. |
| G6-02 | Đã xử lý trong draft | M02 chỉ đổi copy banner hiện hành. Preserve kiểm early skip, cap hai vòng và back theo mode. AC-05/T009/V04 nêu rõ thời điểm render banner/footer. |
| G6-03 | PO đã duyệt biến thể G3 | 04.2b gửi một nhận xét định tính tối đa 3.000 ký tự và giữ bộ lọc khi quay lại. Lưu nháp, điều hướng bài trước/sau và transcript Lecturer nằm ngoài variant. Quyết định canonical riêng vẫn mở. |
| G6-04 | PO đã duyệt sidebar hẹp tại G3 | Phương án theo R01/P0 đã được PO xác nhận. Font toàn cục giữ UNRESOLVED và ngoài phạm vi file. |
| G6-05 | Theo dõi | Parent Jira riêng UNKNOWN. Trace theo EBA hiện hữu giữ từ Discover; không có chuyển trạng thái hoặc Jira assignment mới. |

[DỮ-KIỆN] Hai lượt nghiên cứu chỉ đọc dành cho hợp đồng Feedback và UX đã được đối chiếu với source trên cùng worktree. Không phát hiện Critical/High chưa xử lý trong phạm vi tài liệu hiện tại. PO đã phê duyệt G6 theo §6. Coverage tài liệu và GET probe gateway của baseline chỉ là bằng chứng cho hồ sơ. QG sản phẩm của RCV-05 chưa chạy.

## 5. Bàn giao RCV-06 và điều kiện Pilot

- [PO-ĐÃ-XÁC-NHẬN] Auth Recovery/OAuth và API đọc đoạn trích chuyển sang RCV-06. Password recovery có UI và chưa có luồng gửi/reset thực trong Discover. OAuth chưa xác minh, phụ thuộc BE-034 và PSD-09 chi tiết. BE-PROP-1 giữ OPEN vì thiếu API đọc đoạn trích. Cả ba vẫn cần đánh giá trước Pilot. Các trạng thái của `BE-PROP-1`, PSD-09 chi tiết, tiêu chí ownership/chunks và cập nhật registry phải qua đúng thẩm quyền.
- [DỮ-KIỆN] QA_LIVE, model readiness, DEC-02/DEC-03, R16/FE-032 và các điều kiện Pilot từ ledger giữ trạng thái gốc. Browser Discover là bằng chứng trước thay đổi. Kết quả candidate G7 ghi tại §9 và §10.

## 6. Phê duyệt G1–G6 — PO Nguyễn Hoàng Nam · 04/12/2026

> # RCV-05 — G1–G6 APPROVAL
>
> PO Nguyễn Hoàng Nam phê duyệt G1–G6 của Spec 018 theo hồ sơ đã trình, gồm 12 yêu cầu, 12 Acceptance Criteria, 20 task và 9 nhóm verification.
>
> Phê duyệt biến thể Figma 04.2b theo nghiệp vụ hiện hành: nhận xét định tính tối đa 3.000 ký tự, gửi một lần và giữ bộ lọc khi quay lại hàng đợi.
>
> Phê duyệt phương án sidebar ở màn hình hẹp và các đề xuất thiết kế trong design.md.
>
> Lưu nháp nhận xét và quyền Lecturer đọc transcript Challenge nằm ngoài phạm vi RCV-05. Không mở rộng API hoặc quyền truy cập.
>
> Bảo toàn các mục đã chuyển sang RCV-06 và các điều kiện chưa xác minh.
>
> Ghi nhận phê duyệt, hoàn thiện hồ sơ và trình phạm vi triển khai cuối cùng tại G7.
>
> Chú trọng chất lượng thiết kế thực tế, tính nhất quán, User Journey và các UX pattern phù hợp từ Studyield và Lucian.
>
> Chưa triển khai trước khi PO phê duyệt G7 riêng.

## 7. Phạm vi trình G7

**[DỮ-KIỆN] Phạm vi đã trình, được duyệt tại §8.** Triển khai Spec 018 trên worktree `EduBranch-AI-rcv05-discover`, nhánh local `feature/product-ux-recovery`, HEAD `ef5ca793813f10dea2041c472ff4b0819638803d`. Khi lập gói, HEAD và `origin/develop` khớp remote. Phạm vi là **T001–T020**, **FR-001–012 / AC-01–12**, **V01–V09**. QG5–QG7 thuộc các bước sau khi đáp ứng điều kiện của workflow. [Task và thứ tự phụ thuộc](tasks.md) · [Workflow §5](../../docs/workflows/FEATURE-DELIVERY-WORKFLOW.md#5-quality-gates)

| Kết quả cần giao | Tasks | Tệp dự kiến và giới hạn |
| --- | --- | --- |
| Phục hồi hành trình Branching và History | T005–T007 | Nhóm A trong Plan. Intro 05.1 có CTA Journey Review trong vùng đọc ở 1024 px. Nhóm phương án dùng được bằng bàn phím, lựa chọn chưa ghi cho đến khi thực hiện thao tác xác nhận hiện hành. History/legend và số đếm đúng, retry giữ lượt cũ. |
| Review Study và Dedicated Challenge | T008–T009 | Nhóm B. 06.2/06.3 nêu đúng trạng thái, phản hồi và hành động tiếp theo. M02 sửa nghĩa chấm điểm ở EN, banner/footer hoàn tất vẫn chỉ hiện sau vòng 2. Giữ back đúng mode, giới hạn vòng, ownership và bỏ qua sớm. |
| AI Studio, Editor và Statistics | T010/T013 | Nhóm C/E. Manual Draft C và CTA thiếu nguồn, icon/nhãn Editor, cách đọc dữ liệu ở Statistics. Tôn trọng DEC-01, kiểm tra Terminal A và lifecycle theo baseline. |
| Khôi phục 04.2b | T004/T011/T012 | Nhóm D. Entry từ queue và URL hiện hữu đều hoạt động, dữ liệu từ E3/E7/Case Detail. E6 ghi một lần, tối đa 3.000 ký tự. Đối chiếu đúng bài và principal khi đổi màn hoặc nhận kết quả muộn. Quay lại giữ bộ lọc. |
| Sidebar, biểu mẫu, Inspector và VI/EN | T003/T014–T016 | Nhóm F/L. Sidebar màn hẹp theo phương án đã duyệt. Cải thiện nhãn, focus và phản hồi lỗi của đăng ký, bản địa hóa lỗi Inspector với trạng thái hiện có. Kiểm đủ hai ngôn ngữ và hồi quy shell ba role. |
| Chuẩn bị dữ liệu, Figma, nghiệm thu | T001–T002/T017–T020 | Nhóm H/V và chỉ tài liệu Spec 018. Dùng fixture QA thật, 4 viewport desktop × VI/EN, kiểm phím và lỗi có thể phục hồi. QG1 của implementer và QG2/QG3 của reviewer độc lập. QG4 phụ thuộc duyệt copy EN. |

**[ĐỀ-XUẤT] Danh sách file để PO duyệt ở G7** là 31 đường dẫn cụ thể trong [Plan · Source Code](plan.md#source-code-repository-root), gồm hai đường dẫn chỉ tạo khi cần theo T012. `frontend/src/pages/feedback/components/SubmissionFeedbackForm.tsx` dùng khi cần chia sẻ composer. `frontend/tests/e2e/lecturer-feedback-detail.spec.ts` dùng khi suite hiện hữu chưa phủ hồi quy cần thiết. Thêm file ngoài danh sách hoặc thay owner registry cần trình lại phạm vi. Một implementer thực hiện theo workflow. Reviewer QG2/QG3 độc lập với implementer.

### Quyền chỉnh Figma trình cùng G7

**[PO-ĐÃ-XÁC-NHẬN]** PO đã duyệt phương án thiết kế G3, gồm biến thể 04.2b và sidebar màn hẹp. **[ĐỀ-XUẤT]** Xin quyền ghi cụ thể cho T002 ở file `6CtSgJPKo4jCIbB7WwCaWw`, page Screens `483:9634`, sử dụng component và token hiện hành từ Design System `445:239`. Trong G7, PO có thể duyệt ghi cùng phạm vi frontend hoặc tách quyền ghi Figma ra riêng. [Thiết kế đã duyệt](design.md)

| Figma đích | Thay đổi đề nghị cấp quyền |
| --- | --- |
| 07.6 `483:16515` | Đồng bộ state Manual Draft C, trường tiêu đề và bước tiếp theo. |
| 06.2 `483:13135` và 06.3 `483:13362` | Đồng bộ CTA feedback/Challenge, thứ tự trạng thái, nội dung, nhận xét và phản tư theo phương án đã duyệt. |
| 04.2b `517:6602` | Đồng bộ biến thể một lần gửi, giới hạn 3.000, Back giữ bộ lọc. Phạm vi dữ liệu theo hợp đồng 04.2b đã duyệt. |
| Dedicated Challenge | Thêm frame/biến thể cho hai learning mode và các state đã duyệt trên cùng page. Ghi ID node mới vào design sau khi tạo. Modal 05.5 `483:12093` và 05.6 `483:12250` giữ HOLD. |
| 05.1 `483:11687`, 05.9 `483:12622` và ví dụ shell trên Screens | Thêm biểu diễn layout ở 1024 px cho CTA/lịch sử và state sidebar hẹp đã duyệt. Giữ tác vụ ghi ở frame/biến thể màn hình, không sửa library hoặc token gốc. |

### Ranh giới đối với quyết định còn mở

| Màn | Phần được trình trong scope và phần chờ quyết định riêng |
| --- | --- |
| 05.2 và 05.4 | Responsive và keyboard tuân theo thao tác hiện hành. PSD-07/08 và OPD-002/D-06 vẫn mở đối với mô hình bố cục, xác nhận và quy tắc lập luận. 05.9/05.10 giữ hành vi retry hiện có khi OPD-004 còn mở. |
| 04.1/04.2b và 00.4 | Phục hồi detail trên route đã có. Canonical route, D-04 và OPD-010 tiếp tục mở. Lưu nháp, nút điều hướng bài trước/sau và transcript Lecturer nằm ngoài biến thể. |
| 00.5/07.1/02.7 | Thay đổi label và lỗi trong scope hiện hữu. OPD-008, ROLE_HOME.LECTURER và C1-F1/C2/C3 giữ nguyên. API đoạn trích, OAuth và Auth Recovery ở RCV-06. |
| Shell và typography | Sidebar hẹp đã có quyết định ở G3. Font toàn cục vẫn UNRESOLVED. Dùng type role và spacing của Design System hiện hành. |

**[PO-ĐÃ-XÁC-NHẬN]** Không mở rộng API hoặc quyền truy cập. Hợp đồng gateway, API, schema, AI-service, dependency/CI, R16/FE-032 và các phạm vi RCV-06 không nằm trong đề nghị G7. UI Inspector trong scope chỉ nói rõ lỗi từ trạng thái đã có. Không thay đổi các điều kiện Pilot đã ghi ledger.

### Tiêu chí chấp nhận gói triển khai

- [ĐỀ-XUẤT] Trace 12/12 AC đến test với candidate SHA hoặc diff hash. Dùng bản ghi trạng thái thật, ảnh before/after và dữ liệu QA cô lập. Test rõ 04.2b chủ khóa/trái quyền, chuyển bài khi đang tải/gửi, gửi một lần, sai ID và quay lại hàng đợi.
- [ĐỀ-XUẤT] Walkthrough ba role theo V09. Student hoàn thành và tìm lại đúng lượt. Lecturer mở đúng bài từ queue rồi gửi phản hồi. Admin tiếp tục tìm, xác nhận và xem log. Dùng 1024/1280/1440/1920 px × VI/EN, thêm ca 1023↔1024 cho Sidebar, 390 px chẩn đoán, kiểm keyboard/focus, lỗi và state có thể xảy ra ở từng màn.
- [ĐỀ-XUẤT] QG1–QG4 theo workflow trước commit/push/PR, reviewer độc lập cho QG2/QG3. EN sửa/thêm giữ PROPOSED tới khi PO duyệt. Capability chưa kiểm thực tế giữ NOT VERIFIED. Trạng thái provider của RCV-04, RCV-06 và điều kiện Pilot không được suy diễn từ fixture UI.
- [DỮ-KIỆN] Tại G7 preparation chỉ chốt tài liệu. Chưa chạy các QG cho candidate, chưa sửa product code, Figma hay Jira. Chờ PO xác nhận riêng quyền triển khai và phạm vi ghi Figma ở trên.

## 8. G7 Approval — PO Nguyễn Hoàng Nam · 04/12/2026

> # RCV-05 — G7 APPROVAL & IMPLEMENTATION
>
> PO Nguyễn Hoàng Nam phê duyệt G7 của Spec 018, cho phép triển khai T001–T020 theo phạm vi 31 đường dẫn trong Plan, bao gồm hai file tùy chọn nếu cần thiết.
>
> Cấp quyền chỉnh sửa Figma đúng các frame và biến thể đã trình tại §7 record.md. Bảo toàn thiết kế ngoài phạm vi, lưu bằng chứng trước/sau và đồng bộ Figma với implementation.
>
> Triển khai toàn bộ phạm vi đã duyệt theo Feature Delivery Workflow và Spec Kit.
>
> Chủ động sử dụng các skill hiện có, Studyield, Lucian UX/UI, Figma MCP và Playwright để đạt chất lượng sản phẩm chuyên nghiệp.
>
> Ưu tiên User Journey, logic tương tác, visual hierarchy, tính nhất quán của Design System và sự hoàn thiện của từng màn hình. Không chỉ sửa lỗi cho đủ Acceptance Criteria.
>
> Tự lựa chọn giải pháp kỹ thuật phù hợp. Bảo toàn nghiệp vụ, phân quyền và các chức năng đã nghiệm thu.
>
> Thực hiện toàn bộ Developer Verification theo Quickstart. Kiểm tra sản phẩm thực tế trên trình duyệt, khắc phục các vấn đề thuộc phạm vi được duyệt.
>
> Lưu checkpoint sau từng nhóm task để có thể tiếp tục nếu hết quota.
>
> Chỉ dừng khi gặp quyết định cần PO phê duyệt hoặc đã đủ điều kiện bàn giao Independent Reviewer.
>
> Không tự nghiệm thu thay reviewer, không tự APPROVE bản dịch EN, không commit/push/merge. Không mở rộng sang RCV-06.

## 9. Checkpoint triển khai

- [DỮ-KIỆN] HEAD và remote develop tại lúc bắt đầu cùng SHA `ef5ca793813f10dea2041c472ff4b0819638803d`. Chỉ có hồ sơ Spec 018 trước khi triển khai. Spec Kit resolve đúng worktree. Checklist yêu cầu 0/11 và checklist pilot UX 0/15 dấu kiểm do người duyệt giữ. Phê duyệt G4 và quyền triển khai G7 đã có tại §6/§8.
- [DỮ-KIỆN] Gói bằng chứng `rcv05-evidence/2026-12-04-g7` gồm danh sách file được ghi, kết quả Developer Verification và nhật ký Figma. QG2/QG3 thuộc Independent Reviewer. T019/T020 chưa thể hoàn thành khi EN chờ PO và có lệnh giữ commit/push/merge.

| Nhóm | Sau khi khôi phục phiên G7 | Bằng chứng và việc đang kiểm |
| --- | --- | --- |
| T001–T004 · Baseline và thiết kế | Dùng lại worktree, baseline, dữ liệu Discover và fixture QA. Đã đối chiếu 31 đường dẫn. | `allowlist.json`, `fixture.local.json` chỉ dùng cục bộ, [hợp đồng detail](contracts/existing-feedback.md), [node và ảnh Figma](design.md#figma-sau-g7). |
| T005–T007 · Branching và History | Candidate có nhóm radio, xác nhận tách riêng, CTA lịch sử co theo vùng chứa và copy số đếm. | `checkpoint-branching.json`. Cập nhật suite QA02 để kiểm Space/Arrow và số request trước/sau xác nhận. |
| T008–T009 · Student Review Study và Challenge | Candidate đưa feedback và CTA đến trước nội dung dài, giữ trạng thái thực và mẫu quan sát M02. | `checkpoint-journeys-studio-shell.json`. Ảnh route fixture đã lưu. RCV04 chạy lại với CTA và route G7. |
| T010 · Studio/Editor | Candidate đặt CTA tạo bản nháp theo mode, dùng trợ giúp tại form và luồng Materials hiện hữu. | `checkpoint-journeys-studio-shell.json`. QA01 chạy qua điều kiện nguồn trước điểm yêu cầu AI upstream. |
| T011–T012 · Lecturer detail | Candidate phục hồi đọc E3/E7/Case Detail và liên kết kết quả ghi theo bài/phiên. | `checkpoint-feedback.json`. Ca E6 lỗi rồi thử lại, E6 đã ghi rồi E7 lỗi tải lại và Student đọc nhận xét qua gateway thật đã chạy. Suite 04.2b dùng fixture cô lập. |
| T013–T016 · Stats, Sidebar, Auth/Inspector và VI/EN | Candidate có trạng thái rail 72 px dưới 1024, nhãn thống kê, form, copy và trạng thái lỗi. | `candidate-copy-keys.json`, checker dev, release, matrix Chrome theo locale. Bản EN sửa/thêm chờ PO. |
| T017–T020 · Verification và handoff | Đã chạy Developer Verification và chốt hồ sơ bàn giao. | Kết quả và điều kiện ở §10. QG2/QG3 dành reviewer độc lập, QG4 chờ bản EN, QG5–QG7 chờ quyền thực thi tương ứng. |

## 10. Developer Verification

[DỮ-KIỆN] Baseline local và `origin/develop` cùng `ef5ca793813f10dea2041c472ff4b0819638803d`. Candidate giữ trong nhánh local `feature/product-ux-recovery`. Bằng chứng ghi ngoài Git tại `D:/CAPSTONE_2026/rcv05-evidence/2026-12-04-g7`. Kiểm scope xác nhận 27/31 đường dẫn sản phẩm và test được dùng, 11 file hồ sơ Spec 018, staging rỗng và không có đường dẫn ngoài phạm vi. [Manifest candidate](../../../rcv05-evidence/2026-12-04-g7/candidate-fingerprint.json) · [Chỉ mục bằng chứng](../../../rcv05-evidence/2026-12-04-g7/evidence-index.json)

| Verification | Kết quả developer và bằng chứng |
| --- | --- |
| QG1 · Frontend và L10N dev | Cài theo lockfile cô lập, lint và build exit 0. Unit frontend **372/372**, test checker L10N **26/26**, checker dev exit 0. Lint có warning React và build có cảnh báo kích thước chunk. Xem `npm-ci.log`, `lint-delivery.log`, `test-delivery.log`, `build-delivery.log`, `l10n-tests.log`, `l10n-final-dev.log`. |
| V01–V02 · Terminal A và History | QA02 **18/18 qua hai vòng và lượt chạy lại riêng**. Một ca VI 1280 ở vòng đã ghi danh timeout trong lúc chạy song song. Lượt chạy lại dùng DB mới và qua. Chrome kiểm radio bằng Space/Arrow, không có POST trước xác nhận, đúng một POST sau CTA, terminal, hệ quả ở Journey Review và giữ hai hàng History. History theo case đạt 8 tổ hợp desktop/locale. Xem `rcv02-ff7704ce`, `rcv02-c2c983f9`, `browser-final.log` và `browser-final`. |
| V03–V04 · Review Study và Challenge | **24/24** qua ba vòng × bốn viewport desktop × VI/EN. Gateway và PostgreSQL thật với AI upstream fixture có kiểm soát. Kiểm khớp status, phản tư thật, pending/lỗi/thử lại, bỏ qua sớm, hoàn tất và Back ở hai mode. `rcv04-cd4c0e77/playwright.log` và `playwright.json`. Live provider tiếp tục theo ledger. |
| V05 · AI Studio và Editor | Manual Draft và vòng đời xuất bản qua suite Review Study/Terminal A. QA01 **8/8** với gateway/PG16 thật và upstream fixture chỉ chấp nhận course và material đã chọn. Lượt tắt upstream tới đúng ranh giới generation trả 502. Chrome kiểm riêng hai nguồn, plural VI/EN và đúng hai ID trong payload. Xem `rcv01-b9d59326`, `rcv01-0f470c24` và `browser-studio-multi`. |
| V06 · Lecturer 04.2b | **5/5** với Lecturer chủ khóa, Lecturer khác và Student. Kiểm direct link/reload, filter Back, URL sai, retry giữ bản nhập, nhận xét đã lưu khi refresh lỗi, E3/E6 trả muộn sau đổi bài, E6 409 đồng thời từ hai tab và đọc đúng nhận xét đã lưu. Gateway thật xác nhận phản hồi nối tới 06.3. Xem `feedback-delivery.log` và `feedback-delivery-artifacts`. |
| V07 · Statistics | Đối chiếu E8 thật, fixture một Student/lượt ở QA02 và một Student làm hai lượt ở browser bổ sung. Chạy course/case filter, hai nhãn nhóm và kiểm width × locale tại 8 tổ hợp. Xem `browser-stats-final`. |
| V08 · 3 role, form và Inspector | QA/RCV03 **27/27**, gồm hồi quy Admin/modal và Student enrollment. Chrome kiểm cả ba role ở 768, 1023, 1024 và drawer 390, Escape và trả focus. Đăng ký Lecturer chọn Khoa khác bằng phím, đổi hai locale, giữ text, nhận 201 với payload hiện hành. Inspector giữ trạng thái FAILED và thông báo giới hạn API. Xem `rcv03-5f4d1776`, `browser-final`, `browser-faculty-final`, `browser-stats-final`. |
| V09 · Walkthrough và visual | Route survey **182 ảnh**, các ảnh bổ sung theo state lưu riêng. 166 ảnh khảo sát desktop không tràn chiều ngang toàn trang, không có pageerror trong quan sát route. Figma có 6 ảnh nguồn và 17 ảnh trạng thái sau G7, các node được ghi trong [design](design.md#figma-sau-g7). |

### Điều kiện bàn giao

- [DỮ-KIỆN] Lệnh `test:visual` hiện tại báo **5 fail, 25 skip**. Cả năm fail ngân sách pixel `00.2/00.3/00.4/00.5/10.1` tái hiện trên checkout sạch của baseline. Hai màn đăng ký có delta nhỏ do LanguageSwitcher đã kiểm trực tiếp. Mismatch candidate/baseline ở 00.4 là 35,74%/35,67%, ở 00.5 là 36,38%/36,30%. Suite tự bỏ qua các frame chưa có ngân sách được duyệt. Bằng chứng browser theo state và Figma mới được lưu để reviewer kiểm QG3. `visual/playwright.json` · `visual-baseline/baseline-public.json`.
- [DỮ-KIỆN] QG4 còn **69 EN chờ PO** và 30 STALE từ baseline. Checker release exit 1. Registry dùng trạng thái PROPOSED cho EN mới hoặc sửa. `l10n-final-release.log` · [Registry](../../docs/l10n/shared-copy-review.md).
- [DỮ-KIỆN] QA01/Challenge upstream có kiểm soát xác minh UI, API và trạng thái dữ liệu theo fixture. Generation/RAG với provider thực và các điều kiện live trước Pilot vẫn theo ledger. Auth Recovery/OAuth và API đọc đoạn trích tiếp tục ở RCV-06. [Ledger](../../../EduBranch-AI-recovery-audit/docs/recovery/RCV04-QG7-LEDGER.md)
- [DỮ-KIỆN] T018 thuộc phiên Independent Reviewer trên đúng manifest. T019 chờ PO duyệt EN. T020 chờ các cổng và quyền Git tiếp theo. Candidate chưa stage, commit, push hoặc merge.

### Điểm vào cho Independent Reviewer

- [DỮ-KIỆN] Đọc [Plan](plan.md), [Tasks](tasks.md) và [Quickstart](quickstart.md), rồi kiểm `git diff --check` và chạy `node scope-check.cjs` từ thư mục bằng chứng nếu cần xác nhận lại hash. Manifest dùng SHA-256 trên byte của mỗi file và hash tổng hợp các dòng `<sha256><hai dấu cách><đường dẫn>` đã sắp xếp.
- [DỮ-KIỆN] Runtime QA dùng Chrome 158.0.8127.89, Playwright 1.64.1, Gateway trên baseline, PostgreSQL/Redis/MinIO cô lập. `run-lane.py` cấp DB theo suite. `seed-feedback-run.cjs` cấp submission mới cho suite 04.2b. `run-visual-baseline.ps1` tạo bản đối chiếu public/auth từ đúng baseline. Thông số runtime ở `runtime.json`. File `*.local.json` chứa tài khoản QA dùng trong máy và nằm ngoài hồ sơ bàn giao Git.
- [DỮ-KIỆN] Dùng [chỉ mục bằng chứng](../../../rcv05-evidence/2026-12-04-g7/evidence-index.json) đến ảnh gốc và ảnh sau. Reviewer đánh giá độc lập chất lượng state, accessibility, hộp thoại, bảng và độ lệch design theo QG3, với budget chính thức và phiếu review hiện hành.


## 11. Remediation theo ủy quyền PO · 05/12/2026

> PO Nguyễn Hoàng Nam ủy quyền xử lý các findings còn mở trong phạm vi Spec 018.
>
> Hoàn thiện toàn bộ findings còn mở, đặc biệt 06.2, 06.3, 04.2b, accessibility và sự đồng bộ Figma.
>
> Chỉnh 10 bản dịch theo PO-VI-EN-REVIEW.md và trình bảng VI/EN cuối cùng để PO duyệt. Không tự đánh dấu APPROVED.
>
> Kiểm chứng trực tiếp trên trình duyệt. Không tự nới visual budget. Tái sử dụng evidence còn hiệu lực, tránh chạy lại các phần không bị ảnh hưởng.
>
> Lưu checkpoint và bàn giao Independent Reviewer khi hoàn thành.
>
> Không commit/push/merge, không mở rộng sang RCV-06.

- [DỮ-KIỆN] Khôi phục đúng worktree `EduBranch-AI-rcv05-discover`, nhánh `feature/product-ux-recovery`, HEAD `ef5ca793813f10dea2041c472ff4b0819638803d`. Fingerprint trước sửa khớp 27 đường dẫn trong allowlist G7 và 11 tệp Spec 018 của Independent Reviewer. [Báo cáo độc lập](../../../rcv05-evidence/2026-12-04-g7-independent/INDEPENDENT-ACCEPTANCE.md) · [Baseline byte hash](../../../rcv05-evidence/2026-12-05-remediation/before-fingerprint.json)
- [DỮ-KIỆN] Remediation M01–M06 và L01 tập trung T005, T008, T011–T012, T014–T015, T017–T019. Truy vết cụ thể, lệnh và kết quả browser trong [checkpoint bàn giao](../../../rcv05-evidence/2026-12-05-remediation/CHECKPOINT.md). Chi tiết node và ảnh trước/sau nằm trong [Design](design.md#đồng-bộ-remediation--05122026).
- [DỮ-KIỆN] [Bảng VI/EN](../../../rcv05-evidence/2026-12-05-remediation/PO-VI-EN-FINAL.md) đọc từ locale gồm 59 mục giữ nguyên, 10 mục cập nhật theo phiếu và 8 mục mới. Dev checker exit 0. Release checker exit 1 với 77 `NOT_APPROVED` và 30 cảnh báo `STALE` kế thừa. T019 chờ PO duyệt nội dung.
- [CHƯA-QUYẾT] QG3 chờ reviewer kiểm lại đúng candidate. Hai phép đo đăng ký và ba phép đo kế thừa còn vượt budget hiện hành. Các màn chưa có budget giữ nguyên trạng thái. QG4 phụ thuộc kết quả visual và PO duyệt EN. Các bài test ngoài delta dùng bằng chứng 04/12 theo phạm vi được ghi trong checkpoint. T018, T019 và T020 tiếp tục mở.

## 12. Final Independent UX Acceptance · 05/12/2026

- [DỮ-KIỆN] PO Nguyễn Hoàng Nam ủy quyền nghiệm thu độc lập sau remediation. Reviewer đối chiếu HEAD `ef5ca793813f10dea2041c472ff4b0819638803d`, SHA-256 sản phẩm/test `6bb5d2db95dc02de48a24179e536c579923cd22a3d03d5321ec164cc1abfefd2`, 27/31 path được phép, index rỗng. Evidence ngày 04/12 giữ cho phần ngoài delta. Nhật ký reviewer, implementer G7 và implementer remediation thuộc các phiên riêng. [Báo cáo và provenance](../../../rcv05-evidence/2026-12-05-final-independent/FINAL-INDEPENDENT-ACCEPTANCE.md) · [Fingerprint đầu review](../../../rcv05-evidence/2026-12-05-final-independent/fingerprint.json)
- [DỮ-KIỆN] **QG2 PASS.** Prerequisite Spec Kit và Analyze 12 FR/12 AC/4 SC/20 task/9 nhóm V hoàn thành, không có Critical/High. Lint/build/unit exit 0/0/0, unit 372/372. Checker test/dev exit 0/0, 26/26 và 0 lỗi dev. V06 5/5, RCV04 8/8 và RCV03 27/27 trên candidate và DB QA. RCV04 sử dụng AI fixture. Lượt RCV03 27/27 đóng điều kiện từ review 04/12, kết quả raw lần trước vẫn được lưu. [Trace](../../../rcv05-evidence/2026-12-05-final-independent/spec-kit-trace.json) · [RCV03](../../../rcv05-evidence/2026-12-05-final-independent/rcv03-1322fdb8/summary.json)
- [DỮ-KIỆN] **QG3 BLOCKED.** M01–M06 và drawer đạt trong phạm vi kiểm tra độc lập. 04.2 hiển thị lựa chọn, kết cục, lập luận và phản tư thật trong inspector. R05-QG3-M07 ghi mất focus kế thừa của inspector trên baseline và candidate. Năm màn tiếp tục vượt budget. 25 màn thiếu budget được đánh giá định tính, có bổ sung trạng thái dữ liệu cho 04.2 và 10.8. 04.2b có PNG cũ khác biến thể live `517:6602`. [Browser](../../../rcv05-evidence/2026-12-05-final-independent/browser-results.json) · [04.2](../../../rcv05-evidence/2026-12-05-final-independent/populated-results.json) · [Visual](../../../rcv05-evidence/2026-12-05-final-independent/visual-five.json)
- [CHƯA-QUYẾT] **QG4 BLOCKED.** Checker release exit 1 với 77 `NOT_APPROVED` và 30 `STALE`. Đối chiếu đủ 77 mục, 59 giữ nguyên, 10 sửa và 8 mới. Reviewer đề nghị PO duyệt toàn bộ phiếu hiện hành. PO quyết định đường xử lý visual và 04.2. Converge chưa hội tụ, T018–T020 còn mở. [Phiếu PO](../../../rcv05-evidence/2026-12-05-remediation/PO-VI-EN-FINAL.md) · [Release checker](../../../rcv05-evidence/2026-12-05-final-independent/l10n-release.log)

## 13. Final UX Closure · PO Nguyễn Hoàng Nam · 05/12/2026

[PO-ĐÃ-XÁC-NHẬN] Quyết định PO tại phiên Final UX Closure

> 1. Phê duyệt bổ sung phạm vi sửa lỗi focus M07 của inspector 04.2. Giữ luồng inspector hiện hành, không xây dựng màn chi tiết Branching riêng.
> 2. Cho phép cập nhật visual reference 00.4, 00.5 và 04.2b theo thiết kế đã duyệt, sau khi đối chiếu Figma và trạng thái có dữ liệu thật.
> 3. Đối với các sai lệch Landing/Auth kế thừa và 25 màn chưa có budget, phân biệt lỗi trải nghiệm thực tế với sai lệch reference. Xử lý lỗi thuộc phạm vi RCV-05. Không tự nới ngưỡng, miễn kiểm tra hoặc biến screenshot candidate thành chuẩn nghiệm thu mà thiếu căn cứ thiết kế.
> 4. Chuẩn bị thủ tục để PO trực tiếp phê duyệt 77 chuỗi EN theo PO-VI-EN-FINAL.md. Không tự ghi APPROVED.

[DỮ-KIỆN] Tiếp tục Stage 8 trên `feature/product-ux-recovery` tại `ef5ca793813f10dea2041c472ff4b0819638803d`. Trước sửa, chạy lại fingerprint sau independent review, khớp 27 tệp sản phẩm/test và 11 tệp Spec Kit. Hồ sơ G4/G7 đã ghi tại §6 và §8. Checklist do reviewer giữ. Bằng chứng và thay đổi cuối nằm trong [Checkpoint](../../../rcv05-evidence/2026-12-05-final-closure/CHECKPOINT.md) · [Fingerprint đầu](../../../rcv05-evidence/2026-12-05-final-closure/before-fingerprint.json) · [Fingerprint cuối](../../../rcv05-evidence/2026-12-05-final-closure/candidate-fingerprint.json).

- [DỮ-KIỆN · T021] 04.2 chuyển focus đến heading khi mở, trả đúng nút đã mở khi đóng và về filter khi hàng bị lọc sau nhận xét. 04.1 hiển thị nhãn chính xác cho ALL và chuyển số đếm sang PENDING bằng copy hiện có. [Kết quả M07](../../../rcv05-evidence/2026-12-05-final-closure/m07-results.json)
- [DỮ-KIỆN · T022] 04.2b dùng export trực tiếp node `517:6602` 1440 × 1241. 00.4 và 00.5 trùng từng pixel với reference từ repo. 04.1/04.2/04.2b dùng dữ liệu thực qua fixture trong visual suite. [Nguồn thiết kế](design.md#final-ux-closure--05122026) · [Phân loại và quyết định visual](../../../rcv05-evidence/2026-12-05-final-closure/VISUAL-DECISIONS.md)
- [DỮ-KIỆN · T023] Phiếu 77 dòng khớp locale, registry và kết quả release checker mới. QG4 **BLOCKED** với 77 `NOT_APPROVED`; dev checker exit 0. [Thủ tục PO](../../../rcv05-evidence/2026-12-05-final-closure/PO-EN-APPROVAL.md)
- [CHƯA-QUYẾT] QG2 cần xác minh độc lập trên fingerprint mới. QG3 còn 5 màn vượt budget và 25 màn chưa có budget. T018–T020 tiếp tục mở. QG5–QG7 nằm ngoài phiên Final UX Closure. Hiện trạng M01–M06 sử dụng bằng chứng theo phạm vi nêu trong checkpoint.

## 14. Final Acceptance · 05/12/2026

[PO-ĐÃ-XÁC-NHẬN] PO Nguyễn Hoàng Nam ủy quyền nghiệm thu delta cuối trên worktree `EduBranch-AI-rcv05-discover`. Điều kiện visual được ghi theo quyết định tại phiên nghiệm thu:

> PO chấp nhận có điều kiện các sai lệch visual kế thừa đã được chứng minh, với điều kiện không có regression hoặc vi phạm AC bắt buộc. Không mở rộng phạm vi căn chỉnh Landing/Auth trong RCV-05.

- [DỮ-KIỆN] Product/test SHA-256 `7196e759db84cc9bb63050fa335c039b90a149f5d973ccb90d66a538b60d148e` khớp bản bàn giao, HEAD `ef5ca793813f10dea2041c472ff4b0819638803d`. Verifier tách context khỏi Implementer, tự viết probe E6 và chạy lại QG1. Sau gián đoạn, phiên tổng hợp hoàn tất ma trận từ probe đã lưu với locator giới hạn trong phần trả lời 04.2b. [Fingerprint khi kiểm](../../../rcv05-evidence/2026-12-05-final-acceptance/fingerprint-recomputed.json) · [Checkpoint cuối](../../../rcv05-evidence/2026-12-05-final-acceptance/CHECKPOINT.md)
- [DỮ-KIỆN] **QG1 PASS. QG2 PASS phạm vi delta.** Lint/build exit 0, unit 372/372, L10N tests 26/26, dev checker exit 0, V06 5/5 sau khi dùng đúng origin của proxy QA. Truy vết 12 FR, 12 AC, 4 SC và 23 task khớp. QG2 dùng bằng chứng rerun của verifier. [Analyze và Converge](../../../rcv05-evidence/2026-12-05-final-acceptance/CONVERGE.md)
- [DỮ-KIỆN] **QG3 BLOCKED · R05-FA-M01.** 04.1, mở/đóng 04.2 và 04.2b đạt 24/24 phép kiểm trình duyệt tại 1024/1280/1440/1920 × VI/EN. Khi Lecturer gửi nhận xét Branching bằng phím ở 1024 VI, focus về `BODY` trong lúc gửi và sau 201, Tab kế tiếp tới footer. Candidate và baseline cùng tái hiện. E6 ghi đúng attempt, E7 đọc lại đúng nội dung. Phạm vi qua cùng `LecturerFeedbackPage` ở queue tổng và queue theo case; tái hiện E6 qua route theo case. AC-11/FR-011 và R01 §5.7/§8.5 vẫn còn gap. [Probe E6 độc lập](../../../rcv05-evidence/2026-12-05-final-acceptance/independent-verifier/keyboard-e6.json) · [Ma trận hoàn tất](../../../rcv05-evidence/2026-12-05-final-acceptance/resumed-matrix/browser-matrix.json)
- [DỮ-KIỆN] Năm kết quả visual over-budget đã tái lập. 25 màn được đánh giá bằng ảnh và hành vi, trạng thái pixel `NO BUDGET`. Export 04.2b trùng byte PNG repo. 04.2 dùng frame chi tiết độc lập để chẩn đoán. 00.4/00.5 trùng pixel với frame live và các frame này chưa có nút VI/EN. [Visual review](../../../rcv05-evidence/2026-12-05-final-acceptance/VISUAL-REVIEW.md)
- [CHƯA-QUYẾT] **QG4 BLOCKED.** Release checker exit 1, 77 `NOT_APPROVED` và 30 `STALE`. PO cần trực tiếp duyệt copy và quyết định phạm vi xử lý focus ở pha gửi E6. Converge còn mở tại AC-11/AC-12. T018–T020 và các điều kiện Pilot giữ theo ledger. [Báo cáo Final Acceptance](../../../rcv05-evidence/2026-12-05-final-acceptance/FINAL-ACCEPTANCE.md) · [Fingerprint sau hồ sơ](../../../rcv05-evidence/2026-12-05-final-acceptance/fingerprint-after-acceptance.json)

## 15. Remediation R05-FA-M01 · 05/12/2026

[PO-ĐÃ-XÁC-NHẬN] PO Nguyễn Hoàng Nam ủy quyền sửa focus khi gửi nhận xét bằng bàn phím và thông báo kết quả có accessibility phù hợp trong Branching inspector 04.2. Phạm vi gồm T024, AC-11/FR-011 và hồi quy E6 liên quan. Nghiệp vụ nhận xét và hợp đồng dữ liệu hiện hành tiếp tục áp dụng.

- [DỮ-KIỆN] Khôi phục đúng nhánh `feature/product-ux-recovery` và HEAD `ef5ca793813f10dea2041c472ff4b0819638803d`. Trước sửa, 30 tệp sản phẩm/test và 11 tệp Spec Kit khớp fingerprint sau Final Acceptance. [Fingerprint đầu phiên](../../../rcv05-evidence/2026-12-05-m01-remediation/before-fingerprint.json)
- [DỮ-KIỆN] Giữ nút Gửi và Đóng có thể nhận focus trong lúc xử lý. Trạng thái `aria-disabled` báo thao tác đang khóa và khóa ghi hiện hữu chặn kích hoạt. Khi hiển thị nhận xét đã lưu, focus rời các điều khiển sắp bị tháo để về heading, sau đó Tab tới nút Đóng. Focus ở bộ lọc do người dùng chọn được tôn trọng. Vùng `status` thông báo đang gửi và thành công, vùng `alert` thông báo lỗi. Copy VI/EN dùng key có sẵn.
- [DỮ-KIỆN] Chrome **10/10**, gồm 8 tổ hợp desktop × VI/EN qua queue tổng/case, POST 503 có kiểm soát rồi thử lại, và 409 thật từ nhận xét đã tồn tại. Mỗi ca 201 xác minh một POST, đúng attempt và readback E7. Kiểm lại đường M07 mở/đóng và fallback theo bộ lọc. Lint trang, build, unit feedback 38/38 và L10N dev exit 0. [Checkpoint](../../../rcv05-evidence/2026-12-05-m01-remediation/CHECKPOINT.md) · [Browser](../../../rcv05-evidence/2026-12-05-m01-remediation/browser-results.json)
- [CHƯA-QUYẾT] R05-FA-M01 chờ reviewer nghiệm thu trên fingerprint mới. Giữ bằng chứng M01–M06 và các điều kiện visual đã đánh giá trong §14. QG4 tiếp tục chờ PO duyệt 77 chuỗi EN. [Fingerprint bàn giao](../../../rcv05-evidence/2026-12-05-m01-remediation/candidate-fingerprint.json)

## 16. Nghiệm thu độc lập R05-FA-M01 · 05/12/2026

- [PO-ĐÃ-XÁC-NHẬN] PO Nguyễn Hoàng Nam ủy quyền nghiệm thu delta R05-FA-M01 trên fingerprint sản phẩm/test `fa996508b925b24083cb5708755ea9860c0d1a5b48db9fd451194e7815a1c6b5`. Bằng chứng M01–M06 và quyết định visual ở §14 tiếp tục áp dụng theo phạm vi đã xác minh.
- [DỮ-KIỆN] **QG1/QG2 PASS trong delta.** Verifier riêng xác minh fingerprint, lint trang, build, unit feedback 38/38 và dev checker. Prerequisite và trace Spec Kit khớp T024 → FR-011/AC-11 → V06. [Nghiệm thu độc lập](../../../rcv05-evidence/2026-12-05-m01-independent/M01-INDEPENDENT-ACCEPTANCE.md)
- [DỮ-KIỆN] **QG3 BLOCKED · R05-FA-M01 còn mở.** Ba probe Chrome qua pending/201, POST 503 rồi thử lại và 409 thật đạt. Probe thứ tư nhận 201 thật và mô phỏng hai lần GET E7 trả 503. VI/1024 qua queue theo case, focus từ nút Đóng rơi về `BODY` khi Error State thay inspector. Tab đến Thử lại. Sau Enter khôi phục nhận xét, focus lại về `BODY`. E7 đọc trực tiếp xác nhận đúng attempt và nội dung. Phần còn thiếu thuộc phục hồi focus AC-11. [Kết quả Chrome](../../../rcv05-evidence/2026-12-05-m01-independent/verifier/browser-results.json)
- [CHƯA-QUYẾT] **QG4 BLOCKED.** Release checker exit 1 với 77 `NOT_APPROVED` và 30 `STALE`. 77 mục vẫn `PROPOSED`, khớp phiếu PO. Converge đã kiểm và chưa hội tụ ở AC-11/AC-12. T018–T020 còn mở. Chưa sẵn sàng cho PO Acceptance. [Release checker](../../../rcv05-evidence/2026-12-05-m01-independent/l10n-release.log) · [Fingerprint sau biên bản](../../../rcv05-evidence/2026-12-05-m01-independent/fingerprint-final.json)

## 17. Bàn giao delta phục hồi R05-FA-M01 · 05/12/2026

- [PO-ĐÃ-XÁC-NHẬN] PO giao tiếp tục T024, xử lý focus và thông báo qua gửi nhận xét, tải lại thất bại và Thử lại. Giữ nghiệp vụ/dữ liệu đã xác minh và giao Independent Reviewer nghiệm thu.
- [DỮ-KIỆN] Delta sản phẩm chỉ ở `LecturerFeedbackPage.tsx`. Vùng thông báo gửi/tải hoạt động xuyên qua việc thay inspector. Nếu focus đang ở inspector khi đọc hàng đợi lỗi, focus đến vùng lỗi và Tab tiếp tới Thử lại. Thử lại giữ nút hiện diện khi chờ và chuyển focus về tiêu đề inspector khi khôi phục. Focus người dùng đã chuyển sang bộ lọc được tôn trọng. Khi 201 đã ghi, thông báo trong Error State xác nhận nhận xét đã lưu và thao tác Thử lại chỉ đọc hàng đợi. Sau 409, lần đọc thành công đối chiếu nhận xét đã lưu với đúng lượt làm.
- [DỮ-KIỆN] Developer verification trên Chrome **8/8** với Gateway/PostgreSQL QA, gồm 201, POST 503 rồi gửi lại, 409 thật và các nhánh E7 tự phục hồi, lỗi lặp/Thử lại thất bại rồi thành công, chuyển focus ra bộ lọc. GET 503 được giả lập có kiểm soát. E7 thật kiểm tra đúng lượt làm và nội dung, Thử lại tải hàng đợi không phát thêm E6. Lint tệp, build, unit feedback **38/38** và L10N dev exit 0. [Báo cáo delta](../../../rcv05-evidence/2026-12-05-m01-recovery/REVIEWER-HANDOFF.md) · [Browser results](../../../rcv05-evidence/2026-12-05-m01-recovery/browser-results.json)
- [DỮ-KIỆN] HEAD `ef5ca793813f10dea2041c472ff4b0819638803d`, fingerprint sản phẩm/test `bb333fbb430c9bbc1de5d809d8e00c1544cd894a9c64ad6f3e68e0609d5bc2a1`. M01–M06 và bằng chứng visual ngoài delta giữ phạm vi ở §14–§16. QG2/QG3 trên fingerprint này chờ Independent Reviewer, finding **OPEN**. QG4 tiếp tục **BLOCKED**, checker release exit 1 với 77 `NOT_APPROVED`, 30 `STALE`. [Fingerprint bàn giao](../../../rcv05-evidence/2026-12-05-m01-recovery/candidate-fingerprint.json) · [Release checker](../../../rcv05-evidence/2026-12-05-m01-recovery/l10n-release.log)

## 18. Nghiệm thu độc lập delta phục hồi · 05/12/2026

- [DỮ-KIỆN] Verifier tách phiên khỏi implementer. HEAD và fingerprint sản phẩm/test khớp §17, 41/41 tệp đúng manifest khi bắt đầu, index rỗng. **QG1/QG2 PASS trong phạm vi kỹ thuật của delta.** Lint, build, 38/38 unit feedback và dev checker đạt khi verifier chạy lại. Trace T024 → FR-011/AC-11 → V06 và allowlist đúng một tệp sản phẩm. [Báo cáo nghiệm thu](../../../rcv05-evidence/2026-12-05-m01-recovery-independent/INDEPENDENT-ACCEPTANCE.md) · [Fingerprint đầu phiên](../../../rcv05-evidence/2026-12-05-m01-recovery-independent/fingerprint-entry.json)
- [DỮ-KIỆN] Ba đường gửi và phục hồi chính đạt độc lập, gồm lỗi lặp, bảo toàn focus ở bộ lọc và reconcile 409 theo đúng lượt làm. **QG3 BLOCKED, R05-FA-M01 Medium còn OPEN.** Tại 1440px trên danh sách thu gọn, focus rơi về `BODY` khi hàng rời bộ lọc Chờ phản hồi sau 201 (VI) hoặc khi tự tải lại thay hàng bằng skeleton trong bộ lọc Tất cả (EN). Focus vẫn ở `BODY` khi Error State xuất hiện sau lỗi E7 lặp. Sau Thử lại thành công, heading nhận focus và E7 đọc đúng nhận xét đã lưu, một POST mỗi ca. [Ba đường chính](../../../rcv05-evidence/2026-12-05-m01-recovery-independent/verifier/independent-probes.json) · [Chạy lại hai ca danh sách thu gọn](../../../rcv05-evidence/2026-12-05-m01-recovery-independent/verifier/independent-rail-probes.json)
- [DỮ-KIỆN] **QG4 BLOCKED**, AC-11 còn gap, checker release exit 1 với 77 `NOT_APPROVED` và 30 `STALE`. AC-12 và SC-003 còn phụ thuộc phê duyệt PO. T018–T020 vẫn mở. Candidate **chưa sẵn sàng cho PO Acceptance**. [Release checker](../../../rcv05-evidence/2026-12-05-m01-recovery-independent/l10n-release.log)

## 19. Bàn giao remediation vòng đời focus · 05/12/2026

- [PO-ĐÃ-XÁC-NHẬN] PO giao vòng remediation cuối trước hạn tài liệu cho R05-FA-M01 trong 04.2. Phạm vi T024 → FR-011 / AC-11 → V06, giữ nghiệp vụ, dữ liệu, API và thiết kế.
- [DỮ-KIỆN] Chuyển xử lý focus vào một cơ chế dùng chung của workspace: chụp điều khiển đang có focus trước cập nhật DOM, giữ focus nếu điều khiển còn khả dụng, khôi phục từ vùng đã render nếu điều khiển biến mất hoặc bị vô hiệu hóa. Cơ chế áp dụng cho hàng bị lọc, skeleton, composer, Error State và phục hồi từ Thử lại. Mở/đóng inspector tiếp tục theo lượt làm và bộ lọc hiện có. Delta sản phẩm chỉ ở `LecturerFeedbackPage.tsx`. [Handoff](../../../rcv05-evidence/2026-12-05-m01-focus-lifecycle/REVIEWER-HANDOFF.md)
- [DỮ-KIỆN] Developer kiểm **11/11 Chrome** trên Gateway/PostgreSQL QA, bao gồm hai ca reviewer báo lỗi được chạy lại, lỗi lặp, 201/409 thật, đối chiếu dữ liệu đọc lại, đổi bộ lọc, thao tác mở/đóng và đổi lượt. Lint/build, 372/372 unit, checker dev và 26/26 checker test exit 0. [Browser delta](../../../rcv05-evidence/2026-12-05-m01-focus-lifecycle/browser/focus-lifecycle-results.json) · [Chuyển lượt và đọc thành công](../../../rcv05-evidence/2026-12-05-m01-focus-lifecycle/browser/focus-lifecycle-navigation-results.json)
- [DỮ-KIỆN] Fingerprint sản phẩm/test `627245667da50981e0c5761b2e8bda7cdf3a42949a09eeb33978481a0028ba98`, HEAD `ef5ca793813f10dea2041c472ff4b0819638803d`, index rỗng. Finding **OPEN** và QG2/QG3 chờ reviewer trên fingerprint này. QG4 **BLOCKED**, release checker exit 1 với 77 `NOT_APPROVED` và 30 `STALE`. T018–T020 tiếp tục mở. [Fingerprint bàn giao](../../../rcv05-evidence/2026-12-05-m01-focus-lifecycle/candidate-fingerprint.json) · [Checker release](../../../rcv05-evidence/2026-12-05-m01-focus-lifecycle/l10n-release.log)

## 20. Nghiệm thu độc lập vòng đời focus · 05/12/2026

- [DỮ-KIỆN] Verifier tách phiên khỏi implementer. Fingerprint sản phẩm/test và HEAD khớp §19, index rỗng, đúng một tệp trong delta sản phẩm và 41/41 tệp khớp handoff khi bắt đầu. **QG1/QG2 PASS trong delta.** Verifier chạy lại lint tệp, build, 38/38 unit feedback và checker dev. Prerequisite, trace T024 → FR-011/AC-11 → V06 và `git diff --check` đạt. [Fingerprint đầu phiên](../../../rcv05-evidence/2026-12-05-m01-focus-lifecycle-independent/fingerprint-entry.json) · [Báo cáo nghiệm thu](../../../rcv05-evidence/2026-12-05-m01-focus-lifecycle-independent/INDEPENDENT-ACCEPTANCE.md)
- [DỮ-KIỆN] **AC-11 đạt trong phạm vi R05-FA-M01.** Ba ca Chrome độc lập đạt. VI/PENDING và EN/ALL tại 1440px đều giữ đường phím khi hàng bị gỡ, qua lỗi đọc lặp và Thử lại. Mỗi ca ghi một lần, đọc lại đúng cùng nhận xét của cùng lượt làm. Ca chuyển lượt, quay lại hàng và giữ focus bộ lọc đạt. **QG3 PASS WITH CONDITIONS** theo phạm vi visual đã ghi ở §14, giữ kết quả đo kế thừa và `NO BUDGET`. [Kết quả browser](../../../rcv05-evidence/2026-12-05-m01-focus-lifecycle-independent/verifier/focus-verification.json)
- [DỮ-KIỆN] **QG4 BLOCKED và candidate chưa sẵn sàng cho PO Acceptance.** Checker release exit 1, 77 `NOT_APPROVED`, 30 `STALE`. AC-12/T019 chờ PO duyệt copy và checker exit 0. T020, QG5–QG7 tiếp tục theo workflow. [Checker release](../../../rcv05-evidence/2026-12-05-m01-focus-lifecycle-independent/l10n-release.log)

## 21. Xác nhận QG4 và Converge trước PR · 05/12/2026

- [PO-ĐÃ-XÁC-NHẬN] PO xác nhận đã trực tiếp duyệt 77 chuỗi EN trong registry RCV-05, yêu cầu hoàn tất gate và mở PR nếu đủ điều kiện. QG6 chờ PO duyệt PR sau CI.
- [DỮ-KIỆN] Đối chiếu đủ 77 khóa, copy VI/EN theo phiếu, locale và registry, đủ 77 chữ ký Nguyễn Hoàng Nam cùng ngày duyệt hợp lệ. Delta so với fingerprint nghiệm thu chỉ gồm các cột trạng thái/người duyệt/ngày duyệt cho 77 dòng. Fingerprint sản phẩm/test sau duyệt: `41b0acee053d708a86b3bb28768852a7c096fc58cd42627034b47c2569bf8926`. [Đối chiếu PO](../../../rcv05-evidence/2026-12-05-m01-focus-lifecycle-independent/po-copy-final.json) · [Fingerprint](../../../rcv05-evidence/2026-12-05-m01-focus-lifecycle-independent/fingerprint-po-final.json)
- [DỮ-KIỆN] **QG4 PASS.** Checker release exit 0, 2.116/2.116 EN đã duyệt, 0 lỗi, 30 `STALE` kế thừa giữ nguyên. QG1/QG2 và QG3 PASS WITH CONDITIONS kế thừa đúng phạm vi §20 vì mã, test, locale và nội dung copy giữ nguyên. [Release](../../../rcv05-evidence/2026-12-05-m01-focus-lifecycle-independent/l10n-release-po-final.log)
- [DỮ-KIỆN] Converge trước PR: AC-01–10 dùng trace và evidence trước đó, AC-11 đạt lại ở §20, AC-12 được xác minh qua phê duyệt PO và checker release, giải quyết gap copy của SC-003. Bằng chứng T018/T019 đã đủ trong phạm vi nghiệm thu đã ghi. Đủ điều kiện bàn giao PO Acceptance và mở PR. T020/G9 tiếp tục theo QG5–QG7. Điều kiện visual/Pilot giữ theo §14 và ledger. [Trace trước remediation](../../../rcv05-evidence/2026-12-05-final-acceptance/CONVERGE.md) · [Nghiệm thu AC-11](../../../rcv05-evidence/2026-12-05-m01-focus-lifecycle-independent/INDEPENDENT-ACCEPTANCE.md)

