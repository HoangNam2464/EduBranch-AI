# Requirements Quality Checklist: 015-enrollment-access-qa

**Purpose**: [ĐỀ-XUẤT] chất lượng yêu cầu để PO/named reviewer review, không product test checklist.
**Created**: 2026-11-30. **Feature**: [spec.md](../spec.md). Không agent tự đánh[x]; proposed assessment dưới mỗi item không phải approval.

## Completeness / clarity / traceability

- [ ] CHK001 Phạm vi bounded, parent master/Jira IDs và authority sources có rõ trong spec Sources?
  - Đề xuất: đủ mapping; candidate code là evidence, không normative approval.
- [ ] CHK002 Mỗi story có independent acceptance và requirement/SC đo được, gồm negative/failure states?
  - Đề xuất: xem scenarios, FR/SC và quickstart proof matrix; không unit count thay acceptance.
- [ ] CHK003 Contract fields/statuses/permissions có nguồn, không invent route/value/length/SLA?
  - Đề xuất: contracts link candidate/source, no new APIs/schema/stack.
- [ ] CHK004 Quyền và exception được diễn đạt nhất quán giữa spec/plan/tasks, không giảm security để test xanh?
  - Đề xuất: review role matrix/guard và no unauthorized writes.
- [ ] CHK005 Open decisions/dependency có boundary rõ, không interim choice hay tự approve?
  - Đề xuất: xem Clarifications và record; G0 không phải G7.
- [ ] CHK006 UI/locale scope và tiêu chí bằng chứng phân biệt API/offline/live/browser, đúng single-language?
  - Đề xuất: quickstart; UI không có ảnh/actualbackend giữ NOT VERIFIED; EN approval là gate riêng.
- [ ] CHK007 Mỗi FR/SC có task/file và meaningful test tương ứng, không orphan task hoặc scope creep?
  - Đề xuất: task IDs trace tại descriptions; reviewer kiểm lại cross-artifact.
- [ ] CHK008 Cleanup/fixture/data/privacy constraints và thất bại infrastructure có xác định?
  - Đề xuất: isolated test target, không DB người dùng/secret artifacts, readiness/exit kiểm được.
- [ ] CHK009 Tác giả/SHA/evidence cũ và recovery, Jira assignee, retest/postmerge status có tách rõ?
  - Đề xuất: record + recovery report + contribution overlays, no fabricatedmemberwork.
- [ ] CHK010 Gates/authorization/no-Done-without-proof và file whitelist có đủ để implementer không tự mở rộng?
  - Đề xuất: plan allowlist, tasks dependency, record G7pending/QGunverified.

## Review limits

[DỮ-KIỆN] Chưa PO/named reviewer tick; không coi đủ tài liệu là passed G4. Analyze read-only báo tại closing message, không lưu thành report tự động để giữ mechanics skill.
