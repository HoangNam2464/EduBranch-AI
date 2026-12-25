---

description: "Task list for SLICE-01 / Spec 019: Core Security Hardening, Query Integrity, Legacy Schema V9 Cleanup & CI Gate Standardization"
---

# Tasks: Gia cố Bảo mật Cốt lõi, Toàn vẹn Truy vấn, Dọn Schema Legacy V9 & Chuẩn hóa Cổng CI (SLICE-01)

**Input**: Design documents from `/specs/019-core-hardening-db-ci/`

**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories), `research.md`, `data-model.md`, `contracts/api-and-ci-contracts.md`, `quickstart.md`

**Tests**: Bắt buộc bao gồm đầy đủ unit tests, negative security tests và real PostgreSQL 16 integration tests theo `AGENTS.md` Rule 10 và `FEATURE-DELIVERY-WORKFLOW.md §5`.

**Organization**: Các nhiệm vụ được phân nhóm theo từng User Story (`US1`..`US4`) để kiểm chứng độc lập. Cả 3 quyết định làm rõ của PO (`Q19-1 → B`, `Q19-2 → A`, `Q19-3 → A`) đã được chốt và tích hợp trực tiếp vào nhiệm vụ tương ứng (`0` nhiệm vụ bị chặn bởi câu hỏi mở). **Tuyệt đối chưa thực thi bất kỳ nhiệm vụ sửa mã sản phẩm nào dưới đây trước khi PO phê duyệt cổng `G7`.**

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Có thể thực hiện song song (khác tệp, không phụ thuộc nhiệm vụ chưa hoàn thành)
- **[Story]**: Nhãn User Story tương ứng (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Mọi nhiệm vụ đều chỉ định chính xác đường dẫn tệp trong kho mã nguồn

---

## Phase 1: Setup (Build & Lint Hygiene — `Rule B1` & `BE-A09`)

**Purpose**: Khôi phục điểm vào biên dịch sản phẩm `dist/main.js` và công cụ kiểm tra tĩnh `npm run lint` cho Backend Gateway trước khi sửa logic nghiệp vụ.

- [X] T001 Tạo cấu hình biên dịch sản phẩm `backend/tsconfig.build.json` (`rootDir: "src"`, `include: ["src/**/*"]`, loại trừ `test/**` và `**/*.spec.ts`) và cập nhật `backend/.dockerignore` loại trừ `test/`, `node_modules/`, `coverage/` để lệnh `node dist/main` hoạt động đúng chuẩn `Rule B1`
- [X] T002 Cập nhật `backend/package.json` (gỡ bỏ 2 gói không sử dụng `@nestjs/swagger` và `@nestjs/throttler`, trỏ `"build": "nest build -p tsconfig.build.json"`, bổ sung `eslint`, `@typescript-eslint/parser`, `@typescript-eslint/eslint-plugin` vào `devDependencies`) và tạo cấu hình `backend/.eslintrc.cjs` để `npm run lint` thực thi sạch (`exit 0`)

---

## Phase 2: Foundational (Fail-Closed Test Infrastructure & Migration Runner Safety)

**Purpose**: Đảm bảo bộ kiểm thử tích hợp không bao giờ báo xanh giả tạo khi mất kết nối DB (`BE-A05`) và trình chạy migration an toàn trước lỗi kết nối (`EBA-115`), làm nền móng kiểm chứng cho mọi User Story phía sau.

**⚠️ CRITICAL**: Hoàn tất Phase 2 trước khi kiểm chứng tích hợp các User Stories 1–4.

- [X] T003 Tạo tiện ích kiểm tra kết nối PostgreSQL fail-closed tại `backend/test/helpers/require-postgres.ts` (mặc định ném lỗi dừng test ngay khi không kết nối được PostgreSQL, chỉ cho phép bỏ qua khi đặt tường minh `ALLOW_SKIP_DB_TESTS=true`)
- [X] T004 [P] Port chọn lọc bản vá `EBA-115` vào `backend/src/common/database/migration-runner.ts` (gắn `client.on("error", onClientError)` đánh dấu `destroyClient = true`, gỡ listener trong `finally` và gọi `client.release(destroyClient)`)
- [X] T005 [P] Bổ sung bài kiểm thử đơn vị mô phỏng sự kiện `error` bất ngờ trên `PoolClient` đang giữ khóa tư vấn trong `backend/src/common/database/migration-runner.spec.ts` (bảo toàn ghi nhận đồng tác giả Nguyễn Đức Anh)

**Checkpoint**: Hạ tầng biên dịch, lint, migration runner và helper kiểm thử DB fail-closed sẵn sàng.

---

## Phase 3: User Story 1 - Độ chính xác Bàn học Sinh viên & Tra cứu Nhật ký Quản trị Song ngữ (Priority: P1) 🎯 MVP Core Fix

**Goal**: Chấm dứt hoàn toàn lỗi nhân bản thẻ lượt làm trên Bàn học Sinh viên (`07.2` — `BE-A01`) và kích hoạt tìm kiếm nhật ký theo nhãn sự kiện/lý do tiếng Việt – tiếng Anh trên màn `10.9` (`EBA-114` — Figma `536:9348`).

**Independent Test**: Chạy unit spec và HTTP integration test với khóa học có `>= 3` sinh viên ghi danh xác nhận `activeCases.length === 1` và `totalActiveCases === 1`; truy vấn `GET /api/v1/admin/logs?search=Khóa tài khoản` và `?search=Sai mật khẩu` xác nhận trả đúng bản ghi.

### Tests for User Story 1

- [X] T006 [P] [US1] Viết bài kiểm thử đơn vị và hồi quy tích hợp cho `getStudentDashboard` trong `backend/src/modules/course/course.service.spec.ts` và `backend/test/course-enrollment-access-http.integration.e2e-spec.ts` (kiểm chứng cả lớp có `>= 3` sinh viên ghi danh không nhân bản dòng lẫn lượt làm đang dở từ direct-link `PUBLISHED` chưa ghi danh xuất hiện đúng `1` lần mà không tự ghi danh theo `Q19-1 → B`)
- [X] T007 [P] [US1] Port và mở rộng bài kiểm thử đơn vị + tích hợp HTTP cho tìm kiếm nhãn VI/EN (`matchingAuditEventTypes`, `matchingLoginFailureReasons`, thoát ký tự `%`/`_`) trong `backend/src/modules/admin/admin.service.spec.ts` và `backend/test/mvp-completion.integration.e2e-spec.ts`

### Implementation for User Story 1

- [X] T008 [US1] Sửa truy vấn SQL `attemptsRes` trong `backend/src/modules/course/course.service.ts` theo quyết định `Q19-1 → B`: gỡ bỏ phép nối `JOIN course_enrollments` khỏi `attemptsRes`, chỉ giữ `JOIN cases cs ON cs.id = ba.case_id JOIN courses c ON c.id = cs.course_id WHERE ba.student_id = $1 AND ba.is_completed = FALSE AND cs.status = 'PUBLISHED' AND c.is_active = TRUE` (không tự ghi danh, không mở rộng `enrolledCourses` / `recentCases`)
- [X] T009 [P] [US1] Port chọn lọc các hàm ánh xạ nhãn tìm kiếm song ngữ `matchingAuditEventTypes` và `matchingLoginFailureReasons` (cho đủ 10 `AuditEventType` và 3 mã lý do `UNKNOWN_ACCOUNT`, `BAD_PASSWORD`, `ACCOUNT_LOCKED`) vào `backend/src/modules/admin/admin-format.ts`
- [X] T010 [US1] Cập nhật `listLogs` trong `backend/src/modules/admin/admin.service.ts` kết hợp điều kiện `ae.event_type = ANY(...)` và `ae.meta->>'reason' = ANY(...)` vào mệnh đề `OR` được thoát ký tự an toàn (`ESCAPE '\'`) (phụ thuộc `T009`)

**Checkpoint**: `US1` hoàn tất và kiểm chứng độc lập cho `BE-A01` và `EBA-114`.

---

## Phase 4: User Story 2 - Bảo vệ Bộ nhớ Tải tệp, Kiểm tra UUID & Chống Giả mạo IP Rate Limiter (Priority: P1)

**Goal**: Ngăn chặn tấn công tràn bộ nhớ RAM khi tải tệp lớn, chuẩn hóa mã lỗi `400` cho UUID sai định dạng, đặt timeout cho xử lý tài liệu AI (`BE-A03`) và chặn giả mạo `X-Forwarded-For` trên cổng xác thực (`BE-A06`).

**Independent Test**: Tải tệp `50 MB + 1 byte` trả `400` chứa `"50MB"` ngay ở luồng nhận; gọi `/api/v1/courses/not-a-uuid/materials` trả `400`; mô phỏng treo AI ingestion quá hạn chuyển tài liệu về `FAILED` (`chunk_count = 0`); bắn > ngưỡng đăng nhập sai với `X-Forwarded-For` ngẫu nhiên vẫn nhận `429`.

### Tests for User Story 2

- [X] T011 [P] [US2] Bổ sung bài kiểm thử đơn vị cho `ParseUUIDPipe`, giới hạn luồng `50 MB` (`52.428.800 bytes`), kiểm tra định dạng tệp và timeout `AbortController` trong `backend/src/modules/material/material.controller.spec.ts`, `backend/src/modules/material/material.service.spec.ts` và `backend/src/common/ai-client/ai-client.service.spec.ts`
- [X] T012 [P] [US2] Cập nhật kiểm thử chữ ký nhị phân đầu tệp PDF (`%PDF-`) / DOCX (`PK\x03\x04`) theo quyết định `Q19-2 → A` (bổ sung kiểm thử âm tính từ chối `400` cho tệp sai chữ ký trước MinIO, cập nhật bộ đệm biên hợp lệ `exact50mb.pdf` mang tiền tố `%PDF-1.4\n` trong `backend/test/material-upload.spec.ts`, và xác nhận tệp đúng chữ ký đầu nhưng hỏng thân vẫn được parser chuyển về `FAILED`, `chunk_count = 0`)
- [X] T013 [P] [US2] Tạo/cập nhật bài kiểm thử đơn vị chống giả mạo header `X-Forwarded-For` khi `TRUST_PROXY !== "true"` và giới hạn theo khóa email trong `backend/src/modules/auth/guards/rate-limiter.guard.spec.ts`

### Implementation for User Story 2

- [X] T014 [US2] Cập nhật `backend/src/modules/material/material.controller.ts` và `backend/src/modules/material/material.service.ts` theo quyết định `Q19-2 → A`: cấu hình `FileInterceptor("file", { limits: { fileSize } })` theo `MAX_UPLOAD_SIZE_MB` (mặc định `50 MB`, ánh xạ lỗi vượt kích thước về `BadRequestException` `400` chứa `"50MB"`), gắn `new ParseUUIDPipe()` cho `:courseId` và `:id` trên cả 5 endpoints, và kiểm tra chữ ký nhị phân `%PDF-` / `PK\x03\x04` trả `400` trước khi ghi lên MinIO (giữ kiểm tra nội dung thực sự tại `ai-service` parser)
- [X] T015 [P] [US2] Bổ sung `AbortController` với thời gian chờ `AI_INGESTION_TIMEOUT_MS` (mặc định `60000` ms) cho `processMaterial` trong `backend/src/common/ai-client/ai-client.service.ts`
- [X] T016 [US2] Cập nhật `backend/src/main.ts` (chỉ bật `trust proxy` khi `TRUST_PROXY === "true"`) và `backend/src/modules/auth/guards/rate-limiter.guard.ts` (đọc `req.ip` / `req.socket.remoteAddress`, bỏ đọc thô `req.headers["x-forwarded-for"]`, và kiểm tra thêm khóa chuẩn hóa theo `email` cho yêu cầu xác thực)

---

## Phase 5: User Story 3 - Cô lập Hạ tầng AI Nội bộ, Chặn Secret Mẫu & Migration V9 Dọn Schema Di sản (Priority: P1)

**Goal**: Khóa ranh giới mạng/bí mật của dịch vụ AI nội bộ (`BE-A04`), thực thi migration an toàn `V9` gỡ 4 bảng cấm V1 + tạo `UNIQUE` partial indexes trên `lecturer_feedback` (`T6`), và xóa thư mục migration trùng lặp (`BE-A08`).

**Independent Test**: Kiểm thử khởi chạy `NODE_ENV=production` / `APP_ENV=production` với secret `"changeme*"` dừng ngay lập tức; chạy `MigrationRunner` áp dụng `V9` trên PostgreSQL 16 xác nhận xóa 4 bảng cũ khi rỗng, báo lỗi rollback nếu bảng cũ có dòng dữ liệu, và chặn chèn trùng `lecturer_feedback`.

### Tests for User Story 3

- [X] T017 [P] [US3] Viết bài kiểm thử đơn vị cho kiểm tra chặn mật khẩu/khóa mặc định ở chế độ `production` và so khớp khóa hằng định trong `backend/src/common/config/env.validation.spec.ts` và `ai-service/tests/test_core_security.py`
- [X] T018 [P] [US3] Mở rộng `backend/test/migration.integration.e2e-spec.ts` kiểm chứng thực tế `V1..V9` trên PostgreSQL 16: (a) 4 bảng `simulation_sessions`, `student_arguments`, `debate_sessions`, `debate_messages` không còn tồn tại sau `V9`; (b) kịch bản giả lập có dữ liệu trong bảng cũ bị `V9` chặn bằng ngoại lệ và rollback; (c) chèn trùng `branching_attempt_id` hoặc `review_submission_id` vào `lecturer_feedback` bị chặn bởi `uq_feedback_branching_attempt` / `uq_feedback_review_submission`

### Implementation for User Story 3

- [X] T019 [US3] Cập nhật `docker-compose.yml`, tạo `docker-compose.dev.yml` và cập nhật `.env.example` theo quyết định `Q19-3 → A`: gỡ bỏ `ports:` khỏi `ai-service` trong `docker-compose.yml` (chỉ giữ `expose: ["8000"]` trong mạng nội bộ Docker), tách cấu hình phát triển `docker-compose.dev.yml` ánh xạ `127.0.0.1:${AI_SERVICE_PORT:-8000}:8000`, tham số hóa tên volume `${POSTGRES_VOLUME_NAME:-casetree-ai_postgres_data}` bảo toàn dữ liệu hiện có của PO, và ghi chú biến `TRUST_PROXY`, `AI_INGESTION_TIMEOUT_MS`, `APP_ENV`
- [X] T020 [P] [US3] Bổ sung kiểm tra chặn giá trị mẫu mặc định (`changeme*`, `minioadmin`) khi chạy ở chế độ `production` trong `backend/src/common/config/env.validation.ts` và `ai-service/app/core/config.py`, đồng thời chuyển sang `hmac.compare_digest` trong `ai-service/app/core/security.py`
- [X] T021 [US3] Tạo tệp migration giao dịch an toàn `backend/migrations/V9__legacy_cleanup_and_constraints.sql` (kiểm tra `COUNT(*) = 0` trước khi `DROP TABLE` theo thứ tự `debate_messages` → `debate_sessions` → `student_arguments` → `simulation_sessions`; kiểm tra không trùng lặp trước khi `DROP INDEX IF EXISTS idx_feedback_attempt_id / idx_feedback_submission_id` và tạo `CREATE UNIQUE INDEX uq_feedback_branching_attempt ON lecturer_feedback(branching_attempt_id) WHERE branching_attempt_id IS NOT NULL` cùng `CREATE UNIQUE INDEX uq_feedback_review_submission ON lecturer_feedback(review_submission_id) WHERE review_submission_id IS NOT NULL`)
- [X] T022 [US3] Xóa thư mục bản sao lỗi thời `infrastructure/postgres/migrations/` (`V1..V4`) và cập nhật đồng bộ tài liệu `docs/database/DATA-MODEL.md` phản ánh `V1..V9`

**Checkpoint**: Ranh giới bảo mật container, kiểm tra bí mật khởi động và lược đồ PostgreSQL `V9` hoàn chỉnh.

---

## Phase 6: User Story 4 - Chống Dương tính Giả Kiểm thử Tích hợp & Chuẩn hóa CI Workflows (`T9`) (Priority: P2)

**Goal**: Áp dụng cơ chế fail-closed cho toàn bộ 9 tệp kiểm thử tích hợp PostgreSQL của Backend (`BE-A05`), sửa `test_live_flow2.py` của AI Service (`AI-A04`) và nâng cấp 4 tệp GitHub Actions CI (`T9` / `GH-06`).

**Independent Test**: Ngắt kết nối DB xác nhận cả 9 tệp `*.integration.e2e-spec.ts` báo đỏ ngay lập tức; bật PG16 chạy `pytest` trong `ai-service/` đạt `exit 0` với `0` bài truy xuất vector bị skip; kiểm tra cú pháp toàn bộ `.github/workflows/*.yml`.

### Implementation & Verification Tasks for User Story 4

- [X] T023 [US4] Áp dụng helper fail-closed `require-postgres.ts` vào cả 9 tệp kiểm thử tích hợp PostgreSQL trong `backend/test/`: `migration.integration.e2e-spec.ts`, `attempt-publish-lock.integration.e2e-spec.ts`, `case-access.integration.e2e-spec.ts`, `case-lifecycle-http.integration.e2e-spec.ts`, `course-enrollment-access-http.integration.e2e-spec.ts`, `learning-flow-http.integration.e2e-spec.ts`, `mvp-completion.integration.e2e-spec.ts`, `review-study-challenge.integration.e2e-spec.ts` và `statistics-aggregation.integration.e2e-spec.ts` (phụ thuộc `T003`)
- [X] T024 [P] [US4] Sửa `ai-service/tests/test_generation/test_live_flow2.py` đọc động `(settings.postgres_host, settings.postgres_port)`, đặt cổng `@pytest.mark.skipif(os.getenv("QA_LIVE") != "1", ...)` cho phần gọi LLM trực tiếp `generate_case`, và cập nhật kiểm thử đồ thị sang cấu trúc nút kết thúc tường minh `Terminal A` (`is_terminal=True`, `options=[]`)
- [X] T025 [US4] Cập nhật 4 tệp workflow CI `.github/workflows/backend-ci.yml`, `.github/workflows/ai-service-ci.yml`, `.github/workflows/frontend-ci.yml` và `.github/workflows/ci.yml` (thêm bước `npm run lint` & kiểm tra tồn tại `dist/main.js` cho Backend; thêm service `pgvector/pgvector:pg16` + nạp `backend/migrations/V1..V9` + chặn skip DB cho AI CI & Integration CI; thêm bước `node ../scripts/l10n-approval-check.mjs --release` và path triggers L10N cho Frontend CI)

---

## Phase 7: Polish & Cross-Cutting Quality Gate Verification (`QG1`–`QG4`)

**Purpose**: Thực thi trọn bộ kiểm chứng `quickstart.md` trên môi trường sạch trước khi trình đánh giá độc lập `QG2`.

- [X] T026 Chạy toàn bộ quy trình xác minh trong `specs/019-core-hardening-db-ci/quickstart.md` (Backend `lint` + `build` + `dist/main.js` + `unit` + negative DB-down `exit != 0` + real PG16 `e2e`; AI `pytest` trên PG16; Frontend `l10n-approval-check.mjs --release`; `docker compose config --quiet`; `git diff --check`) và ghi nhận đầy đủ mã thoát, bằng chứng vào `specs/019-core-hardening-db-ci/record.md`

---

## Phase 8: PO-Authorized Remediation Batch (`F-01`–`F-07`)

**Purpose**: Giải quyết dứt điểm 7 findings từ báo cáo Independent Reviewer (`QG2/QG3 BLOCKED`) trên phạm vi allowlist mở rộng được PO cấp quyền ngày `2026-12-06` và chuẩn bị nghiệm thu lại độc lập.

- [X] T027 [US2] **[F-01]** Khắc phục lỗi off-by-one `50 MB` tại `backend/src/modules/material/material.controller.ts` (`limits.fileSize = resolveMaxUploadBytes() + 1`) và nâng `client_max_body_size 52m;` trong `frontend/nginx.conf`, bổ sung kiểm thử biên đúng `1 MB` trả `201` bên cạnh `1 MB + 1 B` trả JSON `400` trong `backend/src/modules/material/material.controller.spec.ts`
- [X] T028 [US2] **[F-02]** Tạo `backend/src/common/config/trusted-proxy.ts` (`TrustedProxyResolver` kiểm hop-0 qua `TRUSTED_PROXY_HOST` / `TRUSTED_PROXY_IPS`), tích hợp vào `backend/src/main.ts`, loại bỏ đọc thô `x-forwarded-for` trong `backend/src/modules/auth/guards/rate-limiter.guard.ts`, và bổ sung kiểm thử HTTP Express/Supertest trong `backend/src/modules/auth/guards/rate-limiter.guard.spec.ts` (chặn giả mạo XFF cả qua proxy lẫn truy cập trực tiếp và không khóa đồng loạt người dùng khác sau Nginx)
- [X] T029 [US3] **[F-03]** Cập nhật `backend/src/common/config/env.validation.ts` chặn mọi tiền tố `changeme*` cho `JWT_SECRET` & `POSTGRES_PASSWORD` (kể cả chuỗi `.env.example`), bổ sung test trong `env.validation.spec.ts`, và khai báo `NODE_ENV=development`, `TRUSTED_PROXY_HOST`, `EDUBRANCH_NETWORK_NAME` trong `.env.example`
- [X] T030 [US4] **[F-04]** Đọc động cấu hình PG/MinIO và gating `QA_LIVE` thực cho `ai-service/tests/test_ingestion/test_live_flow1.py`; bổ sung ephemeral MinIO (`ci-minio`), biến `MINIO_*` và fail-closed skip-ban PG/MinIO/BE E2E vào `.github/workflows/ai-service-ci.yml` và `.github/workflows/ci.yml`
- [X] T031 [US4] **[F-05]** Đính chính `docs/DOCUMENTATION-HANDOFF.md` (`2.116/2.146` khóa EN, tách bạch chạy mới tại `33d9aea` vs tái sử dụng `485` BE unit / `427` BE E2E / `778` AI offline từ `RCV-04` `ef5ca79`) và đính chính danh mục test skip thực tế cùng nguồn bằng chứng trong `specs/019-core-hardening-db-ci/record.md`
- [X] T032 [US3] **[F-06]** Tham số hóa `TRUST_PROXY: ${TRUST_PROXY:-true}`, `TRUSTED_PROXY_HOST: ${TRUSTED_PROXY_HOST:-frontend}`, `TRUSTED_PROXY_IPS` và tên mạng `${EDUBRANCH_NETWORK_NAME:-edubranch_network}` trong `docker-compose.yml` để dựng Docker stack cô lập không xung đột
- [X] T033 [US2] **[F-07]** Đồng bộ `AdminService.getSettings().limits.maxFileSize` theo `resolveMaxUploadMb()` (`backend/src/modules/admin/admin.service.ts` + `admin.service.spec.ts`); đặt `MATERIAL_UPLOAD_TIMEOUT_MS = 75_000` trong `frontend/src/services/materialService.ts` (+ `materialService.spec.ts` + `frontend/package.json`); bảo vệ `ai-service/app/ingestion/service.py` không chốt `COMPLETED` sau khi Gateway đã timeout `FAILED` (+ test trong `test_ingestion_failure_cleanup.py`)
- [X] T034 Chạy lại trọn bộ `QG1` (`backend` lint/build/unit/E2E PG16 + fail-closed DB-down + prod secret check; `ai-service` pytest PG16+MinIO; `frontend` lint/unit/build + l10n release; `docker compose config`; `git diff --check`) và kiểm chứng live trên Docker stack cô lập `eba-spec019-qg3` + Chrome (bao gồm upload đúng `50 MB` vs `50 MB + 1 B` qua Nginx & trực tiếp, rate limit sau proxy/trực tiếp, timeout ingestion thật và UI VI/EN `07.2`/`10.9`/Materials/AdminSettings) rồi xuất candidate patch + SHA-256 mới trình `Independent Reviewer`

---

## Dependencies & Execution Order

### Phase Dependencies
- **Phase 1 (`T001–T002`)** → không phụ thuộc, chạy đầu tiên.
- **Phase 2 (`T003–T005`)** → phụ thuộc Phase 1; mở khóa nền kiểm thử cho các pha sau.
- **Phases 3, 4, 5, 6 (`US1`..`US4`)** → có thể thực hiện tuần tự theo độ ưu tiên `US1 → US2 → US3 → US4` (hoặc song song các tệp gắn `[P]`); toàn bộ `Q19-1 → B`, `Q19-2 → A`, `Q19-3 → A` đã được PO chốt nên không còn nhiệm vụ nào chờ làm rõ.
- **Phase 7 (`T026`)** → chạy sau khi hoàn tất `T001`–`T025`.

### Parallel Opportunities
- `T004`/`T005` (`MigrationRunner`) độc lập hoàn toàn với `T003` (`require-postgres.ts`).
- Trong `US1`: `T006`/`T008` (`course.service.ts`) độc lập tệp với `T007`/`T009`/`T010` (`admin-format.ts`, `admin.service.ts`).
- Trong `US2`: `T015` (`ai-client.service.ts`) và `T016` (`rate-limiter.guard.ts`) độc lập tệp với `T014` (`material.controller.ts` / `material.service.ts`).
- Trong `US3`: `T020` (`env.validation.ts` + `ai-service/app/core/*`) độc lập tệp với `T021` (`V9` SQL).
