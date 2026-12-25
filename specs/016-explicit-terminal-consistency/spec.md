# Feature Specification: RCV-02 — Explicit terminal xuyên luồng Branching Study

**Feature Branch**: `docs/capstone-recovery-audit` (outputs); implementation branch theo FND§7 chỉ sau G7.
**Created**: 2026-11-30. **Status**: G0 và outputs G1–G6 APPROVED bởi PO ngày2026-11-30; G7 APPROVED bởi PO ngày2026-11-30.
**Input**: PO duyệt G0 RCV-02 theo TerminalA và cho chuẩn bị batch G1–G6, giữ G7 riêng; không mở rộng phạm vi.

## Sources & scope

- [PO-ĐÃ-XÁC-NHẬN] TerminalA: “A — Bắt buộc explicit terminal node”; nguồn PO chat/PO-SCOPE-DECISIONS và record.md. FND§5,§6.2, feature-case-generation/case-review/branching-attempt; FEATURE-DECISION-TREE (FR-TREE-01/04, BR-TREE-02), FEATURE-BRANCHING-STUDY, DATA-MODEL và DECISION-TREE-MODEL được đọc theo heading/banners, source cao hơn thắng câu legacy “terminal path”.
- [DỮ-KIỆN] Parent BE-017/EBA-43, BE-018/EBA-44, QA-008/EBA-47; related generation/statistics/FE mapping trong record. Reuse invariant no cycle/orphan/cross-case,2–4options/nonterminal, explicit terminal flagTRUE+zerooptions, Outcome chỉ terminal; không tạo lại Master/Jira IDs.
- [DỮ-KIỆN] Live Figma file6CtSgJPKo4jCIbB7WwCaWw, Screens483:9634: editor03.4=483:13472, lifecycle03.6=483:13977, publish03.7=490:4811, outcome05.3=483:13012, JourneyReview05.4=483:11955, statistics04.3=483:15369. Frame text: mỗi option dẫn tới tình huống tiếp theo; topology tách situations/outcomes; publish yêu cầu mọi nhánh tới kết cục. ReadyForDev flag UNKNOWN. Figma read-only; không redesign, font/layout/token change.
- [ĐỀ-XUẤT] Scope sửa consistency graph/output/publish/runtime/FE indicators và tests; read-only data inventory. Không auto-normalization, migration, new API/node creation, grading, retry cap, mandatory reasoning, versioning, ReviewStudy lifecycle, auth/enrollment, CI/admin/log/migration hunks của PR103, ngoài scope RCV-01 sources/chunking/idempotency.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Draft/output có kết cục tường minh (Priority: P1)

[ĐỀ-XUẤT] Giảng viên nhận Branching draft có tình huống, các lựa chọn và node kết cục thật, không dùng lựa chọn thiếu đích làm kết thúc.
**Why this priority**: output sai không được trở thành dữ liệu có thể xuất bản hoặc làm lệch Outcome.
**Independent Test**: valid DAG explicit terminal; fixtures không terminal, null/missing/dangling target, sai số option, cycle/orphan, singleton terminal root và omitted/null/object options raw output. Test AI và gateway, không chỉ schema object có thể parse.
**Acceptance Scenarios**:
1. Given mỗi decision có2–4options trỏ node hợp lệ và reachable terminal0options, When validate/generate, Then chấp nhận; shared-child DAG vẫn hợp lệ.
2. Given null/missing target kể cả đã có terminal khác hoặc cây chỉ kết thúc bằng null, When validate/gateway nhận output, Then từ chối, không INSERT case/node/option.
3. Given output sai cấu trúc, When retry theo policy hiện hành hết lượt, Then lỗi hiện hành có kiểm chứng, không đổi model/giới hạn hoặc salvage bằng terminal giả. RCV-01 sở hữu việc bỏ canned fallback; đường production của gói này không được bypass validation.

### User Story 2 — Sửa/lưu và xuất bản đúng cây (Priority: P1)

[ĐỀ-XUẤT] Giảng viên sửa liên kết/node/options và xem chỉ báo cấu trúc phản ánh dữ liệu thật; publish chỉ thành công với toàn graph hợp lệ trên snapshot được bảo vệ khỏi edit đồng thời.
**Independent Test**: edit→save→reload giữ node/option IDs và links; HTTP trực tiếp bypass FE vẫn bị publish gate chặn graph invalid.
**Acceptance Scenarios**:
1. Given graph hợp lệ, When đổi target/text rồi save/reload, Then không mất cạnh, terminal flag nhất quán zerooptions; canvas/checklist không báo hợp lệ cho null target hoặc flag/options mismatch.
2. Given singleton root terminal, root ngoài case, cycle/orphan, wrong option count, flagTRUE có options hay flagFALSE zerooptions, When publish, Then reject và status không đổi; không chỉ đếm terminal flag.
3. Given concurrent authorized edit/publish, When transaction serialize, Then published graph chính là graph được kiểm; không làm hỏng D5 attempt lock hoặc thay lifecycle ReviewStudy.
4. Given legacy graph có lỗi ở node khác, When sửa node hợp lệ, Then giữ quy tắc edit compatibility hiện hành; publish luôn full validation. Không tự normalize/cấm mọi draft cũ ngoài policy đã có.

### User Story 3 — Đi đến terminal, review và statistics thống nhất (Priority: P1)

[ĐỀ-XUẤT] Student chỉ hoàn thành attempt khi đến node explicit terminal trong cùng case; JourneyReview và thống kê dùng cùng Outcome đó.
**Independent Test**: actual HTTP/PG từ case hợp lệ published → chọn→completed/outcome→review→statistics; negative corrupt-data chosen edge rollback.
**Acceptance Scenarios**:
1. Given option tới terminal flagTRUE/zerooptions, When chọn, Then currentNode/outcomeNode là node terminal, completedTRUE; review mở và statistics đếm đúng terminal.
2. Given null/cross-case/dangling chosen target hoặc terminal flag không khớp options, When chọn, Then reject và rollback: không completed/outcome giả, không reasoning residue hoặc progress mutation.
3. Given retry theo contract hiện hành, When bắt đầu attempt mới, Then lịch sử attempt cũ/Outcome giữ nguyên; không thêm retry cap khi OPD004 còn OPEN.
4. Given EXPERIENCE chưa tới terminal, When đọc payload/UI, Then consequence vẫn ẩn theo FND; sửa terminal không mở grading hay mandatory reasoning mới.

### User Story 4 — Inventory dữ liệu và bằng chứng tích hợp (Priority: P2)

[ĐỀ-XUẤT] Reviewer biết phạm vi dữ liệu đã kiểm và nguồn code được hợp nhất; không sửa dữ liệu cũ để làm test xanh.
**Independent Test**: read-only inventory từng DB đích có định danh môi trường, grouped invalid types và counts; synthetic invalid fixtures chỉ trong DB riêng.
**Acceptance Scenarios**:
1. Given DB đích chưa inventory, When chuẩn bị deploy/repair, Then không normalize; inventory ghi status/terminal/link/outcome violations, không xuất student text/secrets.
2. Given invalid legacy records, When báo cáo, Then giữ dữ liệu, lập repair proposal riêng và chờ quyền; không tự thêm terminal hoặc đổi outcome lịch sử.
3. Given correction tests pass trên candidate, When tổng kết, Then ghi exact revision/commands/exit và independent verification; RCV-01 G6 chỉ được xem lại sau dependency được đóng bằng code/tests, không do PO mới duyệt G0.

### Edge Cases

[ĐỀ-XUẤT] NULL/omitted/malformed target, malformed/missing options, singleton root terminal không child, terminal flag/options mismatch, self/multi-node cycle, orphan, shared-child DAG, root không thuộc case, cross-case edges, invalid target indices,1/5options, stale/concurrent edit, corrupt published data, repeat choose/completed attempt, rollback, retry history. Không thêm rootindex0 bắt buộc, unique-parent constraint, field outcome_text mới hoặc length/SLA chưa có nguồn.

## Requirements *(mandatory)*

- **FR-001** [PO-ĐÃ-XÁC-NHẬN; TerminalA,FND§5]: Branching hợp lệ có root và ít nhất một child node (FR-TREE-01), tức ≥2 nodes, và ≥1 explicit terminal. Mỗi node trong AI wire phải có `options` array tường minh; chỉ `options: []` mới biểu diễn terminal, không field omitted/null/object. Terminal flagTRUE ⇔ zero outgoing options; mỗi decision có2–4options, mọi option tồn tại trỏ node cùng case; NULL/missing target không phải lối kết thúc.
- **FR-002** [ĐỀ-XUẤT; FND§5,FR-GEN-03/04]: AI và gateway enforce root hợp lệ/reachable/DAG/no cross-reference, option shape/bounds và TerminalA trước persistence; gateway reject malformed output không có partial rows. Giữ retry/error contract hiện hành, không fallback giả.
- **FR-003** [ĐỀ-XUẤT; BE017/018,FND§4/5]: Edit giữ compatibility/scope hiện hành, links/IDs không mất sau save/reload; publish kiểm full graph/flag coherence trên locked current snapshot, không đổi lifecycle/ownership/attempt immutability hoặc ReviewStudy.
- **FR-004** [PO-ĐÃ-XÁC-NHẬN; FND§6.2,feature-branching-attempt]: Chỉ reached explicit terminal mới completed và outcome terminal; invalid chosen transition rollback cả reasoning/progress, không fallback outcome=current decision; current/target phải thuộc case. EXPERIENCE vẫn không lộ consequence.
- **FR-005** [ĐỀ-XUẤT; BE028,DATA-MODEL]: Review/Outcome/statistics dùng terminal node thật, counts/percent có denominator đúng theo contract hiện hành; giữ query terminal filter, không broaden để hợp thức hóa decision outcome; retry giữ lịch sử.
- **FR-006** [ĐỀ-XUẤT; Figma03.4/03.7/05.3/05.4/04.3,AGENTS9/12]: FE analyzer/editor và mapper projections không coi invalid tree hợp lệ; terminal representation sau local edit/save/reload nhất quán. Dùng tokens/copy hiện có, VI/EN single-language; không redesign hoặc tự approve EN.
- **FR-007** [ĐỀ-XUẤT; PO G0,policy§7/8]: Data inventory read-only trước mọi repair; no migrations/automatic normalization. Record candidate author/SHA, hunk scope, exact integrated tests và dependency ordering; chưa có proof giữ NOT VERIFIED.

### Key Entities

[DỮ-KIỆN] Case root/status/mode; CaseNode case_id/is_terminal; CaseOption node_id/next_node_id; BranchingAttempt current_node_id/outcome_node_id/is_completed; StudentReasoning; aggregate projections. Không schema mới; wire AI terminal biểu diễn bằng options rỗng, không field flag mới bắt buộc. DATA-MODEL/contract chi tiết trong design artifacts.

## Success Criteria *(mandatory)*

- **SC-001** [ĐỀ-XUẤT]: Negative graph matrix bị chặn cả AI/gateway/publish; failed generation/publish không partial data/status changes; shared-child DAG hợp lệ pass.
- **SC-002** [ĐỀ-XUẤT]: HTTP/real-PG valid journey kết thúc tại explicit terminal, Outcome/review/statistics đối chiếu khớp; invalid chosen edge rollback có count/state assertions; retry lịch sử giữ.
- **SC-003** [ĐỀ-XUẤT]: Editor save/reload giữ liên kết; invalid graph không hiện valid/publish-ready; bốnwidths1024/1280/1440/1920, VI/EN và relevant loading/error/403/success states, no console errors; không pixel-parity sign-off cho conflict font/layout ngoài scope.
- **SC-004** [ĐỀ-XUẤT]: Inventory từng DB đã truy cập có counts/violations và explicit unknown environments, không mutation; independent reviewer cùng SHA kiểm actual commands/exit; release/postmerge chỉ theo QGs, không claim toàn dự án ready.

## Clarifications

### Session 2026-11-30

- [PO-ĐÃ-XÁC-NHẬN] “A — Bắt buộc explicit terminal node”; “Duyệt G0 RCV-02 theo Terminal A đã chốt và cho chuẩn bị batch G1–G6. Giữ G7 riêng theo workflow.” Full quote ở record.md.
- [DỮ-KIỆN] Câu legacy “NULL if terminal” không cho phép decision optionNULL kết thúc attempt theo TerminalB: terminal0options và reached-terminal review rule giải quyết cùng PO TerminalA. Schema nullable DB có thể tồn tại cho dữ liệu cũ, không bắt buộc migration/dropcolumn. Không hỏi lại A/B.
- [DỮ-KIỆN] Scope/roles/data/failure/UX/constraints/testability rõ theo sources; không câu hỏi nghiệp vụ mới cho correction. RCV01 source guard, DEC02/03, R01font, ENapproval và data repair ngoài scope không tự quyết. Nếu inventory phát hiện record cần sửa, dừng riêng repair và trình PO; không đổi requirements trong implementation.
