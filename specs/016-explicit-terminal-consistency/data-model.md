# Data Model: TerminalA

[DỮ-KIỆN] Sources FND§5/6.2, DATA-MODEL, migrations hiện hành; **không schema migration**.

| Entity | Fields / relationship | TerminalA constraint |
|---|---|---|
| Case | root_node_id, learning_mode, status, course_id | Valid generated/published Branching graph có root+≥1child (FR-TREE-01), singleton root terminal không hợp lệ; Branchingroot thuộc đúngcase; publishedgraph fullvalid; ReviewStudy không cây, giữ branch riêng |
| CaseNode | id, case_id, is_terminal, situation, node_index | TerminalflagTRUE ⇔ optionscount0; decision2–4options; reachablefromroot |
| CaseOption | node_id, next_node_id, text/consequence | Mỗi option tồn tại có target node cùngcase; nullableDDL không hợp thức hóa nullruntimecompletion |
| AI wire output | root_node_index, nodes[].options[], next_node_index | Mỗi node phải có options array explicit; node terminal chỉ `options: []`, omitted/null/object không được default thành terminal; option target validindex required; không thêm wireflag/outcome_text mới; min2nodes theo FR-TREE-01/currentcontract |
| BranchingAttempt | case_id,current_node_id,outcome_node_id,is_completed,attempt_number | completed chỉ tại explicitterminal; outcome/current terminalsamecase; retry tạo rowmới không đổi rowcũ |
| StudentReasoning | attempt_id,node_id,selected_option_id,reasoning_text | Invalidtransitionrollback không dư selection hoặc đổi reasoning; consequence reveal chỉREVIEW |
| Inventory artifact | environment/run/date/revision/counts/invalidIDs | read-only SQL/query; không text/sensitivecredentials, no mutation |

[ĐỀ-XUẤT] Terminal flagged node cóoptions hoặc nonterminalzerooptions là invalidpersistedgraph; generatedwirederivesflag khi persist. DAGsharedchild hợp lệ, khônguniqueparent. Failedgeneration/publish/step không partialrows/status/outcome. Không reset legacyattempts; inventory invaliddata chỉ tạo proposalrepair riêng. Selectededgeruntimeguards bảo vệ data bypass chứ không tựnormalize.
