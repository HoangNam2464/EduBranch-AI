# Tasks & Reviewer Checklist: `BLOCK 05–06 / Spec 027`

> **Prerequisites**: `G0–G6` completed (`Analyze PASS`). **Requires explicit PO `G7 Authorization` (after `Spec 020–026` merge into `develop`) before executing.**

## Reviewer Checklist (All `[ ]` reviewer-owned)
- [ ] CHK001 — Toàn bộ `43` bài Backend `QA_LIVE=1` và `3` bài AI `QA_LIVE=1` đều chạy thật không skip và có log lưu trên ổ `D:`?
- [ ] CHK002 — Diễn tập cài mới từ đầu (*clean-room*) và sao lưu/khôi phục PostgreSQL không chạm hỏng dữ liệu gốc của PO?
- [ ] CHK003 — `QA-017` (`Human UAT`) tuyệt đối không bị đánh dấu `Done` nếu chưa có biên bản kiểm thử của người thật?

## Tasks (`T001`–`T007`)
- [ ] T001 Fix `F-QG2-09` in `ai-service/tests/test_generation/test_live_flow2.py` and execute all `3` AI `QA_LIVE=1` LLM tests + all `5` Backend `QA_LIVE=1` suites (`43` tests) against the live 6-service Docker stack
- [ ] T002 Cherry-pick the 7 `QA-016` load-test files from `13a99f9` (preserving Nguyễn Đức Anh's authorship), run the full load + RBAC + controlled AI latency benchmark (`EBA-81`), and run the full WCAG 2.1 AA accessibility audit (`QA-018` / `EBA-83`)
- [ ] T003 Update `docker-compose.yml` for zero-friction clean-room pulls and execute clean-room install + `pg_dump`/`pg_restore` verification drill (`QA-019` / `EBA-84`) on `localhost:5173`
- [ ] T004 Synchronize all living docs & fix broken/escaped links across `README.md` and `docs/**` (`DOC-01, 03..06`), and reconcile all `105` Jira issues (`JR-01..07`)
- [ ] T005 Consolidate cleanly to the single repository `D:/CAPSTONE_2026/EduBranch-AI` on `D:` (`Q4`) and prepare traceable closure notes for superseded PRs `#102, #103, #111` (`Q3`)
- [ ] T006 Run full `QG1` + `QG2` Independent Review + `QG3` Final Regression Chrome `Browser QA` across all 3 roles (`VI/EN`, `390–1920px`)
- [ ] T007 Coordinate with PO & Ngọc Đức on `Human UAT` (`QA-017`), GitHub Ruleset `25134486` required checks (`T9`), Release PR `develop → main`, and Pilot HTTPS deployment (`Q8`)
