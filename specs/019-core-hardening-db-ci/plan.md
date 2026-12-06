# Implementation Plan: Gia cố Bảo mật Cốt lõi, Toàn vẹn Truy vấn, Dọn Schema Legacy V9 & Chuẩn hóa Cổng CI (SLICE-01)

**Branch**: `fix/core-hardening-backend` | **Date**: `2026-12-06` | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/019-core-hardening-db-ci/spec.md`

## Summary

Gói `SLICE-01` (`Spec 019`) giải quyết dứt điểm nhóm lỗi kỹ thuật, bảo mật ranh giới, toàn vẹn dữ liệu và kiểm định tự động mức `High`/`Medium` làm nền móng cho Phương án D (`BE-A01`, `BE-A03`, `BE-A04`, `BE-A05`, `BE-A06`, `BE-A08`, `BE-A09`, port chọn lọc `EBA-114` & `EBA-115` từ PR `#103` `GH-02`, dọn an toàn 4 bảng V1 legacy + ràng buộc duy nhất `lecturer_feedback` qua migration `V9` `T6`, sửa `test_live_flow2.py` `AI-A04` và chuẩn hóa các tệp workflow GitHub Actions `T9` / `GH-06`). Gói công việc giữ phạm vi phẫu thuật gọn ghẽ, **không refactor diện rộng** và không thay đổi giao diện người dùng.

## Technical Context

**Language/Version**: TypeScript 5.3 / Node.js 20 LTS (`backend/`), Python 3.12 (`ai-service/`), SQL PostgreSQL 16 (`backend/migrations/`), YAML GitHub Actions (`.github/workflows/`).

**Primary Dependencies**: NestJS 10, `pg` 8.11, `@nestjs/platform-express` (Multer), `class-validator`, FastAPI + Pydantic v2 (`pydantic-settings`), `eslint` + `@typescript-eslint/*` (`devDependencies` của `backend/` — công cụ kiểm tra tĩnh chuẩn theo `backend/package.json` hiện có, không thêm thư viện runtime sản phẩm mới).

**Storage**: PostgreSQL 16 + `pgvector` (thêm duy nhất migration tuần tự `V9__legacy_cleanup_and_constraints.sql`), MinIO S3 (không đổi cấu trúc bucket).

**Testing**: Jest 29 (`npm test` & `npm run test:e2e` trên PostgreSQL 16 thật), `pytest` (`ai-service` trên PostgreSQL 16 thật), `node scripts/l10n-approval-check.mjs --release`.

**Target Platform**: Linux containers (Docker Compose & GitHub Actions `ubuntu-latest`) và môi trường phát triển Windows/macOS/Linux.

**Project Type**: Multi-service web platform (`backend/` REST Gateway + `ai-service/` internal FastAPI + `frontend/` SPA).

**Performance Goals**: Cắt luồng tải tệp vượt `50 MB` với mức tiêu thụ RAM đệm tối đa `<= 50 MB` cho mỗi yêu cầu; timeout gọi ingestion nội bộ giới hạn cứng `60 giây` mặc định.

**Constraints**:
- Không chỉnh sửa `backend/migrations/V1..V8`; mọi thay đổi lược đồ thực hiện trong `V9` có kiểm tra dữ liệu an toàn trước khi xóa (`T6`).
- Bảo toàn tên volume mặc định `casetree-ai_postgres_data` (`SERVICE-BOUNDARIES.md §5.3`).
- Không port bất kỳ hunk `case-tree.validator` / `null`-terminal nào từ PR `#103`; giữ nguyên bất biến `Terminal A` của PR `#109`.
- Không tự ý sửa GitHub Repository Ruleset hoặc cập nhật hàng loạt trạng thái Jira trong gói này.
- Dừng chờ phê duyệt cổng `G7` của PO trước khi sửa mã sản phẩm (ba câu hỏi `Q19-1 → B`, `Q19-2 → A`, `Q19-3 → A` đã được PO xác nhận ngày `06/12/2026`).

**Scale/Scope**: Chạm có kiểm soát trong allowlist mở rộng được PO ủy quyền (bao gồm bản vá `F-01`..`F-07` tại `frontend/nginx.conf`, `frontend/src/services/materialService.ts`, `trusted-proxy.ts`, `ai-service/app/ingestion/service.py`, `test_live_flow1.py` và 3 tài liệu `SLICE-00` tách commit sau nghiệm thu).

## Constitution Check

*GATE: Checked prior to Phase 0 research and re-verified after Phase 1 design against `.specify/memory/constitution.md`, `AGENTS.md`, `FND`, `R01`, `02-agent-operating-policy.md`, `03-engineering-and-task-standards.md`, and `FEATURE-DELIVERY-WORKFLOW.md`.*

| Nguyên tắc Hiến pháp | Đánh giá Trước & Sau Thiết kế | Ghi chú Bằng chứng |
|---|---|---|
| **1. Ranh giới dịch vụ (`FND §3`) & Công nghệ mới (`Workflow §4`)** | **PASS** | Củng cố trực tiếp `FND §3` bằng cách khóa cổng `8000` của `ai-service` và kiểm tra khóa nội bộ hằng định. Không thêm bất kỳ thư viện runtime mới nào (chỉ cài `eslint` ở `devDependencies` để sửa script `npm run lint` có sẵn). |
| **2. Không tự ý đổi hành vi/API ngoài phạm vi Spec (`AGENTS Rule 8`)** | **PASS** | Mọi hành vi điều chỉnh (`400` cho UUID sai & tệp `> 50 MB`, `429` chống giả mạo IP, khử nhân bản Bàn học, tìm nhãn VI/EN trên `10.9`) đều được đặc tả tường minh tại `FR-001`..`FR-010`. |
| **3. Quy tắc Quyết định Mở (`AGENTS Rules 5–6` & `Open-Decision Rule`)** | **PASS** | Cả 3 điểm làm rõ `Q19-1 → B`, `Q19-2 → A`, `Q19-3 → A` đã được PO chính thức xác nhận ngày `06/12/2026` và cập nhật đồng bộ vào `spec.md`, `research.md`, `contracts/api-and-ci-contracts.md` và `tasks.md` (`0` câu hỏi làm rõ còn mở). |
| **4. Design Authority & Đối chiếu Figma (`AGENTS Rule 9` & `R01`)** | **PASS** | Đã đối chiếu hành vi tìm kiếm nhật ký với màn Figma `10.9` (`536:9348`) và dữ liệu Bàn học với màn `07.2`; gói này không sửa mã giao diện hay bộ từ điển L10N. |
| **5. Bằng chứng Kiểm thử & Cấm Dương tính Giả (`AGENTS Rule 10`)** | **PASS** | `FR-009` loại bỏ hoàn toàn cơ chế tự bỏ qua báo xanh khi mất kết nối DB trong các bộ test tích hợp. |
| **6. Quy tắc Nhánh, Commit & Cổng Ủy quyền (`FND §7`, `Policy §7`)** | **PASS** | Sử dụng nhánh chuẩn `fix/core-hardening-backend` (không chứa mã task); chuẩn bị sẵn thay đổi `.github/workflows/*` trong danh sách chờ PO cấp quyền `G7`. |

## Project Structure

### Documentation (this feature)

```text
specs/019-core-hardening-db-ci/
├── record.md                      # Hồ sơ Discover, PO Approval, Gate Log G0–G6
├── spec.md                        # Đặc tả yêu cầu & Clarifications Q19-1..Q19-3
├── plan.md                        # Kế hoạch triển khai (tệp này)
├── research.md                    # Nghiên cứu kỹ thuật Phase 0
├── data-model.md                  # Thiết kế migration V9 Phase 1
├── quickstart.md                  # Kịch bản kiểm chứng thực thi Phase 1
├── contracts/
│   └── api-and-ci-contracts.md    # Hợp đồng HTTP & GitHub Actions T9
├── checklists/
│   ├── requirements.md            # Checklist chất lượng đặc tả (built-in)
│   └── security-db-ci.md          # Checklist kiểm định yêu cầu (reviewer-owned)
└── tasks.md                       # Danh sách nhiệm vụ chi tiết theo thứ tự phụ thuộc
```

### Source Code File Allowlist (Proposed for `G7` Approval)

```text
# 1. Database Migration & Documentation (T6, BE-A08)
backend/migrations/V9__legacy_cleanup_and_constraints.sql        [NEW]
infrastructure/postgres/migrations/                              [DELETE STALE V1..V4 COPY]
docs/database/DATA-MODEL.md                                      [MODIFY]

# 2. Backend Core Fixes & Selective PR #103 Ports (BE-A01, BE-A03, BE-A04, BE-A06, BE-A09, Rule B1, EBA-114, EBA-115)
backend/package.json                                             [MODIFY — remove unused swagger/throttler, add eslint devDeps, build script]
backend/package-lock.json                                        [MODIFY — lockfile sync if present/generated]
backend/tsconfig.build.json                                      [NEW — Rule B1 dist/main.js]
backend/.eslintrc.cjs                                            [NEW — minimal TS lint config]
backend/.dockerignore                                            [NEW/MODIFY — exclude test/ & node_modules/]
backend/src/main.ts                                              [MODIFY — conditional TRUST_PROXY]
backend/src/common/config/env.validation.ts                      [MODIFY — production placeholder checks]
backend/src/common/config/env.validation.spec.ts                 [NEW/MODIFY — unit tests]
backend/src/common/database/migration-runner.ts                  [MODIFY — EBA-115 PoolClient error listener]
backend/src/common/database/migration-runner.spec.ts             [MODIFY — EBA-115 unit tests]
backend/src/common/ai-client/ai-client.service.ts                [MODIFY — processMaterial AbortController timeout]
backend/src/common/ai-client/ai-client.service.spec.ts           [MODIFY — ingestion timeout unit test]
backend/src/modules/course/course.service.ts                     [MODIFY — BE-A01 getStudentDashboard SQL fix]
backend/src/modules/course/course.service.spec.ts                [MODIFY — multi-student regression test]
backend/src/modules/admin/admin-format.ts                        [MODIFY — EBA-114 VI/EN label search helpers]
backend/src/modules/admin/admin.service.ts                       [MODIFY — EBA-114 listLogs search clauses]
backend/src/modules/admin/admin.service.spec.ts                  [MODIFY — EBA-114 unit tests]
backend/src/modules/material/material.controller.ts              [MODIFY — FileInterceptor limits, ParseUUIDPipe, size filter]
backend/src/modules/material/material.service.ts                 [MODIFY — MAX_UPLOAD_SIZE_MB & magic-byte header check (%PDF- / PK\x03\x04)]
backend/src/modules/material/material.controller.spec.ts         [MODIFY — UUID/size/magic-byte unit tests]
backend/src/modules/material/material.service.spec.ts            [MODIFY — upload guard unit tests]
backend/src/modules/auth/guards/rate-limiter.guard.ts            [MODIFY — BE-A06 req.ip + email key]
backend/src/modules/auth/guards/rate-limiter.guard.spec.ts       [NEW/MODIFY — X-Forwarded-For spoofing regression test]

# 3. Backend Fail-Closed PostgreSQL Integration Tests (BE-A05)
backend/test/helpers/require-postgres.ts                         [NEW — shared fail-closed PG helper]
backend/test/migration.integration.e2e-spec.ts                   [MODIFY — fail-closed + V9 verification]
backend/test/attempt-publish-lock.integration.e2e-spec.ts        [MODIFY — fail-closed]
backend/test/case-access.integration.e2e-spec.ts                 [MODIFY — fail-closed]
backend/test/case-lifecycle-http.integration.e2e-spec.ts         [MODIFY — fail-closed]
backend/test/course-enrollment-access-http.integration.e2e-spec.ts [MODIFY — fail-closed + BE-A01 HTTP multi-student test]
backend/test/learning-flow-http.integration.e2e-spec.ts          [MODIFY — fail-closed]
backend/test/mvp-completion.integration.e2e-spec.ts              [MODIFY — fail-closed + EBA-114 HTTP search test]
backend/test/review-study-challenge.integration.e2e-spec.ts      [MODIFY — fail-closed]
backend/test/statistics-aggregation.integration.e2e-spec.ts      [MODIFY — fail-closed]
backend/test/material-upload.spec.ts                             [MODIFY — Q19-2 Option A: prefix exact50mb valid PDF fixture with %PDF-1.4\n + negative magic-byte test]

# 4. AI Service Security, Config & Live-Test Gate (BE-A04, AI-A04)
ai-service/app/core/config.py                                    [MODIFY — production placeholder check]
ai-service/app/core/security.py                                  [MODIFY — hmac.compare_digest]
ai-service/tests/test_generation/test_live_flow2.py              [MODIFY — dynamic PG host/port, QA_LIVE gate, Terminal A]
ai-service/tests/test_core_security.py                           [NEW — unit tests for compare_digest & prod config]

# 5. Docker Compose & GitHub Actions CI Workflows (BE-A04, T9, GH-06)
docker-compose.yml                                               [MODIFY — Q19-3 Option A: internal-only ai-service expose 8000, parameterized container/volume preserving casetree-ai_postgres_data]
docker-compose.dev.yml                                           [NEW — Q19-3 Option A: 127.0.0.1:${AI_SERVICE_PORT:-8000}:8000 loopback dev override]
.env.example                                                     [MODIFY — document TRUST_PROXY, AI_INGESTION_TIMEOUT_MS, APP_ENV]
.github/workflows/backend-ci.yml                                 [MODIFY — add npm run lint & dist/main.js check, branch triggers]
.github/workflows/ai-service-ci.yml                              [MODIFY — add pgvector:pg16 service, V1..V9 migration step, skip-ban check]
.github/workflows/frontend-ci.yml                                [MODIFY — add l10n-approval-check.mjs --release & L10N path triggers]
.github/workflows/ci.yml                                         [MODIFY — add pgvector:pg16 + ephemeral MinIO, fail-closed checks, backend lint & frontend l10n release check]

# 6. Remediation Batch Expanded Allowlist (PO-Authorized 2026-12-06 — F-01, F-02, F-04, F-06, F-07)
backend/src/common/config/trusted-proxy.ts                         [NEW — F-02 TrustedProxyResolver + DNS/IP hop-0 verification]
frontend/nginx.conf                                                [MODIFY — F-01 raise client_max_body_size 52m so Gateway emits JSON 400]
frontend/src/services/materialService.ts                           [MODIFY — F-07 explicit MATERIAL_UPLOAD_TIMEOUT_MS = 75000]
frontend/src/services/materialService.spec.ts                      [NEW — F-07 upload timeout regression test]
frontend/package.json                                              [MODIFY — add materialService.spec.ts to npm test]
ai-service/app/ingestion/service.py                                [MODIFY — F-07 guard stale COMPLETED after timeout FAILED + cleanup chunks]
ai-service/tests/test_ingestion/test_ingestion_failure_cleanup.py  [MODIFY — F-07 timeout stale-completion rollback test]
ai-service/tests/test_ingestion/test_live_flow1.py                 [MODIFY — F-04 dynamic PG/MinIO endpoints + QA_LIVE gate for real embeddings]

# 7. SLICE-00 Foundation Docs Bundled in Separate Commit Post-Acceptance (PO-Authorized 2026-12-06)
docs/mvp-scope/PO-SCOPE-DECISIONS.md                               [BUNDLE ONLY — separate docs commit post-acceptance]
docs/DOCUMENTATION-HANDOFF.md                                      [MODIFY & BUNDLE — F-05 provenance & 2.116 L10N sync; separate docs commit]
docs/architecture/ADR-003-FULL-COMPLETION-EXTENSIONS.md            [BUNDLE ONLY — MUST remain PROPOSED; separate docs commit]
```

**Structure Decision**: Giữ nguyên cấu trúc 3 dịch vụ hiện có của dự án, không di chuyển hay đổi tên bất kỳ thư mục module nào; chỉ thêm tệp cấu hình/kiểm thử tối thiểu phục vụ trực tiếp các yêu cầu `FR-001`..`FR-010`.

## Complexity Tracking

*Không có vi phạm Hiến pháp nào cần biện minh ngoại lệ (`0` violations).*
