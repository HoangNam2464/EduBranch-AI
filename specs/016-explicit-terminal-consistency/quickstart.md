# Validation guide: RCV-02

[ĐỀ-XUẤT] Sau G7 mới implementation/reruncorrection. Dùng worktreefreshdevelop và **isolated DB mới**; recordexplicitDBtarget, readinessPG16, diff/SHA mỗi service, actualcommands/exits/assertions. Không chạy suite hardcodeDB cũ trước kiểm tra DB đó không tồn tại; không resetDBngười dùng/volumes. Newtestfixtures invalidgraph chỉ trongtestDB. Artifact `docs/qa/evidence/recovery-terminal/<run>/` sanitized.

## Commands sau implementation

Tại backend:
```powershell
npm run build
npm test -- --runInBand
npm run test:e2e -- --runInBand --testPathPattern='case-lifecycle-http|learning-flow-http|statistics-aggregation|attempt-publish-lock|case-access'
```
Tại ai-service (offline markers, không gắn key thật vào offline run):
```powershell
python -m pytest --ignore=tests/test_generation/test_live_flow2.py --ignore=tests/test_ingestion/test_live_flow1.py --ignore=tests/test_ingestion/test_ingestion_edge_live.py -q -o log_cli=false
```
Tại frontend:
```powershell
npm run lint
npm test
npm run build
npm run test:e2e -- branching-terminal-consistency.spec.ts
```
Tại repo root:
```powershell
node scripts/l10n-approval-check.mjs
node scripts/l10n-approval-check.mjs --release
```
[DỮ-KIỆN] Globalreleasechecker đangfailed, không được waive hoặc tựcopyapprove; testpass không tựcho commit/PR.

## Proof matrix

| Req / success | Cases / meaningful assertions |
|---|---|
| FR001/002,SC001 | explicitterminalpositive/sharedchildDAG; singleton terminal root; no terminal; null/omittedtarget dù cóterminalkhác; omitted/null/object options ở raw/schema/production/gateway, malformed nodes;1/5options; rootinvalid; cycle/orphan/out-of-index; assert AIvalidation+gatewayrejectbeforeINSERT và case/node/optioncounts unchanged |
| FR003,SC001/003 | edittext/target save→reload sameIDs/links; publish singleton terminal root/flagTRUEwithoptions/flagFALSEzerooptions/rootforeign/cycle/orphan/badcount rejectstatusunchanged; controlled publish/editinterleaving chứng minh graphchecked=graphpublished; D5/startAttempt race regression |
| FR004,SC002 | chosenNULL/dangling/crosscase/flagmismatch reject400, unchangedattempt/current/outcome/completed và reasoningcount/content rollback; validdecision→explicitterminal completewithcorrectID; experiencepayloadnoconsquence |
| FR005,SC002 | completedOutcome matches JourneyReview/terminalaggregate count/denominator; unfinishedattempt không ending; retrynewrow giữoldOutcome/history; keep queryis_terminalTRUE |
| FR006,SC003 | editor/analyzer/mapper sourcecases và realbackendbrowser editor/player/review/statistics; bốnwidths1024/1280/1440/1920 ×VI/EN, relevantdefault/loading/error/403/success, noJSerrors/screenshots/3–4reviewrounds; no pixelparityclaim cho fontconflict |
| FR007,SC004 | read-onlyinventory: casecount,status,terminalflags/options mismatch,null/crosscase links,rootmembership,orphan/cycles,completedoutcome validity; perDBidentity/time/counts+invalidIDs; noDDL/mutation/studenttext; unknownDBexplicitUNKNOWN; provenance/crosspackagehunks + independentrerunsameSHA |

[ĐỀ-XUẤT] Inventoryscriptparams ghi tronghelp sauimplementation; không đưa lệnhgiả nhưđã chạy. Chỉ đọcDBtargetđượcphép, queryrunreadonlytransaction. Nếu data cầnrepair: giữevidence vàtrìnhproposal riêng, không autocreate terminals/rewriteattempts. Offlineproviderstub hợp lệ khôngthay livegenerationproof củaRCV01.

## Integration / release sequence

[ĐỀ-XUẤT] RCV02 graphcontract/fixtures → compose RCV01 sourceguards sharedfiles; RCV03 H3 giữ riêng và compose graphHfixture sauonewriter handoff. Fullcombinedsuite exactrevision trước claimdependencyclosed/re-Analyze14. QG2 verifierkhácimplementer; QG5 actualPRHEAD; QG6 CodeOwner/POapproval; QG7 mergeddevelopretest. Không JiraDone từ approval/spec/testmock.
