# Requirements Quality Checklist: RCV-02

**Purpose**: [ĐỀ-XUẤT] kiểm chất lượng yêu cầu/traceability trước implementation; không checklist product PASS.
**Created**: 2026-11-30. **Feature**: [spec.md](../spec.md). PO/namedreviewer đánh dấu, agent chỉ đề xuất assessment; chưa tự tick.

## Authority / consistency

- [ ] CHK001 TerminalA có nguồn PO/FND rõ và phân biệt legacy nullableDDL với runtime completion?
  - Đề xuất: spec Sources/Clarifications, contracts; no interimB, no auto normalization.
- [ ] CHK002 Explicit terminal flag/zerooptions và2–4options/nonterminal, validtarget/samecase/root/reachability/DAG được định nghĩa nhất quán xuyên AI/BE/FE?
  - Đề xuất: FR001–006/data-model; shared-child DAG được giữ, không root0/uniqueparent/outcome_text mới.
- [ ] CHK003 Spec không nhập requirement từ candidate code hoặc snapshot historical?
  - Đề xuất: PR103 chỉ evidence/selected reuse; TerminalB tests cần oracleA theo source.

## Completeness / testability

- [ ] CHK004 Mỗi US có independenttest/acceptancescenarios, mỗiFR/SC có task và meaningful test?
  - Đề xuất: tasks18/proofmatrix; no count-only/mock-only proof.
- [ ] CHK005 Invalid generation/publish/runtime có rõ rollback/no-partial-write/status/Outcome expectations?
  - Đề xuất: FR002–004, contracts/errorcompatibility; PGcount/state assertions.
- [ ] CHK006 Publish/edit locking và existing D5/INV01/ReviewStudy/edit-compatibility boundaries có rõ?
  - Đề xuất: US2, planphases3; không capretry/reasoningversioning scope creep.
- [ ] CHK007 Outcome/review/statistics/retry/history có expected identity/count/denominator, không broadenSQL che dữ liệu sai?
  - Đề xuất: US3/FR005/T014; existing statsquery regression only.
- [ ] CHK008 UI frames/states/width/locale/focus/error và API data source có đủ, không redesign/font/token/copy tự chọn?
  - Đề xuất: frameIDs live trongspec; existingstate/copy reuse, fourwidthsVIEN/noJSerror/screenshotsQG3.

## Data / gates / delivery

- [ ] CHK009 Inventory từng target readonly, fixture targetguard và authorization boundary trước repair có rõ?
  - Đề xuất: FR007/T002/T015; no userDB mutation, no DDL/data rewrite.
- [ ] CHK010 Sharedfile RCV01/03, one-writer compose và exactSHA retest/dependencyclose có thể đánh giá?
  - Đề xuất: planSynchronization/T016, H3 khác graphH, RCV01G6 chưa pass.
- [ ] CHK011 Author/SHA/candidate/merged/test/live/UI/postmerge status có tách và không tựDone?
  - Đề xuất: record/QAaddenda; QGs chính thức theo workflow.
- [ ] CHK012 Outputapproval khác G7implementation; known EN/font/datarepair blockers không bị tựwaive?
  - Đề xuất: record gate table, G7pending; QG4 baselinefailed giữ.

[DỮ-KIỆN] Tất cả proposed assessments chờ reviewer; `[x]` nếu có chỉ requirementsreview, không proof implementation. Analyze read-only trình ở closing gate.
