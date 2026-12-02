# RCV-01 — Change record

## Discover

[DỮ-KIỆN 2026-11-30] Audit worktree `docs/capstone-recovery-audit`, HEAD `1c7f735e5bf011b015a34836f75d98c9dafe6aa8` (origin/develop tại lần fetch). Product code chưa sửa. Parent FE-007/EBA-35, BE-015/EBA-41, BE-012/EBA-25, QA-007/EBA-46. Nguồn và T/I/V: báo cáo audit `docs/audits/RECOVERY-2026-11-30.md` (nhánh `docs/capstone-recovery-audit`, mục R-01) và CSV AC (LIVE-nn là locator audit, không phải AC chính thức).

Candidate không phải develop: #102/db37599; AI 908df48→e9dc9a6→d322d9a; FE bc371ac. Preserve original author, original SHA và recovery adaptations riêng; không merge cả nhánh dài.

## Approval — lời PO nguyên văn

- [PO-ĐÃ-XÁC-NHẬN 2026-11-30] “Duyệt G0 RCV-01 và RCV-03”. Câu hỏi đã nêu RCV-01: generation có nguồn, tận dụng #102/d322d9a/bc371ac, chuẩn bị outputs Spec Kit batch G1–G6, trình G7 riêng trước sửa code.
- [PO-ĐÃ-XÁC-NHẬN 2026-11-30] “A — Bắt buộc explicit terminal node”. Không suy ra G0 cho RCV-02 hoặc approval implementation.

## Gate log

| Gate | Trạng thái | Bằng chứng / giới hạn |
|---|---|---|
| G0 | APPROVED bởi PO (`2026-11-30`) | Quote trên; đúng bounded RCV-01 |
| G1–G6 | APPROVED bởi PO (`2026-12-01`) | PO Nguyễn Hoàng Nam phê duyệt G6 trên `6b007685` (`SPEC014_9_BUNDLE_SHA256 = 9428ac4147ef9a6aa91dc9498bd58972a2f87c9daece7506e22e80968e79bda2`) |
| G7 | AUTHORIZED bởi PO (`2026-12-01`) — Đã thực thi `T001`–`T015` + `QG1`/`T013`/`T014` | Nhánh `fix/grounded-generation-rebased` (chưa commit/push/PR), đúng `42` files allowlist + `specs/014` + `docs/qa/evidence/recovery-generation/` |
| QG1 | **PASS WITH CONDITIONS — PO ACCEPTED** (`2026-12-01`) | BE build/unit `463/463`, BE PG16 E2E `413/413` (`8/8` PG suites, `0` PG skip; `5` `QA_LIVE` suites / `43` tests `NOT VERIFIED`), DB-absent guard `exit 1`, AI pytest `183/183`, FE lint/test `357/357`/build, L10N test `26/26` + dev `exit 0` |
| Live T014 | **PASS WITH CONDITIONS — PO ACCEPTED** (`2026-12-01`) | Real PG16 + MinIO + FastAPI + Backend + Frontend + `gemini-embedding-001` (768d) + `gemini-3.5-flash` (ZERO mock): ingestion `201/3 chunks/768d`, negative `422` BE & AI, live API `201 DRAFT` (`8` nodes, Terminal A, `17` exact source facts, `audit.sourceChunksCount = 3`; cold-start attempt #1 observed `504` with `0` partial DB rows), live UI `201 DRAFT` (`03.2` `stepRetrieve` `count=1` + `03.4`); không suy diễn sang các live suites khác vẫn `NOT VERIFIED` |
| QG2 / QG3 | **PASS WITH CONDITIONS — PO ACCEPTED** (`2026-12-01`) | Independent Technical & Visual Reviewer (Carbon High) xác minh trên `ALL_53_SHA256 = cbb310b7...` (`0` Critical/High, `0` blockers, `70/70` BE unit, `135/135` BE PG16 security/lifecycle/RCV-03, `80/80` AI PG16 retrieval/fail-closed, `22/22` FE specs, `192` Playwright PNGs + `4` Live PNGs ngoài Git); đóng chính thức nghĩa vụ `AI Studio 03.2 / stepRetrieveNone` từ PR `#107` |
| QG4 | **PASS — PO ACCEPTED** (`2026-12-01`) | PO Nguyễn Hoàng Nam trực tiếp phê duyệt `6/6` key `L10N-A` trong `docs/l10n/shared-copy-review.md` (`SHA256 = 9214688a29c198f2e5253aa2941b692b7ad027ca6f244ca9e2c4433bc7bdba64`); `l10n-approval-check.mjs` dev & `--release` đều **`exit 0`** (`2047 en keys, 2077 registered, 2047 approved, 0 errors, 30 STALE warnings`); `41/42` file còn lại bất biến `100%` |
| QG5–QG7 | **AUTHORIZED FOR COMMIT/PUSH/PR (`QG5` IN PROGRESS)** | PO cấp quyền commit, push `fix/grounded-generation-rebased` và mở PR vào `develop`; chưa tự merge (`QG6`), chưa chuyển Jira Done (`QG7`) |

## Tool provenance

[DỮ-KIỆN] Spec Kit 1.4.0 hiện có; launcher `specify` lỗi uv canonicalize. Thực hiện mechanics skill bằng scripts PowerShell sẵn: resolve-template, check-prerequisites, setup-plan, setup-tasks. `.specify/extensions.yml`: installed bug, hooks `{}`; không mandatory hook. Dùng SPECIFY_FEATURE_DIRECTORY tường minh; trường BRANCH trong JSON resolver là feature key, Git branch thực là dòng Discover. Không init/upgrade hoặc sửa constitution.

## Approval update — 2026-11-30

[PO-ĐÃ-XÁC-NHẬN] PO nguyên văn: “Duyệt outputs G1–G6 của RCV-03 theo phạm vi đã báo cáo. Duyệt G0 RCV-02 theo Terminal A đã chốt và cho chuẩn bị batch G1–G6. Giữ G7 riêng theo workflow. RCV-01 chưa thông qua G6 toàn gói khi dependency High chưa được giải quyết. Tiếp tục các phần độc lập đã được ủy quyền, không mở rộng phạm vi.”

RCV-02 G0 đã được duyệt để chuẩn bị outputs riêng tại spec016; dependency High chỉ hết khi correction được implement/verify đúng gates. RCV-01 G6 toàn gói chưa qua, G7 vẫn PENDING.

## Dependencies / authorization (Historical snapshot 2026-11-30 — Superseded by 2026-12-01 Re-Analyze below)

[DỮ-KIỆN LỊCH SỬ 2026-11-30] Tại thời điểm 30/11, RCV-02 chưa G7 và EN release chưa duyệt nên RCV-01 tạm dừng trước G6/G7. Xem mục Re-Analyze ngày `2026-12-01` bên dưới cho trạng thái hiện hành trên `origin/develop` `6b007685`.

## Evidence trước implementation

[DỮ-KIỆN] Baseline negative UI không nguồn failed như kỳ vọng regression; candidate backend 68 unit, candidate AI168 offline; real embedding/retrieval PASS trên mixed service SHA, live generation chưa PASS. Chi tiết và exit codes trong Recovery/test-evidence.json. Chưa có bằng chứng QG của gói tích hợp.

---

## G6 Re-Analyze on `origin/develop` `6b007685` — 2026-12-01 (Carbon High)

- **Analyst**: Architecture & Spec Analyst (Gemini 4 Carbon High), read-only đối với toàn bộ product code.
- **Clean Re-Analyze Workspace**: `D:/CAPSTONE_2026/EduBranch-AI-rcv01-reanalyze`, detached `HEAD` tại `origin/develop` **`6b0076856071c57af0073cc058c8199e1c23af40`** (`0` product code changes).
- **Trạng thái các gói tiền đề đã MERGED trên `6b007685`**:
  1. **PR #107 (`4e5911eec14c4c4ff11e111f4b0290942d41c0f2`, L10N)**: `MERGED` + `QG7 PASS` (`2041/2041` EN keys `APPROVED` bởi PO Nguyễn Hoàng Nam, bao gồm `g3.studio.after1` và `g3.generation.stepRetrieveNone`). Nghĩa vụ kiểm chứng runtime/visual `AI Studio 03.2 / stepRetrieveNone` chuyển giao chính thức sang `RCV-01` (`T007`, `T013`, `T014`).
  2. **PR #108 (`64bfd37d940bd01bd33ee150646cf76efe9c5985`, RCV-03 + `CI-PROP-2`)**: `MERGED` + `QG7 PASS WITH CONDITIONS` (kiểm soát quyền khóa học, direct-link OPD-001, và PostgreSQL 16 + `pgvector` service container trên `backend-ci.yml`).
  3. **PR #109 (`6b0076856071c57af0073cc058c8199e1c23af40`, RCV-02 Terminal A)**: `MERGED` + `QG7 PASS WITH CONDITIONS` (AI `173/173`, BE unit `449/449`, BE PG16 E2E `411` trên `8/8` PG suites, FE `352/352`, `3/3` CI workflows `SUCCESS`). **Blocker High `BLOCKED-ON-RCV-02` đã được giải quyết hoàn toàn.**

### Baseline SHA256 của 11 Shared Files với RCV-02 trên `6b007685`

| # | Shared File | SHA256 trên `6b007685` |
|---|---|---|
| 1 | `ai-service/app/generation/case_generator.py` | `9a218fcefcfb6ca25ed7e7cbf149e9495de68552f99749b8acb64d1ffcf9f58c` |
| 2 | `ai-service/tests/test_case_generator.py` | `27c76675188892c975e9964ad7fd983cac9386e337ac69dabc7c52fd6334aae8` |
| 3 | `ai-service/tests/test_generation/test_generation_api.py` | `1c8ca33b193e7af491db41c29f2311a56d83af7ec2fc57cddf793dc6cf2f3b8a` |
| 4 | `backend/src/modules/case/case.service.ts` | `248609b46f3325c14f0ea82a83997cda1b67fc188321cd57a76fc3a9af16f303` |
| 5 | `backend/src/modules/case/case.service.spec.ts` | `3a8d6a305d272d91a652e386d34aad70f55c8e3f3824e534a8076bc1db51ca68` |
| 6 | `backend/test/case-lifecycle-http.integration.e2e-spec.ts` | `5e90249a2186baa8b51988c1f0d2faca033bf478172499f449718f39f1132484` |
| 7 | `docs/features/FEATURE-CASE-GENERATION.md` | `68d4fc25ea40e62b5852412430ca12517c4b194ab8f2d0f6897638d1facf8a47` |
| 8 | `docs/04_JIRA/JIRA-KEY-MAP.md` | `d9ce2bc621784cf4ac839af5fe973c390f2c1ff88c01c213ac8479ce071701c3` |
| 9 | `docs/README.md` | `b4fe0201abb7fda8b2bb8383b5ae46ec31924a4f5c513a699c1f707` |
| 10 | `docs/team/MEMBER-CONTRIBUTION-EVIDENCE.md` | `c0b32413d2a5f9f5dbe30c46719a451c547bf5f6c90cb20171467232530fc598` |
| 11 | `docs/team/TEAM-CAPABILITY-MATRIX.md` | `ccee9eb5ddbbacc263651bea3a7df873f9e74480858d282b8c228653de522f36` |

### Các phát hiện đã được khắc phục ngay tại bộ hồ sơ nguồn Spec 014 trước khi chạy lại Analyze

1. **Chuẩn hóa mã lỗi HTTP trong `contracts/generation.md` vs `#102/db37599`**: Sửa câu tóm tắt cũ `"readiness400"` thành ma trận chính xác `400` (DTO sai / thiếu hoặc khác khóa học), `401`/`403`/`404` (auth/role/non-owner lecturer), `409` (khóa học lưu trữ hoặc tài liệu `PENDING`/`PROCESSING`/`FAILED`), `422` (tài liệu `COMPLETED` không có chunks có chữ hoặc AI `INSUFFICIENT_SOURCE_CONTEXT`), `502` (upstream `5xx`/network/invalid Terminal A/thiếu `source_chunks`), `504` (timeout).
2. **Khóa 5 bẫy tích hợp (Integration Traps) trên `6b007685`**: (i) giữ nguyên dòng Terminal A trong `case_generator.py`; (ii) sửa `next_node_index: None → 1` tại `test_generation_api.py:202` của `908df48`; (iii) sửa `materialIds: [randomUUID()] → [readyMaterialId]` tại dòng `615` của `case-lifecycle-http.integration.e2e-spec.ts` do RCV-02 mới thêm; (iv) không ghi đè `useStudentCase.spec.ts` trong `frontend/package.json`; (v) không ghi đè `g3.studio.after1` / `stepRetrieveNone` đã `APPROVED` ở PR #107.
3. **Đảm bảo đơn ngữ VI/EN trên Toast `03.3` (`AGENTS.md` Rule 12) & bổ sung `CasesPage.tsx` (hunk 5 dòng) + `RAG-GEMINI-ARCHITECTURE-AUDIT.md` (`e9dc9a6`) vào allowlist `plan.md`**: Ngăn rò rỉ chuỗi lỗi tiếng Anh thô từ Backend lên giao diện Tiếng Việt và bảo toàn trọn vẹn cả 2 commit `908df48` + `e9dc9a6` của Nguyễn Đức Anh.
4. **Chốt chặn Gateway `source_chunks` không rỗng**: Bổ sung kiểm tra `Array.isArray(aiResponse?.source_chunks) && aiResponse.source_chunks.length > 0` tại `CaseService.generateCase` trước `INSERT` để thực thi cứng quy tắc *"Không báo generation SUCCESS khi thiếu source evidence"* ở cả tầng Gateway mà không cần thêm migration SQL.

### Kết quả `/speckit-analyze` trên `6b007685` (`2026-12-01`)

- **Critical findings**: **`0`**
- **High findings**: **`0`**
- **Coverage**: `7/7` Functional Requirements (`FR-001`–`FR-007`) và `4/4` Success Criteria (`SC-001`–`SC-004`) ánh xạ `100%` tới `16` tasks (`T001`–`T016`), `0` unmapped tasks, `0` constitution violations.
- **Trạng thái Gate**: Đủ điều kiện kỹ thuật để trình **PO Nguyễn Hoàng Nam** phê duyệt **G6** (outputs `G1–G6`) và **G7** (implementation scope + lựa chọn `L10N-A` vs `L10N-B`). Chưa tự phê duyệt G6/G7, chưa sửa bất kỳ dòng product code nào.


---

## G7 Implementation, QG1, Visual QA (`T013`) & Live Gemini (`T014`) Record — 2026-12-01

- **PO Authorization (`2026-12-01`)**: PO Nguyễn Hoàng Nam chính thức duyệt **G6 APPROVED** và **G7 AUTHORIZED** cho `T001`–`T016`, giữ `DEC-01 → A`, chọn **`L10N-A`** (+6 key `PROPOSED`, PO trực tiếp nghiệm thu & duyệt registry), giữ riêng **`DEC-02`** (không port `bbb1ada`), giữ **`DEC-03`** (`BLOCKED-ON-DEC-03`, không sửa `chunker.py`), selective-port đóng góp Nguyễn Đức Anh (`908df48`, `e9dc9a6`), và yêu cầu bắt buộc **Live Gemini `T014`** không mock.
- **Branch & Base**: `fix/grounded-generation-rebased` tại `D:/CAPSTONE_2026/EduBranch-AI-rcv01-reanalyze`, base `origin/develop` `6b0076856071c57af0073cc058c8199e1c23af40` (chưa commit/push/PR/merge).
- **Allowlist & Cleanliness**: Đúng **`42/42` files** allowlist + `9` files `specs/014-grounded-generation/` + `2` non-PNG files `docs/qa/evidence/recovery-generation/2026-12-01-live-t014/`; `0` `.png` trong Git; `0` secret hits; `0` DB migration; `0` `.github/` diff; `0` Figma diff; `git diff --check` exit `0`.
- **Immutable Fingerprints (Pre-L10N Approval vs Post-L10N Approval)**:
  - `CORE_41_NO_REG_SHA256` (`41` file allowlist trừ `shared-copy-review.md`, gồm toàn bộ product code, tests, `vi.json`, `en.json`, 13 docs/rules — **KHÔNG ĐỔI**): `e9c4ed5686bcd142f66789e97cdc3f1ce4d0b68687f339b21370a038985f5bca`
  - `VI_JSON_SHA256` (không đổi): `312b3376a97596b2e9ab196d2967c74e0391c4a34fedcb4fb3a9d8996a36c46a`
  - `EN_JSON_SHA256` (không đổi): `6a9d46cdf3b4eac849f03b7e8cf855759a03d35568555839901a2df7569d8b77`
  - `CORE_42_SHA256` *(trước PO duyệt 6 key)*: `ade7c0c1a521d4e834f701f1fb2f0a9358f438a0a49e1e2ce9081d00b52d82d9`
  - `CORE_42_SHA256` *(sau PO duyệt 6 key — chỉ đổi duy nhất `docs/l10n/shared-copy-review.md` `9214688a29c198f2e5253aa2941b692b7ad027ca6f244ca9e2c4433bc7bdba64`)*: `963e3f621558978748f120ea1456c989c20590897cf039aa3feee08967a148d4`
  - `EVIDENCE_SHA256` (không đổi): `663473a2fffcbe126fbfb0ef950736d4903b387225a6a2a2872d8a6f5c252c5e`
  - `PW_PNG_MANIFEST_SHA256` (`192` PNGs ngoài Git, không đổi): `d2f3a3b2c7ab9c03aa7a2e8236a0b88d145e88cf24aca2b70d174290eb46960d`
  - `LIVE_PNG_INDEX_SHA256` (`4` Live PNGs ngoài Git, không đổi): `62607f1dde1b88dfed71d829af0ef70cc81d0f0922932f2b2c02565f7d5fd5d5`

### Member Attribution (Nguyễn Đức Anh)
- Selective-ported `908df48e45daae6ff23349122c15f3ac9d7861bb` (`fix(ai-service): fail closed without RAG evidence [BE-012]`) và `e9dc9a60b54614b11f9e3caad2f2c4eac1e05fac` (`docs(qa): record RAG audit delivery status`) với tương thích `DEC-01 → A` & `Terminal A` (`PR #109`).
- `docs/qa/RAG-GEMINI-ARCHITECTURE-AUDIT.md` được giữ nguyên văn dưới banner `HISTORICAL SNAPSHOT`.
- **Xác minh Git Object & GitHub Identity**: Git object gốc `908df48` & `e9dc9a6` ghi `author Nguyen Duc Anh <EMAIL_GITHUB_CUA_BAN>` (email placeholder do tác giả chưa cấu hình git email local). Qua GitHub API (`gh api users/DucAnh1906`), tài khoản chính thức có `id = 180064997`, `login = DucAnh1906`, `name = Nguyen Duc Anh`, `email = null` (private).
- Trailer chuẩn bị sẵn cho bước commit sau QG2/QG3 (**không sử dụng placeholder email**):
  `Co-authored-by: Nguyen Duc Anh <180064997+DucAnh1906@users.noreply.github.com>`

### Verification Results (`QG1`, `T013`, `T014`, `QG4`)
- **Backend `npm run build`**: `PASS` (`exit 0`).
- **Backend `npm test -- --runInBand`**: `PASS` (`42/42` suites, `463/463` tests, `0` skipped, `exit 0`).
- **Backend `npm run test:e2e -- --runInBand` (PG16 thật, `CI=true REQUIRE_PG_TESTS=true`)**: `PASS WITH CONDITIONS` (`16/16` suites thực thi gồm đủ `8/8` PG16 integration suites = `413/413 PASS`, `0` PG skipped; `5` suites `QA_LIVE` / `43` tests skipped là `NOT VERIFIED`).
- **Backend Anti-Skip DB-Absent Guard (`CI-PROP-2`, `POSTGRES_PORT=54399`)**: `PASS` (`exit 1`, chặn silent skip).
- **AI Service `pytest` (offline + PG16 `pgvector`)**: `PASS` (`183/183` passed, `0` failed, `0` skipped, `exit 0`).
- **Frontend `npm run lint` / `npm test` / `npm run build`**: `PASS` (`0` errors, `357/357` tests / `95` suites, `exit 0`).
- **Playwright `ai-studio-sources.spec.ts` (`T013`)**: `PASS` (`3` vòng × `4` độ rộng `1024/1280/1440/1920` × `VI/EN` = `24/24 PASS`, `0` console/page errors, `0` horizontal overflow, `192` PNGs lưu ngoài Git).
- **Live Gemini Verification (`T014`, ZERO mocks)**: `PASS` (`gemini-embedding-001` 768d + `gemini-3.5-flash` trên stack cô lập thật; chi tiết tại [`docs/qa/evidence/recovery-generation/2026-12-01-live-t014/LIVE-T014-GROUNDING-REPORT.md`](../../docs/qa/evidence/recovery-generation/2026-12-01-live-t014/LIVE-T014-GROUNDING-REPORT.md)).
- **L10N Checkers (`QG4`)**: **PASS** (`2026-12-01`) — `l10n-approval-check.test.mjs` `26/26 PASS`; PO Nguyễn Hoàng Nam trực tiếp phê duyệt `6/6` key `L10N-A` (`RCV-01-L10N-A`) trong `docs/l10n/shared-copy-review.md`; cả dev mode (`exit 0`) và `--release` mode (`exit 0`) xác nhận `2047 en keys, 2077 registered, 2047 approved, 0 errors, 30 warnings` (giữ nguyên `30 STALE`).


---

## PO Acceptance of QG1–QG4 & PR Authorization — 2026-12-01

- **[PO-ĐÃ-XÁC-NHẬN `2026-12-01` — PO Nguyễn Hoàng Nam]**:
  1. `QG1` / `QG2` / `QG3`: **`PASS WITH CONDITIONS`**; `QG4`: **`PASS`**; `Live T014`: **`PASS WITH CONDITIONS`**.
  2. Nghiệm thu và **đóng chính thức** nghĩa vụ `AI Studio 03.2 / stepRetrieveNone` chuyển giao từ L10N PR `#107`.
  3. **`F-RCV01-M1`** (`API_CONFIG.timeout = 30_000` vs `60_000`ms Gateway): chuyển sang **`RCV-06`** với **ưu tiên cao trước release/demo**, kiểm tra đồng thời timeout alignment và nguy cơ tạo trùng `DRAFT` liên quan `DEC-02`.
  4. **`F-RCV01-L1` / `F-RCV01-L2`**: giữ đúng backlog đã phân loại (`BE-PROP-1` / internal router hardening / `RCV-05` EN pluralization).
  5. **`DEC-02`** giữ `OPEN`; **`DEC-03`** giữ `BLOCKED-ON-DEC-03`.
  6. Các live test suites chưa thực thi đầy đủ (`5` Backend `QA_LIVE` suites / `43` tests, `test_live_flow1.py`, `test_live_flow2.py`, `test_ingestion_edge_live.py`) giữ **`NOT VERIFIED`**; `QA-016` giữ **`NOT VERIFIED` / `NOT MEASURED`**; không commit `.png` vào Git.
  7. Bảo toàn attribution Nguyễn Đức Anh (`908df48`, `e9dc9a6`) qua trailer `Co-authored-by: Nguyen Duc Anh <180064997+DucAnh1906@users.noreply.github.com>`.
  8. PO cấp quyền **commit, push `fix/grounded-generation-rebased` và mở PR vào `develop`** (chưa tự merge, chưa chuyển Jira Done). `CORE_42_SHA256` (`963e3f621558978748f120ea1456c989c20590897cf039aa3feee08967a148d4`) và `CORE_41_NO_REG_SHA256` (`e9c4ed5686bcd142f66789e97cdc3f1ce4d0b68687f339b21370a038985f5bca`) giữ nguyên `100%` sau cập nhật governance.
