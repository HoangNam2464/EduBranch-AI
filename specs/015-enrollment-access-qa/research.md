# Research: RCV-03

[DỮ-KIỆN 2026-11-30] Baseline1c7f735, main session kiểm git show và independent read-only research03. Không chạy candidate harness cũ, không mutate DB.

## Decision: dùng enrollment EXISTS, giữ direct case exception

[ĐỀ-XUẤT] Reuse d0ab9ff predicate; rationale: OR any PUBLISHED case cho metadata leak đã tái hiện HTTP. Alternatives: khóa cả direct case link trái OPD-001→A; chỉ FE hide không đủ authorization. `course.service.ts` giải quyết course, case.service giữ độc lập. Feature doc câu published-in-enrolled-courses cần bổ sung direct-link exception theo nguồn cao hơn. Spec007 không phải enrollment spec; không rewrite.

## Decision: cập nhật test oracle bằng source

[DỮ-KIỆN] Baseline `backend/test/case-access.integration.e2e-spec.ts` H3 (~290–309) mong unenrolledT đọc courseB cópB. d0ab9ff không sửa test này. [ĐỀ-XUẤT] Chỉ H3 đổi403, giữ H1 direct PUBLISHED200 và H2 case-list403, thêm actual HTTP suite. Alternatives: bỏ test/nới assertion hoặc chạy unit-only đều không chứng minh fix. Không sửa block null-terminal lân cận; gate reviewer kiểm hunk và dependencies.

## Decision: repair trước rerun harness

[DỮ-KIỆN] QA022 `2403aaf:...run-qa022.ps1:27–31` redact rồi parse/return body đã redact → Login nhận [REDACTED]; không assertions/nonzero fail. QA021 `d0ab9ff:...run-qa021.ps1:87–101` null collections có thể pass, $unchangedOther không dùng trong result; end không exit fail. Cleanup hardcode DB/wildcard/demoIDs. [ĐỀ-XUẤT] raw token memory, redact evidence copy; assert status/shape/content; fail exit, fixture target+exactIDs+finally restore. Alternatives: chạy nguyên script hoặc tin historical PASS không đủ proof và có rủi ro dữ liệu.

## Decision: selective QA016, không merge nhánh cũ

[DỮ-KIỆN] 13a99f9 đúng7 files (plan). material-backend có V6 review-submission cũ trong khi develop V6 language/V7audit/V8rubric; registry đã SUPERSEDED branch. Workload không gọiAI; historic50users/12523requests không phải current run. [ĐỀ-XUẤT] port file-only, preserveSHA/author, isolate fixture trước rerun; no new SLA/token-cost claim.

## Product gaps không tự quyết

[DỮ-KIỆN] Invite disabled410 không time-expiry; missing UI evidence không API failure. [CHƯA-QUYẾT] Không triển khai expiry/admin/profile feature mới; ghi task partial. EN/QG4 global missing approval không được waive. Không unknown technology cần ADR.
