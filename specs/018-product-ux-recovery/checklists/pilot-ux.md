# Pilot UX Checklist: RCV-05

**Purpose**: [DỮ-KIỆN] Rà soát chất lượng yêu cầu tại G4. Mục này để PO hoặc reviewer đánh dấu dựa trên Spec, Plan và Verification.
**Created**: 04/12/2026 · **Feature**: [spec.md](../spec.md)

## Ngữ cảnh, thông tin và hành động

- [ ] CHK101 Yêu cầu có nói rõ Student nhận biết lần làm, trạng thái, CTA và đích sau khi ấn trong các trạng thái 0/1/nhiều thay vì chỉ yêu cầu hết tràn? [AC-01–03, V01–02]
- [ ] CHK102 Yêu cầu 06.2/06.3 phân biệt đang chờ, đang phản tư và đã lưu theo đúng status nguồn, có Back đúng case? [AC-04, V03]
- [ ] CHK103 Có tiêu chí để phân biệt cả hai Challenge mode, pending/retry/skip/complete, zero grading và cap? [AC-05, V04]
- [ ] CHK104 Có thể kiểm rõ thủ công/AI và phản hồi thiếu nguồn; visual hierarchy Editor đủ cụ thể mà vẫn giữ trạng thái lifecycle? [AC-06, V05]
- [ ] CHK105 Nhãn Statistics nêu đúng hai nhóm trong dataset và không thêm chỉ số mới? [AC-09, V07]

## Quyền, dữ liệu và phục hồi

- [ ] CHK106 04.2b nêu rõ dữ liệu hiện có, nguồn + binding, owner/non-owner, route roles, bad/missing ID và kết quả khi response cũ? [AC-07, V06]
- [ ] CHK107 Một lần gửi, duplicate, thành công rồi refresh lỗi, retry giữ nội dung và filter queue được phân biệt? [AC-08, V06]
- [ ] CHK108 Có tránh nhầm thiếu dữ liệu với rỗng/thành công và giữ nghiệp vụ đã nghiệm thu? [AC-02/04–08/11, V01–V06/V08]
- [ ] CHK109 Các control 04.2b chưa có hợp đồng, canonical route, PSD-07/08, RCV-06 được giữ khỏi task triển khai hiện tại? [Clarifications, Existing Feedback]

## DS, responsive, accessibility và VI/EN

- [ ] CHK110 Đã ghi mức hierarchy, icon/button, tiêu đề, spacing, card/table/form/legend và trạng thái cần kiểm với DS, nguồn frame và điều kiện duyệt Figma? [Design, AC-11]
- [ ] CHK111 Có 4 desktop viewport × VI/EN, sidebar compact dưới 1024, table scroll nội vùng và 390 px quan sát bổ sung? [SC-001/003, V01–V08]
- [ ] CHK112 Có yêu cầu focus, Tab, radio, ESC, tên điều khiển, lỗi gắn field và reduced motion theo từng màn? [AC-02/10/11, V01/V08]
- [ ] CHK113 Có quy tắc 0/1/nhiều và kiểm L10N schema, registry ownership, copy PROPOSED và release gate sau PO duyệt? [AC-12, V09]
- [ ] CHK114 Có test loading, empty, no results, lỗi, 403/404, thành công và test phục hồi cho những màn mà state tương ứng có thể xảy ra? [AC-04/05/07/08/11, V03/V04/V06/V08]
- [ ] CHK115 Có lưu screenshot/diff đúng SHA, dữ liệu thật, giới hạn provider, review độc lập và walk-through ba role? [Quickstart, QG1–QG7]

## Notes

[DỮ-KIỆN] PO đã duyệt hồ sơ đến G6 ngày 04/12/2026. Dữ kiện Discover dùng làm mốc so sánh. Checklist này chưa phải xác nhận visual hay browser của sản phẩm tương lai. Câu EN của M02 và Statistics được đề xuất trong Design, registry vẫn theo QG4.

