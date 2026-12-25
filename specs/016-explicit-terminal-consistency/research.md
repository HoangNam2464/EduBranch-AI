# Research: RCV-02

[DỮ-KIỆN] Research độc lập read-only và main đối chiếu baseline1c7f735/candidate6260d85, FE và Figma live; không code/test/DB mutations trong research.

## Decision: explicit terminal thay null-path ending

[PO-ĐÃ-XÁC-NHẬN] TerminalA + FND§5/6.2: terminalTRUE/0options; decision2–4options dẫn tới node; Outcome là terminal. Legacy FND line “orNULL ifterminal”/nullableDDL không override lời PO hoặc cho phép decision node trở thành Outcome. Alternatives considered: giữB hoặc bổ sung terminal tự động đều không được duyệt. [ĐỀ-XUẤT] Contract valid graphs reject missing/null option target; nullable DB giữ nguyên cho compatibility/inventory, không normalization tự động.

## Decision: AI và gateway cùng enforce trước persistence

[DỮ-KIỆN] `decision_tree.py:124–129` gọi graph với strict_option_boundsFalse; tree_validator162–175/202–211/278–287 coi null làterminalpath. Generator prompt239–241/269–271 cho null; mock314–353 có0terminal và node1option, bypassstrict. Gateway case.service84–146 chỉ root/index rồi persistnull. [ĐỀ-XUẤT] Schema/validator/prompt nhất quánA; bỏ implicit terminal từ options default_factory: mọi node phải có array explicit, omitted/null/object reject ở raw schema/gateway; mọi production output validated, gateway chặn invalid trướcINSERT. RCV01 bỏ canned fallback, không tạo fallback mới ở đây. Alternatives: schema-only, FE-only, trustAI không đủ boundary defense.

## Decision: giữ valid DAG semantics, không invent constraint

[DỮ-KIỆN] Source hiện có >=2node ở AIschema và FEATURE-DECISION-TREE FR-TREE-01 yêu cầu root+≥1child cho valid Branching graph; không bắt rootindex0 cho mọi BEgraph, uniqueparent hoặc outcome_text mới. [ĐỀ-XUẤT] Giữ shared-child DAG, validroot/min2nodes theo FR-TREE-01 và existingcontract, no cycle/orphan/crosscase. Tránh tự ép graphthành strict-tree hoặc thêm length/SLA. Dễ kiểm bằng positive fixture sharedchild bên cạnh negative graph matrix.

## Decision: publish lock và runtime chosen-edge guard

[DỮ-KIỆN] updateCaseNode đã FORUPDATE case (case.service449–475), publish612–625 chỉroot+COUNTflag trướctransaction; runtime306–331 null completes/currentdecision, flagTRUE chưa checkzerooptions. Stats235–259 filteris_terminalTRUE phù hợpA. [ĐỀ-XUẤT] Publish full snapshot dưới cùng caselock; runtime root/current/target samecase+flagcoherence, invalid rollback cảreasoning. Không fullgraphvalidation mỗi GET; authority boundarypublish và selectededgeguard đủ cho flow, legacyinventory báo riêng. Statistics không broadenSQL. Preserve D5attemptlocking/INV01/consequencehiding.

## Decision: FE indicators theo graph contract

[DỮ-KIỆN] caseTree.ts chỉ kiểm truthynextNodeId nên null không dangling; outcomes đếmflag nhưng terminalwithoptions chưa issue. CaseReviewPage local add/removeoptions chưa deriveflag, mapper đã mapflag/outcome. [ĐỀ-XUẤT] Fix analyzer và local derivedterminal, giữ issuekeys/copy/tokens; test existingmappers chứ không rewrite mapper/player/statquery khi chưa có gap. Figma03.4/03.7 nói nextsituationrequired/mọi nhánh kết cục,05.3Outcome và05.4JourneyReview,04.3stats; frame IDs trongspec. No designmutation.

## Decision: selective candidate + one writer

[DỮ-KIỆN] PR103 helper có DAG/checks nhưng null/undefined=terminal, malformedoptions→[] và thiếu2–4bounds; candidate DTO/publish/test oracle mởB. [ĐỀ-XUẤT] Reuse idea/hunks đúngA sau source review, không wholecommit/branch. Ghi authors từgitshow, không suy assignee. RCV01 sharedservice/generator/tests; RCV03 sharedPGfileH3/graphfixture: sequence và fullsuitecompose proof cần thiết. RCV01 G6High không được khép chỉ do cóplan016.

## Remaining boundaries

[CHƯA-QUYẾT] Môi trường ngoài local chưa inventory, chưa có quyền repair records; ENapproval/fontlayout chưa chốt. Không chặn chuẩn bị boundedplan vì correction không phụ thuộc chọnB/stack/token mới; dependent repair/visualrelease giữblocked riêng. FEATURE-DECISION-TREE còn NULL wording cần reconcile trong allowlist, không bỏ sót living spec. Không câu hỏi PO mới cần hỏi lạiA/B.
