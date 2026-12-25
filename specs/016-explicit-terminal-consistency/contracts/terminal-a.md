# Contract reconciliation: TerminalA

[PO-ĐÃ-XÁC-NHẬN; TerminalA,FND§5/6.2] Terminalnode explicit, flagTRUE và0options; decision2–4options với target samecase. Valid generated/published graph có root+≥1child (FR-TREE-01, min2nodes), root/reachability/DAG; sharedchildallowed, singleton terminal root bị từ chối. Draft edit compatibility giữ; không thêm complete-at-start. Không null-target kết thúcdecision. NullableDB giữ nguyên; không migration.

| Existing interface | Change / invariants | Error compatibility |
|---|---|---|
| AI internal generation output | Mỗi node bắt buộc có options array explicit, terminal chỉ `options: []`; omitted/null/object options không tự thành terminal; mọi option next_node_index validnonnull; schema+productionstrict đềuA | Existing structured validation/retry/exhaustion mapping giữ; invalidoutput không success |
| POST `/api/v1/cases/generate` gateway | Outputgraph min2nodes và raw options shape validate trướcINSERT; chỉDRAFT hợp lệ, no partialrows | Invalidupstreamtree502 theo gatewaycontract; sourceinput/readiness mapping thuộcRCV01 giữ |
| PUT `/api/v1/cases/:id/nodes/:nodeId` | UUIDtarget nonnull hiện hành; unchanged optionIDs/links, terminalflag derived zerooptions; editcompatibility giữ | Invalidedit400, ownership403/status guards hiện hành; no newCRUDAPI |
| PATCH `/api/v1/cases/:id/status` | Publishfullgraph under caselock/current snapshot, không chỉCOUNTflag; lifecycle/ReviewStudy/D5 giữ | Existing badgraph400, role403, race409; rootmissing error giữ contract403 hiện hành nếu không được thay riêng |
| Attempt start/choose existing routes | root/current/selectedtarget samecase; targetterminal coherent0options mớicompleted; invalid step rollback | Existing invaliddata/transition400, role/owner403, missing404; no409 businessrule mới |
| Attempt detail/review + statistics existing read APIs | outcome_node_id làterminalthật, no schema shape change; statsfilterterminal giữ | Không silent remap decisionoutcome hoặc autoenroll |

[ĐỀ-XUẤT] Không thay publicresponse envelope, timeout/retrypin, idempotencydurability, material/chunking, role/cap/reasoning requirement. Tests assert theo currentcontracts; codecandidate không phải nguồnphêduyệt.

## UI contract

[ĐỀ-XUẤT; Figma03.4/03.6/03.7/05.3/05.4/04.3] Graphindicator tách situation/outcome đúngflag/options; incomplete/malformedtarget không valid/publish-ready. Save/reload không mấtedges. PlayerOutcome/review chỉ khi servercompletedterminal; error dùngstate/copy/token hiện hành; no newlayout/font/iconflow. VIdefault vàENsinglelanguage, không tựapproveEN. Branching modeonly; ReviewStudy/nodecreationAPI ngoàiscope.
