# Research: các lựa chọn kỹ thuật cho RCV-05

**[DỮ-KIỆN]** Đặt câu hỏi kỹ thuật theo G2/G3 rồi đối chiếu source và evidence của đúng HEAD. Các quyết định nghiệp vụ mở nằm trong [Clarifications](spec.md#clarifications).

## R-01 · Hợp đồng cho 04.2b

- **Decision** [ĐỀ-XUẤT] Dùng E3 đọc đúng submission, E7 giới hạn theo case để lấy bản ghi và trạng thái, Case Detail cho bối cảnh và E6 cho ghi nhận xét đã duyệt.
- **Rationale** [DỮ-KIỆN] Gateway QA owner trả 200 ở cả ba read, có dữ liệu và các field cần thiết. E7 có endpoint với `caseId` và một query lọc owner. E6 đã có one-target và khóa duplicate. [Chi tiết](contracts/existing-feedback.md)
- **Alternatives** [DỮ-KIỆN] Dùng cache từ queue không bao phủ reload/direct link và kiểm quyền. Gọi E7 không filter là tải dữ liệu rộng hơn mức cần. Thêm endpoint chi tiết hoặc dữ liệu transcript đòi thay đổi scope. Các phương án này chỉ được xem xét nếu mục tiêu thay đổi.

## R-02 · Reflow và keyboard

- **Decision** [ĐỀ-XUẤT] Reflow theo vùng chứa lịch sử/cột, giữ scroll trong vùng thật sự cần thiết, dùng radio native hoặc mô hình có hành vi tương đương, chỉ CTA hiện hành ghi. Giữ compact sidebar theo R01/P0 và khôi phục lựa chọn desktop.
- **Rationale** [DỮ-KIỆN] Nội dung ở 1024 px mất 300 px cho shell và lề theo DOM Discover. Attempt row có CTA văng và legend bị ép. Keyboard hiện nhận focus A nhưng ArrowDown không chuyển. Reflow và radio có thể điều chỉnh với stack và DS hiện tại.
- **Alternatives** [DỮ-KIỆN] Cắt CTA, thu font hoặc ẩn label làm giảm khả năng nhận biết. Thay layout 05.2 một/hai cột hoặc đổi hành vi xác nhận phụ thuộc PSD-07/08. Gói này giữ cấu trúc điều khiển đã có.

## R-03 · Chọn pattern thiết kế và copy

- **Decision** [ĐỀ-XUẤT] Áp dụng empty/no results tách biệt và quay lại đúng ngữ cảnh như Studyield. Dùng Lucian #244/#417/#440 cho focus, active nav và CTA đầu tiên, tham chiếu #075 cho phân biệt upload/indexing trên bề mặt hiện có.
- **Rationale** [DỮ-KIỆN] Những pattern này giải quyết hành vi đã tái hiện, dùng được với Field/Button/Dialog/ErrorState/EmptyState đang có. M02 được khắc phục bằng câu trung lập trên banner sau khi vòng 2 hoàn tất. Bỏ qua sớm giữ transcript vòng 1 và Back. Tên nhóm thống kê kiểm tra với dataset thật.
- **Alternatives** [DỮ-KIỆN] Port code/asset ngoài, đổi màu/font toàn cục, animation hoặc UI dependency gây lệch DS hoặc cần ủy quyền mới. Mẫu Studyield có AGPL, Lucian có MIT, phạm vi hiện tại tham chiếu hành vi. [Design](design.md)

## R-04 · Trạng thái và phụ thuộc kiểm thử

- **Decision** [ĐỀ-XUẤT] Phân tách browser real gateway, ca ngắt mạng có điều khiển và lane provider thật. Dùng screenshot/DOM + request status và perf scope đủ dựa theo workflow, reviewer không trùng implementer.
- **Rationale** [DỮ-KIỆN] Discover có bằng chứng provider offline, session đã lưu và mock transport được gắn nhãn. Chúng xác nhận UI và phục hồi trong scope, không xác nhận khả năng sinh hoặc semantic model.
- **Alternatives** [DỮ-KIỆN] So ảnh Figma hoặc unit test riêng chỉ chứng minh một lớp. Chạy thử production provider ngoài quyết định hiện hữu mở scope ngoài RCV-05. [Verification](quickstart.md)

