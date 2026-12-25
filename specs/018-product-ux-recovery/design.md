# Đề xuất thiết kế RCV-05

**[PO-ĐÃ-XÁC-NHẬN]** PO duyệt phương án thiết kế ngày 04/12/2026. Quyền ghi Figma chính thức nằm trong phạm vi trình G7. Dùng Figma EduBranch Screens `483:9634`, Design System `445:239`, file `6CtSgJPKo4jCIbB7WwCaWw`. Discover đã đọc `devStatus = null` ở các frame dưới đây và không tìm thấy Dedicated Challenge theo tên frame. UI chính thức xét theo [Figma](https://www.figma.com/design/6CtSgJPKo4jCIbB7WwCaWw?node-id=483-9634), [register](../../docs/mvp-scope/MVP-FIGMA-REGISTER.md) và [R01](../../.agents/rules/01-ui-design-standards.md).

## Trật tự thông tin và flow đề xuất

| Màn / ID live | Trạng thái đầu và hành động tiếp theo | Thích nghi bố cục |
| --- | --- | --- |
| 05.1 `483:11687`; 05.2 `483:11815` | Định danh case/học phần → tiếp tục hoặc bắt đầu → lịch sử nếu có. Từng hàng attempt gắn trạng thái và CTA đúng lượt. 05.2 có nhãn nhóm phương án, trạng thái chọn và CTA xác nhận hiện hữu. | Ở 1024 với sidebar mở, hàng lịch sử chuyển CTA xuống dòng theo vùng chứa. Layout 05.2 giữ mô hình hiện hành trong lúc PSD-07/08 mở. Radio accessible, chọn và xác nhận giữ ranh giới hiện hành. |
| 05.4 `483:11955`; 05.7 `483:12411`; 05.9/10 `483:12622/12816` | Journey Review thể hiện kết quả và bước phản tư. History dùng dữ kiện lượt làm, legend đọc được và bảng có row action. Dialog làm lại giải thích sẽ tạo lượt mới, trả focus khi hủy. | Legend co hoặc xếp dưới chart, không lấy chỗ của action và không tách chữ. Table overflow nằm trong khung có thể điều hướng và đọc, không scroll toàn trang. |
| 06.2 `483:13135` | Định danh case + trạng thái và hướng tiếp theo → bối cảnh → nội dung đã nộp, ghi rõ phần phân tích không được nhập → phản biện tùy chọn. CTA chính theo trạng thái. Feedback đang chờ có thông tin nhất quán khi đi 06.3. | Dùng panel nội dung và metadata bổ trợ. Khi gộp cột, thứ tự đọc giữ thông báo trạng thái và hành động quan trọng trước phần bối cảnh dài. Giữ 06.2 ActionBar mở nhận xét khi phù hợp và CTA Challenge có badge theo R04-DESIGN. |
| 06.3 `483:13362` | Tiêu đề bài và thời điểm → nhận xét/đang chờ → phần bài nộp để đối chiếu → viết phản tư theo trạng thái. Sau khi gửi, phản tư chỉ đọc và visible confirmation, Back về đúng bài. | Ở desktop có thể hiển thị bài nộp cạnh cụm nhận xét; thứ tự đọc keyboard vẫn nhận xét trước form. Tại 1024, ưu tiên metadata, nhận xét, form và tham chiếu đủ đọc. |
| Dedicated Challenge — đồng bộ R04-DESIGN | Tiêu đề và vị trí trong hành trình → tóm tắt phương án/lập luận → lượt đối thoại từ phiên thật → hành động đang khả dụng. Trạng thái pending, lỗi, retry, bỏ qua, hoàn tất và Back đúng mode. Bỏ qua sớm giữ transcript vòng 1 và Back. Banner/footer hoàn tất chỉ xuất hiện sau khi vòng 2 đã hoàn tất theo spec 017. | Giữ một primary CTA theo state, retry gần thông báo, form có nhãn và pending rõ. Transcript đọc theo trình tự, không mất ngữ cảnh khi lỗi. Giữ modal 05.5/05.6 HOLD. |
| 07.6 `483:16515`; 07.5/07.7 `483:16602/16702`; 03.4/03.5 `483:13472/13667` | 07.6 chọn học phần → mode → tiêu đề khi chọn C → chỉnh sửa. Nhãn và trợ giúp phân biệt bản nháp thủ công/AI, không gắn badge AI cho bản thủ công. 07.5 thiếu nguồn có CTA đến quản lý tài liệu. Editor gom hành động theo mục đích, nút thêm có một icon, topology và cây đọc được. | Cột trợ giúp chuyển sau form khi chật. Cây có scroll/pan giới hạn vùng. Header chính và trạng thái lifecycle nổi rõ. Giữ controls liên kết node và chặn publish hiện hữu. |
| 04.1 `483:14976`; 04.2b `517:6602` | Queue ưu tiên lọc và chọn bài. 04.2b đi từ định danh Student/course/case/time → trạng thái → bài nộp → bối cảnh để đối chiếu → nhận xét và phản tư nếu có. Pending có composer, đã phản hồi hiển thị nhận xét. Quay lại đúng queue và filter. | Ở bề rộng đủ, bối cảnh là rail bên phải; bề rộng hẹp xếp theo thứ tự đọc. Tiêu đề và back thấy được. Các action không trùng. Route chi tiết hỗ trợ reload và trạng thái 403/404/lỗi tạm. Lưu nháp, bài trước/sau, transcript Lecturer và dữ liệu mẫu nằm ngoài variant này, xem contract. |
| 04.3 `483:15369` | Tiêu đề nêu phân nhóm Student, label hiện hai nhóm “Làm một lượt” và “Đã làm lại” theo dữ kiện. Course/case filter và empty hint dễ thấy. | Số liệu canh nhất quán và dùng kiểu số DS hiện hành; chart có nhãn đọc được, giữ ý nghĩa dữ liệu, không thêm metric. |
| Shell 01.x, 07.2/07.3 `483:16980/16156`, 00.4/00.5 `483:18286/18640`, 02.7 `483:11148` | Sidebar làm rõ active với role, tên control khi compact, quay lại nơi trước đó. Trạng thái lỗi và no results có hướng phục hồi phù hợp. Register báo lỗi tại form/field, khoa dùng locale. Inspector nói thông tin lỗi người dùng có thể xử lý. | Sidebar thu dưới 1024 theo R01, tôn trọng lựa chọn ở desktop. Kiểu hiển thị hẹp bám P0 và frame được PO duyệt, giữ 390 px là quan sát bổ sung. Chọn CTA chính theo state; tái dùng Field/Dialog/ErrorState/EmptyState. Các điểm mới ở Auth Recovery/OAuth và chunks API do RCV-06 giữ. |

## Quy tắc lớp nhìn và thao tác

- [ĐỀ-XUẤT] Header chính nêu tên tác vụ hoặc case, metadata nêu học phần/mode/trạng thái, nội dung nêu câu hỏi hoặc dữ liệu. Hành động chính dùng Button primary hiện hành, phụ dùng secondary hoặc link đúng tác vụ. StatusPill/Badge mô tả trạng thái thật. Icon Lucide không thay thế accessible name. Một hành động có một biểu tượng và một nhãn.
- [ĐỀ-XUẤT] Dùng surface phân tầng và khoảng cách đã có trong token, style tiêu đề/body/caption hiện hành. Caption và legend xuống dòng theo khối, spacing giữa section lớn hơn bên trong cùng card. Bảng số và trạng thái đi cùng label, empty state trỏ đến bước tiếp theo. Font toàn cục theo quyết định PO riêng; chưa đặt values mới.
- [ĐỀ-XUẤT] Các state cần xét theo màn gồm default, loading, empty/no results, validation, 403/404, lỗi tải, đang gửi, thành công, readonly. Bảo toàn thông tin và focus nếu request lỗi. Error retry gọi lại đúng thao tác. Dialog lock/unlock, publish hoặc retry dùng nguyên tắc focus trong dialog, Escape đóng và trả focus. Giữ reduced motion.
- [ĐỀ-XUẤT] M02 copy trung lập cho banner sau khi vòng 2 hoàn tất. Không thay điều kiện hiển thị banner hiện hành. VI “Phiên phản biện với AI đã kết thúc.”, EN “The AI challenge session is complete.” Dùng số vòng thật ở vị trí có dữ liệu. Kiểm riêng bỏ qua sớm và lỗi theo thiết kế hiện hành. Statistics EN đề xuất “Students who attempted once or retried” và tái sử dụng nhãn nhóm đã kiểm chứng bằng dataset. Các câu tiếng Anh trên đây là **PROPOSED**.
- [ĐỀ-XUẤT] Giữ compact navigation và active state từ Lucian #417, first-use CTA từ #440, focus lỗi của #244 và tiến độ từng file của #075 tại các bề mặt đã có. Phạm vi #075 trong slice này dùng thông tin tiến độ/trạng thái hiện hữu và copy lỗi Inspector, không mở scope upload/retry API. Dùng tách empty/no results và giữ ngữ cảnh detail/Back của Studyield, cùng pattern pending/confirm. Chỉ áp dụng logic tương tác và cấu trúc thông tin với DS EduBranch. [Lucian #244](https://lucianlabs.dev/en/uxui-prompt/#244) · [Lucian #075](https://lucianlabs.dev/en/uxui-prompt/#075) · [Lucian #417](https://lucianlabs.dev/en/uxui-prompt/#417) · [Lucian #440](https://lucianlabs.dev/en/uxui-prompt/#440)

## Phương án Figma đã duyệt và phạm vi trình G7

- [ĐỀ-XUẤT] Đồng bộ cấu hình Manual Draft C vào frame 07.6, cập nhật 06.2 với CTA nhận xét và Challenge, đề xuất frame Dedicated Challenge của hai mode gồm pending/error/complete/back.
- [PO-ĐÃ-XÁC-NHẬN] Thứ tự thông tin 06.2, 06.3, 04.2b, hai state layout 1024 px của 05.1/05.9 và sidebar hẹp đi theo phương án đã duyệt. 04.2b có một nhận xét định tính tối đa 3.000 ký tự và giữ bộ lọc khi quay lại.
- [DỮ-KIỆN] Phạm vi ghi được PO phê duyệt tại G7. Readiness của thiết kế tiếp tục theo register và các điều kiện review. [Phạm vi ghi Figma](record.md#7-phạm-vi-trình-g7).

## Figma sau G7

[DỮ-KIỆN] Các cập nhật nằm trên page Screens, trong nhóm frame hiện hữu hoặc section trạng thái RCV-05 `775:8578`. Dùng lại sidebar, header, footer, Button, Field, badge và các biến từ Design System của file. Ảnh trước/sau ở `D:/CAPSTONE_2026/rcv05-evidence/2026-12-04-g7`, tên theo node. [EduBranch AI Screens](https://www.figma.com/design/6CtSgJPKo4jCIbB7WwCaWw?node-id=483-9634)

| Màn | Node sau G7 | Thiết kế đã đồng bộ |
| --- | --- | --- |
| 05.1 và 05.9 ở 1024 px | `775:8660` từ `483:11687`, `775:8801` từ `483:12622` | Header thu Search, thông tin case và CTA lịch sử trong vùng đọc, chart/legend xếp theo vùng nội dung, bảng cuộn trong khung. |
| Sidebar dưới 1024 px | `780:9536` ở 1023 px, `789:10081` và `789:10316` ở 390 px | Rail icon 72 px từ 768 đến 1023 px, giữ điều hướng theo ngữ cảnh Student. Dưới 768 px, mở drawer theo P0. Desktop khôi phục lựa chọn trong cùng phiên. |
| 06.2 và 06.3 | `483:13135`, `483:13362` | Trạng thái đi trước nội dung dài. CTA feedback/Challenge và nhận xét đi trước phần xem lại bài và phản tư. |
| 04.2b | `517:6602` | Định danh case và người nộp, bối cảnh ở rail, nút về queue, composer một lần với giới hạn 3.000. Các lớp minh họa đoạn đối thoại, điều hướng bài và lưu nháp được ẩn. |
| 07.6 phương án C | `775:8579` từ `483:16515` | Học phần, chế độ, tiêu đề và CTA tạo bản nháp. Phần cấu hình của bản thủ công dùng thông tin thao tác hiện hữu. |
| Dedicated Challenge · Branching | `778:8874`, `778:8980`, `778:9070`, `778:9170` | Câu hỏi, pending, lỗi/Thử lại, hoàn tất và Back về Journey Review. |
| Dedicated Challenge · Review | `778:9271`, `778:9377`, `778:9467`, `778:9567` | Câu hỏi, pending, lỗi/Thử lại, hoàn tất và Back về bài làm. |

[DỮ-KIỆN] Giữ HOLD ở `483:12093` và `483:12250`. Ví dụ tương tác ưu tiên thao tác tiếp theo, giữ ngữ cảnh Back và phục hồi quanh hành động đang thực hiện theo các pattern đã chốt trong Discover.

- [DỮ-KIỆN] Đăng ký dùng LanguageSwitcher hiện hành trên form để đổi VI/EN khi đang nhập tên khoa. Hợp đồng API đăng ký tiếp tục chỉ gửi các trường đã được hỗ trợ. Ảnh VI/EN nằm trong `browser-faculty-final` của gói G7.


## Đồng bộ remediation · 05/12/2026

| Màn | Đối chiếu trên candidate |
| --- | --- |
| 06.2 · `483:13135` | [DỮ-KIỆN] CTA xem phản hồi, CTA Challenge và badge AI-assisted nằm cùng nhóm trước bối cảnh và bài nộp. Giữ chỉ dẫn không chấm điểm và nút quay lại của luồng hiện hành. [Frame đã duyệt](../../../rcv05-evidence/2026-12-04-g7-independent/live-figma-483-13135.png) · [Chrome VI 1024](../../../rcv05-evidence/2026-12-05-remediation/chrome/vi-1024-06.2.png) |
| 06.3 · `483:13362` | [DỮ-KIỆN] Rail dùng vai trò giảng viên, trạng thái, học phần nếu API trả về và thời điểm nộp. E5 trả `lecturerId` và thời điểm gửi, dữ liệu đang dùng thiếu tên hiển thị giảng viên. Frame dùng vai trò và icon User Round `793:268`, counter theo giới hạn 3.000 hiện hành. Runtime đặt phản hồi trước bài làm và phản tư, có bối cảnh/vấn đề và mở đầy đủ đoạn dài bằng bàn phím. [Trước](../../../rcv05-evidence/2026-12-04-g7-independent/live-figma-483-13362.png) · [Figma sau](../../../rcv05-evidence/2026-12-05-remediation/figma-after-483-13362.png) · [Chrome VI 1440](../../../rcv05-evidence/2026-12-05-remediation/chrome/vi-1440-06.3-reviewed.png) |
| 04.2b · `517:6602` | [DỮ-KIỆN] H1 và breadcrumb theo variant Review Study. Ba phần trả lời giữ thứ tự, nhãn bắt buộc/không bắt buộc và rail bối cảnh. Frame và runtime dùng cùng thông báo gửi nhận xét một lần. [Trước](../../../rcv05-evidence/2026-12-04-g7-independent/live-figma-517-6602.png) · [Figma sau](../../../rcv05-evidence/2026-12-05-remediation/figma-after-517-6602.png) · [Chrome VI 1440](../../../rcv05-evidence/2026-12-05-remediation/chrome/vi-1440-04.2b-final-short-answers.png) |
| 05.1 / Shell | [DỮ-KIỆN] Câu hướng dẫn 05.1 dùng token `text/secondary` trên frame gốc `483:11687`, 1024 `775:8660` và hai biến thể 390 `789:10081`, `789:10316`. Runtime dùng `text-ink-secondary`. Drawer chuyển focus sang main khi chọn link, Escape trả focus cho nút mở. [Trước](../../../rcv05-evidence/2026-12-04-g7/figma-after-775-8660.png) · [Figma sau](../../../rcv05-evidence/2026-12-05-remediation/figma-after-775-8660.png) |

## Final UX Closure · 05/12/2026

| Màn | Nguồn và kết quả đối chiếu |
| --- | --- |
| 00.4 · `483:18286`, 00.5 · `483:18640` | [DỮ-KIỆN] Export live 1440 × 1024 của từng node trùng từng pixel với PNG repo. Reference thể hiện bố cục Auth gốc và chưa có nút VI/EN như runtime. Giữ reference Figma và ghi điều kiện cần PO. [00.4](../../../rcv05-evidence/2026-12-05-final-closure/figma-00.4.png) · [00.5](../../../rcv05-evidence/2026-12-05-final-closure/figma-00.5.png) |
| 04.2 · `483:15233` | [PO-ĐÃ-XÁC-NHẬN] Dùng inspector hiện hành từ queue. [DỮ-KIỆN] Phép đo với frame chi tiết độc lập chỉ phục vụ đối chiếu. Ảnh browser ghi inspector có lượt thật và focus khi mở. [Chrome](../../../rcv05-evidence/2026-12-05-final-closure/vi-1024-04.2-keyboard.png) |
| 04.2b · `517:6602` | [DỮ-KIỆN] Dùng export live 1440 × 1241 của biến thể đã duyệt. Ảnh đối chiếu cùng trạng thái Pending từ bài nộp thật. Reviewed được ghi riêng vì hiển thị nhận xét đã lưu. [Figma](../../../rcv05-evidence/2026-12-05-final-closure/figma-04.2b.png) · [Pending](../../../rcv05-evidence/2026-12-05-final-closure/visual-clean-suite/04.2b.app.png) |
