# Specification Quality Checklist: RCV-05

**Purpose**: [DỮ-KIỆN] Kiểm tra đầu ra G1 theo template Spec Kit, để PO hoặc reviewer đánh dấu.
**Created**: 04/12/2026 · **Feature**: [spec.md](../spec.md)

## Content Quality

- [ ] CHK001 Yêu cầu mô tả kết quả người dùng và ranh giới, lựa chọn thực thi nằm ở Plan/Contract.
- [ ] CHK002 Bốn user story độc lập về journey chính, dễ đọc cho người quyết định.
- [ ] CHK003 Các mục của template đã được điền và ranh giới G0 được trích nguồn.

## Requirement Completeness

- [ ] CHK004 AC có hành động, trạng thái và kết quả quan sát được.
- [ ] CHK005 Các quyết định còn mở có nguồn, nêu rõ phần không phụ thuộc và phần cần quay lại PO.
- [ ] CHK006 Có dữ liệu, trạng thái, role, quyền, Figma frame và dependency với AC.
- [ ] CHK007 Có tiêu chí đo được đối với width, locale, hành vi navigation và định tính.
- [ ] CHK008 Không mở phạm vi Auth Recovery/OAuth, chunk-view API, Admin domain hoặc các điều kiện RCV-06.

## Feature Readiness

- [ ] CHK009 Mỗi FR có AC và ca kiểm. Giữ acceptance trước đây và ghi rõ yêu cầu mới PROPOSED.
- [ ] CHK010 04.2b chỉ dùng hợp đồng nguồn có quyền. Design variant ghi rõ khác frame hiện hành để PO duyệt.
- [ ] CHK011 G0 và authorizations được ghi nguyên văn, không tự pass G1/G7 hoặc cấp quyền Figma/triển khai.

## Notes

[DỮ-KIỆN] Bản tự kiểm thấy 12 FR, 12 AC và 4 SC có thể truy vết. Câu hỏi route canonical, font và control API/behavior chưa chốt nằm trong Clarifications. PO đã duyệt đầu ra G1–G6 ngày 04/12/2026. Các ô do PO hoặc reviewer đánh dấu theo workflow. [Biên bản phê duyệt](../record.md)

