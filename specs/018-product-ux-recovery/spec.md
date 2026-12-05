# Feature Specification: RCV-05 — Nâng chất lượng trải nghiệm EduBranch AI

**Feature Branch**: `feature/product-ux-recovery` · **Created**: 04/12/2026 · **Status**: PO đã duyệt G1–G6 ngày 04/12/2026. Chờ G7
**Input**: [G0 đã xác nhận](record.md) · [Quyết định sản phẩm](../../docs/mvp-scope/PO-SCOPE-DECISIONS.md) · [Spec 002](../002-feedback-stats-api/spec.md) · [Spec 015](../015-enrollment-access-qa/spec.md) · [Spec 016](../016-explicit-terminal-consistency/spec.md) · [Spec 017](../017-review-study-challenge/spec.md)

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Student chọn, hoàn thành và xem lại lượt làm (P1)

**[ĐỀ-XUẤT · OPD-001, R18, M-3a/M-3c, FND §5–6, FE-012/014/016/017]** Student tìm hành động tiếp theo từ Bàn học, học phần đã ghi danh hoặc link case hợp lệ, tiếp tục lựa chọn và xem lại đúng lượt làm. Tại 1024 px, nút chính và dữ liệu lịch sử luôn trong phần nội dung với sidebar mở hoặc thu. Người dùng bàn phím có thể chọn một phương án bằng các phím điều hướng của nhóm radio và dùng đúng hành động xác nhận hiện hành.

**Independent Test**: Student mở intro 05.1 bằng link hợp lệ, chạy lần đầu, làm lại, mở Journey Review của lượt cũ và gửi phản tư của lượt mới. Kiểm tra keyboard và trạng thái dữ liệu qua reload.

1. **AC-01** [ĐỀ-XUẤT] Given intro có 0, 1 hoặc nhiều lượt và tên dài, when xem VI/EN ở 1024–1920 px, then trạng thái, thời gian, nút Journey Review và CTA bắt đầu/tiếp tục đều đọc, focus và kích hoạt được, không tràn trang. Link vào đúng attempt.
2. **AC-02** [ĐỀ-XUẤT] Given focus trong nhóm phương án, when dùng Tab, các phím mũi tên, Space và hành động xác nhận, then nhóm radio có một điểm Tab, phím mũi tên/Space đổi lựa chọn mà chưa ghi. CTA xác nhận gửi đúng một lần và có pending. Khi đổi điểm quyết định, lựa chọn và focus trở về trạng thái thích hợp. Tại terminal, hệ quả vẫn chỉ xuất hiện ở Journey Review. Link case PUBLISHED hợp lệ vẫn dùng được trước ghi danh theo spec 015 FR-002. Từ chối truy cập trái quyền theo hợp đồng hiện hành.
3. **AC-03** [ĐỀ-XUẤT] Given lịch sử 1 bước và nhiều lượt, when xem chart, bảng lịch sử, Journey Review và Reflection ở 1024/1280 px, then legend đọc được đầy đủ, số bước và số lượt đơn/số nhiều chính xác, đổi trạng thái lọc có phản hồi phù hợp, lượt cũ giữ nguyên sau retry.

### User Story 2 — Student đọc bài nộp, nhận xét và Challenge (P1)

**[ĐỀ-XUẤT · M02/M03, R04-DESIGN, D4-13, OPD-005, FE-018/020/021]** Student biết bài đã nộp hay đã được nhận xét và biết lúc nào có thể phản tư. Hành động phản biện của cả hai mode dùng cùng trang chuyên biệt, diễn đạt rõ đây là hoạt động tự nguyện và phi chấm điểm.

**Independent Test**: Student nộp bài Review Study thiếu phần phân tích tùy chọn, xem 06.2/06.3 lần lượt ở `SUBMITTED`, `REVIEWED`, `REFLECTED`. Mở phiên Challenge đã lưu ở hai mode, thử gửi/bỏ qua theo hành vi hiện hành, và thử lại khi gateway báo lỗi.

1. **AC-04** [ĐỀ-XUẤT] Given trạng thái từ backend, when xem 06.2 hoặc 06.3, then nhận biết ngay đang chờ phản hồi, có phản hồi hoặc đã phản tư. Khi có phản hồi, phần nhận xét đứng gần thông tin định danh bài và trước biểu mẫu phản tư trong thứ tự đọc. Khi đang chờ, người dùng biết lý do phản tư chưa mở, vẫn đọc được dữ liệu đã nộp. Sau phản tư, nhận xét và nội dung đã lưu đọc được. Back quay về đúng case.
2. **AC-05** [ĐỀ-XUẤT] Given Challenge Branching Study hoặc Review Study, when mở, gửi, bỏ qua, gặp lỗi, thử lại, tải lại hoặc xem hoàn tất, then không có lời chấm điểm hoặc mô tả sai số vòng đã diễn ra. Trạng thái, vai trò đối thoại và thao tác tiếp theo dễ nhận ra. Back về đúng 05.4/06.2. Giữ spec 017 FR-008/009/010, ràng buộc session–case và cap 2 vòng. Banner/footer hoàn tất chỉ hiện khi vòng 2 thực sự hoàn tất. Bỏ qua sớm giữ transcript vòng 1 và Back hiện có. Modal 05.5/05.6 giữ HOLD.

### User Story 3 — Lecturer đưa case tới lớp và phản hồi đúng bài (P1)

**[ĐỀ-XUẤT · R04-DESIGN, M03, M-3b/M-3d, F-RCV01-L2, FE-007/009/011/019/022]** Lecturer hiểu ranh giới giữa bản nháp thủ công và AI, thấy bước tiếp theo trong AI Studio và Editor, mở chi tiết 04.2b từ hàng đợi hoặc link trực tiếp hiện hữu, đối chiếu bối cảnh và gửi nhận xét định tính cho đúng bài. Statistics giải thích đúng hai nhóm số lượt làm.

**Independent Test**: Lecturer tạo và xuất bản Manual Review Study theo quy trình đã duyệt. Với bài đã nộp, mở 04.2b từ 04.1, reload bằng đường dẫn, gửi nhận xét, trở lại queue giữ bộ lọc. Chủ bài đọc được nhận xét. Lecturer khác và Student không truy cập được chi tiết Lecturer.

1. **AC-06** [ĐỀ-XUẤT] Given các chế độ 07.6, when chọn C, then thấy trường tiêu đề được gắn nhãn và hành động lưu bản nháp thủ công. Dữ liệu dùng đúng học phần và đi đến bước chỉnh sửa hiện hữu. Bản nháp thủ công không mang nhãn AI. Khi thiếu nguồn ở luồng AI, thông báo và CTA quản lý tài liệu hỗ trợ đi tiếp theo DEC-01. Ở 03.4/03.5, thứ bậc tiêu đề, nhóm điều khiển và phần cây rõ tại 1024 px, icon thêm chỉ xuất hiện một lần và toggle còn nhãn đầy đủ.
2. **AC-07** [ĐỀ-XUẤT] Given Lecturer chủ khóa và bài Review Study hợp lệ, when vào 04.2b từ queue hoặc URL cũ, then thấy giá trị thật của case, học phần, người nộp, thời điểm, bài nộp, nhận xét đã gửi và phản tư sẵn có. Phần phân tích tùy chọn rỗng có trạng thái trung thực. Lỗi tải có phản hồi, retry hoặc đường về queue. Người không phải chủ khóa, ID không tồn tại, ID sai định dạng, chuyển route nhanh và đổi tài khoản không làm lộ dữ liệu hoặc cho phép gửi nhầm bài. Mở chi tiết Branching tiếp tục qua đường đang hoạt động ở queue.
3. **AC-08** [ĐỀ-XUẤT] Given bài vừa nộp hoặc đã phản hồi, when gửi nhận xét hợp lệ hoặc tải lại sau gửi, then trạng thái tải/gửi thể hiện rõ, nhận xét chỉ được gửi một lần, dữ liệu của đúng bài được cập nhật theo kết quả máy chủ. Lỗi tạm thời giữ nội dung trong phiên hiện tại để thử lại, phản hồi trùng cho thấy trạng thái thật sau khi đọc lại. Giữ spec 002 FR-09/10/11/13/20 và chuyển tiếp Review Study đã duyệt. Quay lại queue giữ bộ lọc/điểm mở hợp lệ.
4. **AC-09** [ĐỀ-XUẤT] Given Statistics được lọc theo học phần/case, when so hai ngôn ngữ qua mẫu có 1 lượt và nhiều lượt, then nhãn đọc đúng một lượt so với làm lại, dữ liệu và thống kê khớp contract hiện hữu, tiêu đề/trục/chú thích không gây nhầm số lượt với số Student.

### User Story 4 — Điều hướng và các trạng thái nhất quán (P2)

**[ĐỀ-XUẤT · R01, FE-025, AGENTS 9/12]** Student, Lecturer và Admin hiểu mình đang ở đâu, tìm thấy thao tác chính và nhận phản hồi rõ khi thao tác. Các trang trong scope giữ nhận diện Light Navy/Sky và dùng cùng quy ước hiển thị role, icon, tiêu đề, khoảng cách, form, bảng và modal.

**Independent Test**: Ba role điều hướng bằng chuột và bàn phím. Kiểm tra sidebar 1024/768 px, empty/no results/error và 403 qua hành trình sẵn có. Chuyển VI/EN, mở lại trang và kiểm tra focus sau khi đóng modal.

1. **AC-10** [ĐỀ-XUẤT] Given app shell cho ba role, when vào một trang, đổi locale hoặc thu/mở sidebar, then nhận ra mục hiện tại, link có tên khi thu, focus thấy rõ, sidebar tự thu dưới 1024 theo R01 và desktop vẫn cho người dùng chủ động thu/mở. Trình PO variant màn hẹp theo R01, P0 và thẩm quyền Figma, tránh mặc định rail desktop là thiết kế của mọi màn hẹp. Trạng thái thủ công thích hợp khi quay lại desktop trong cùng phiên. 390 px là điểm quan sát bổ sung, phạm vi full phone theo R01 hiện hành.
2. **AC-11** [ĐỀ-XUẤT] Given một màn trong phạm vi có dữ liệu, loading, empty, no results, lỗi, từ chối hoặc success, when thao tác theo luồng, then một CTA chính theo trạng thái, trường lỗi được liên kết với thông báo và focus đến lỗi thích hợp khi submit, dialog có focus/ESC và trả focus, nhãn trạng thái dễ đọc. Xem xét chỉ các trạng thái thật sự áp dụng cho từng màn. Giữ filter, dữ liệu đã nhập và ngữ cảnh sau lỗi trong phạm vi có thể phục hồi. Trạng thái nghiệp vụ đến từ dữ liệu thật.
3. **AC-12** [ĐỀ-XUẤT] Given VI mặc định hoặc EN đã chọn, when làm các luồng trong scope, then giao diện đơn ngữ theo R01. Phân biệt nội dung do người dùng tạo và thuật ngữ nghiệp vụ chuẩn. Copy M02, thống kê, editor, số đếm Student/AI Studio, nhãn nhóm khoa Lecturer và lỗi kỹ thuật Inspector trong scope qua duyệt VI/EN. Đổi locale giữ lựa chọn Khoa khác và dữ liệu đang nhập, với payload đăng ký theo hợp đồng hiện hành. Copy EN thêm/sửa vẫn PROPOSED đến khi PO duyệt đúng giá trị.

### Edge Cases

- [ĐỀ-XUẤT] Kiểm tra text rất dài, locale đổi trong lúc tải, lịch sử rỗng/có nhiều dòng, nhóm radio ở khởi tạo và quay lại lần đang làm; kiểm tra ellipsis có cách đọc đầy đủ, không cắt CTA.
- [ĐỀ-XUẤT] 04.2b phải phân biệt pending, reviewed, reflected, phân tích tùy chọn, 401/403, 404, lỗi tạm thời và duplicate conflict. Giữ khả năng gửi một lần qua E6 và chỉ đọc sau khi gửi. Không giả lập dữ liệu khi thiếu dữ kiện.
- [ĐỀ-XUẤT] Các tình huống đang chờ quyết định ở phần Clarifications có ranh giới riêng. State/API không được cấp quyền giữ hành vi đã nghiệm thu.

## Requirements *(mandatory)*

### Functional Requirements

| ID | Yêu cầu và nguồn | Acceptance |
| --- | --- | --- |
| FR-001 | [ĐỀ-XUẤT] Intro Branching tái bố cục hàng lịch sử để xem đúng hành trình và giữ CTA thấy được. R18, FE-012, spec 015 FR-002. | AC-01 |
| FR-002 | [ĐỀ-XUẤT] Phương án Branching thao tác được bằng keyboard, giữ xác nhận hiện hành và ranh giới reveal. FND §6.2, spec 016 FR-004, PSD-08 mở. | AC-02 |
| FR-003 | [ĐỀ-XUẤT] History, Journey Review và Reflection dùng chú thích đọc được và định dạng số đếm chính xác. M-3a/M-3c, QA-013. | AC-03 |
| FR-004 | [ĐỀ-XUẤT] 06.2/06.3 ưu tiên trạng thái chính, phản hồi và bước tiếp theo, dữ liệu xuất phát từ bài nộp của chủ bài. M03, FE-018/020, spec 017 FR-006. | AC-04 |
| FR-005 | [ĐỀ-XUẤT] Challenge chuyên biệt dùng trải nghiệm nhất quán và banner hoàn tất phi chấm điểm, thông báo đúng dữ liệu phiên. M02, OPD-005, spec 017 FR-008/009/010. | AC-05 |
| FR-006 | [ĐỀ-XUẤT] 07.6 Option C và 03.4/03.5 rõ hành động, nhãn, cây và phần nhập. R04-DESIGN, D-07, DEC-01, M-3b, F-RCV01-L2. | AC-06 |
| FR-007 | [ĐỀ-XUẤT] Khôi phục 04.2b trên route chi tiết hiện hữu theo G0, dùng dữ liệu được phép từ E3, E7 và chi tiết case. FE-019, spec 002 FR-06/13. | AC-07 |
| FR-008 | [ĐỀ-XUẤT] Tái sử dụng hành vi gửi nhận xét và bảo toàn ngữ cảnh queue ở 04.2b. FE-019, spec 002 FR-09/10/11/20. | AC-08 |
| FR-009 | [ĐỀ-XUẤT] Statistics diễn đạt đúng dữ liệu one attempt/retry và giữ API thống kê. FE-022, spec 002 FR-14–18, M-3d. | AC-09 |
| FR-010 | [ĐỀ-XUẤT] Sidebar giữ nhận diện active, quy tắc compact R01 và tương tác cho ba role. FE-025, R01 §3.1, §5. | AC-10 |
| FR-011 | [ĐỀ-XUẤT] Giao diện trong scope dùng visual hierarchy, DS và trạng thái có hướng tiếp tục nhất quán. R01 §2–8, hồ sơ Discover. | AC-11 |
| FR-012 | [ĐỀ-XUẤT] L10N trong scope dùng locale nhất quán, quy tắc số đếm và PO copy review. R01 §6, AGENTS 12. | AC-12 |

### Key Entities *(include if feature involves data)*

- [DỮ-KIỆN] Course/Case, Branching Attempt, Review Study Submission, Lecturer Feedback, Reflection và Challenge Session đã có hợp đồng. 04.2b đọc bài theo ID và liên kết đúng case/học phần, nhận phản hồi từ hàng đợi được lọc theo case, ghi bằng hợp đồng nhận xét hiện có. [Spec 002 API](../002-feedback-stats-api/contracts/api.md)
- [PO-ĐÃ-XÁC-NHẬN] Bảo toàn enrollment/direct-link, Terminal A, khóa lifecycle, phản tư, ownership, một nhận xét, giới hạn Challenge và zero grading. Không tạo entity, API hay nghiệp vụ mới trong phương án hiện tại. Auth Recovery/OAuth và API đoạn trích chuyển RCV-06, giữ trạng thái và điều kiện trước Pilot. [G0](record.md)
- [DỮ-KIỆN] Bản đồ route/frame, thẩm quyền, nguồn dữ liệu và các trạng thái riêng từng màn đi cùng [đề xuất thiết kế](design.md) và [kế hoạch](plan.md). Figma file `6CtSgJPKo4jCIbB7WwCaWw`, Screens `483:9634`, Design System `445:239`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** [ĐỀ-XUẤT · AC-01–03, AC-10] Ở 4 viewport desktop và hai locale, các màn trong scope không tràn toàn trang hoặc cắt nút quan trọng. Student có thể hoàn thành trải nghiệm, xem lại và phản tư bằng keyboard. Các biến thể 0/1/nhiều, sidebar thu/mở, bảng có scroll nội vùng được kiểm tra.
- **SC-002** [ĐỀ-XUẤT · AC-04–08] Lecturer và Student hoàn thành journey xuất bản → nộp → nhận xét từ chi tiết → phản tư với liên kết và trạng thái đúng. Kiểm đủ owner/non-owner, tồn tại/không tồn tại, reload, xung đột và lỗi phục hồi. Nội dung Challenge trong hai mode không diễn đạt hành vi chấm điểm.
- **SC-003** [ĐỀ-XUẤT · AC-09/11/12] Visual checklist xác nhận nhất quán icon, label, card, bảng, spacing, action/focus và ngôn ngữ ở phạm vi đã chốt. Thống kê và số đếm hiển thị đúng dataset test. Từng key EN thay đổi có nguồn, owner review và evidence checker.
- **SC-004** [ĐỀ-XUẤT · AC-01/06/08/10/11] Walkthrough demo cho ba vai trò ghi lại kết quả tác vụ và bước bị kẹt. Admin mở hàng quản trị tìm đúng bản ghi và thấy xác nhận, Lecturer mở đúng bài từ queue và gửi phản hồi, Student tìm được bước tiếp theo sau nộp và hoàn thành hành trình. Tất cả journey test thực thi qua backend thật với dataset QA rõ nguồn.

## Assumptions

- [ĐỀ-XUẤT] Phần thay đổi giới hạn các màn, DS tương tác bị ảnh hưởng và copy được truy vết trong Plan. Tận dụng bằng chứng ba role tại Discover. Admin là hồi quy shell, modal và điều hướng, FE-032/R16 giữ ticket hiện hữu.
- [ĐỀ-XUẤT] Mọi thay đổi thiết kế có tác động hành vi hoặc thứ tự thông tin cần PO duyệt đề xuất trước khi sync Figma. Dùng token, khoảng cách và type role từ DS/R01 hiện hành. Việc chọn font toàn cục không nằm trong phần độc lập.
- [CHƯA-QUYẾT] Parent Jira riêng của RCV-05 chưa tìm thấy. [record.md](record.md) truy vết theo các EBA nguồn và quyết định G0.

## Clarifications

### Session 04/12/2026

- [PO-ĐÃ-XÁC-NHẬN] Bao gồm luồng Lecturer 04.2b. Khi duyệt G1–G6, PO xác nhận biến thể 04.2b với một nhận xét định tính tối đa 3.000 ký tự và giữ bộ lọc khi quay lại hàng đợi, cùng sidebar hẹp và thiết kế trong design.md. Lưu nháp và quyền Lecturer đọc transcript Challenge ngoài RCV-05. Auth Recovery/OAuth và API đoạn trích thuộc RCV-06. [Phê duyệt](record.md#6-phê-duyệt-g1g6--po-nguyễn-hoàng-nam--04122026)
- [DỮ-KIỆN] E3, E7, E6 và Case Detail đủ cho bài nộp, thông tin case, nhận xét, trạng thái và phản tư. Việc khôi phục route chi tiết hiện hữu không quyết định route canonical. Plan giới hạn E7 theo case rút từ bài nộp có quyền, giữ queue tổng và case-scoped. [Đối chiếu hợp đồng](contracts/existing-feedback.md)
- [CHƯA-QUYẾT · PSD §B] Tuyến Feedback chuẩn lâu dài: giữ các điểm vào hiện tại hay chuyển về một điểm vào chuẩn. Hạng mục thay route convention nằm ngoài phạm vi triển khai đề xuất, không phụ thuộc để phục hồi entry point đã có. Lưu nháp và quyền Lecturer đọc transcript Challenge ngoài RCV-05 theo quyết định PO ngày 04/12/2026. Bố cục 04.2b trong đề xuất loại trừ các thao tác chưa có căn cứ.
- [CHƯA-QUYẾT · PSD-07/08, OPD-002/D-06, OPD-004, ROLE_HOME.LECTURER, D-04, OPD-010] Giữ câu hỏi nghiệp vụ mở theo nguồn. Giới hạn scope ở keyboard, responsive, copy và các luồng sẵn có. Màn 05.2 không đổi mô hình bố cục tranh chấp hoặc bước xác nhận. Không thay cách chọn điểm then chốt, giới hạn retry, màn mặc định Lecturer, MSSV hay gợi ý nhận xét AI. [PO scope §B](../../docs/mvp-scope/PO-SCOPE-DECISIONS.md)
- [CHƯA-QUYẾT · R01 §0 / Figma live] Font toàn cục chưa chốt parity vì kiểm tra cho thấy ba nguồn khác nhau. Chọn font Figma theo frame hay thống nhất theo R01 cần PO xác nhận nếu mở scope. Thứ bậc, xuống dòng và khả năng đọc triển khai được với style hiện hành.
- [CHƯA-QUYẾT · C1-F1/C2/C3] Variant lưu trữ, nhãn retry tài liệu và bắt buộc course code thuộc spec 001. Phạm vi Inspector chỉ sửa thông báo lỗi hiển thị qua dữ liệu/lỗi đang có. [Spec 001](../001-fe026-courses-materials/record.md)

### Final UX Closure · 05/12/2026

- [PO-ĐÃ-XÁC-NHẬN · AC-07/11] Sửa M07 trong inspector 04.2 theo luồng đang chạy. Khi mở bài Branching, focus vào vùng chi tiết. Khi đóng, phím tiếp tục tại nút mở bài hoặc tại bộ lọc nếu hàng đã rời danh sách. 04.2 tiếp tục là inspector trong queue. [Ủy quyền](record.md#13-final-ux-closure--po-nguyễn-hoàng-nam--05122026)
- [PO-ĐÃ-XÁC-NHẬN · AC-11] Xử lý lỗi UX thuộc RCV-05. Đối chiếu reference 00.4, 00.5 và 04.2b theo Figma đã duyệt và trạng thái thực. Mọi sai lệch kế thừa cần PO quyết định được ghi cùng ảnh và điều kiện đo. Budget hiện hành áp dụng cho các phép đo.
- [PO-ĐÃ-XÁC-NHẬN · AC-12] Chuẩn bị hồ sơ 77 chuỗi EN để PO trực tiếp ghi quyết định vào registry. QG4 kiểm lại trên nội dung đã duyệt.

- [PO-ĐÃ-XÁC-NHẬN · AC-11] Phạm vi R05-FA-M01 gồm focus khi chờ và sau khi gửi nhận xét E6 trong 04.2, cùng thông báo kết quả mà công nghệ hỗ trợ có thể nhận biết. Dữ liệu, route và nghiệp vụ nhận xét tiếp tục theo hợp đồng hiện tại.

