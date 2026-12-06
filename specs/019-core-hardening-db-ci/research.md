# Phase 0 Research: Gia cố Bảo mật Cốt lõi, Toàn vẹn Truy vấn, Dọn Schema Legacy V9 & Chuẩn hóa Cổng CI (Spec 019)

**Date**: `2026-12-06` | **Feature**: [spec.md](spec.md)

---

## 1. Khử tích Đề-các SQL trong `CourseService.getStudentDashboard` (`BE-A01`)

- **Decision (`[PO-ĐÃ-XÁC-NHẬN: Q19-1 → B, 2026-12-06]`)**: Sửa truy vấn `attemptsRes` trong `backend/src/modules/course/course.service.ts` bằng cách gỡ bỏ hoàn toàn phép nối `JOIN course_enrollments` khỏi `attemptsRes`, chỉ giữ `JOIN cases cs ON cs.id = ba.case_id JOIN courses c ON c.id = cs.course_id WHERE ba.student_id = $1 AND ba.is_completed = FALSE AND cs.status = 'PUBLISHED' AND c.is_active = TRUE`. Nhờ đó mỗi lượt làm đang dở hợp lệ của chính sinh viên đăng nhập (bao gồm cả lượt làm trên tình huống `PUBLISHED` mở qua đường dẫn trực tiếp chưa ghi danh theo `OPD-001 → A`) xuất hiện đúng `1` lần duy nhất mà không tự động ghi danh hay mở rộng quyền khóa học (`enrolledCourses` và `recentCases` vẫn truy vấn qua `course_enrollments`).
- **Rationale**: Nguyên nhân gốc tại `course.service.ts:348` là nối `ce.course_id = cs.course_id` mà thiếu `ce.student_id = ba.student_id`. Sửa trực tiếp điều kiện SQL giải quyết triệt để ở tầng dữ liệu mà không cần lọc trùng tạm bợ ở tầng JavaScript hay Frontend.
- **Alternatives considered**: Khử trùng bằng `SELECT DISTINCT ON (ba.id)` — bị loại vì che giấu lỗi logic nối bảng và vẫn đọc nhầm lượt làm khi lớp có sinh viên khác ghi danh.

---

## 2. Giới hạn Luồng Multer, Kiểm tra UUID & Timeout Ingestion (`BE-A03`)

- **Decision**:
  1. Khai báo `FileInterceptor("file", { limits: { fileSize: resolveMaxUploadBytes() } })` trên `POST courses/:courseId/materials` kết hợp một `ExceptionFilter` / `Interceptor` cục bộ chuyển lỗi `PayloadTooLargeException` (`LIMIT_FILE_SIZE`) thành `BadRequestException("File exceeds maximum allowed size (50MB)")` (`HTTP 400`).
  2. Gắn `new ParseUUIDPipe({ version: "4" })` (hoặc `new ParseUUIDPipe()` chấp nhận mọi UUID chuẩn `8-4-4-4-12` để tương thích cả UUID fixture kiểm thử `11111111-1111-1111-1111-111111111111`) lên `@Param("courseId")` và `@Param("id")` ở cả 5 phương thức của `MaterialController`.
  3. Bổ sung `AbortController` với `AI_INGESTION_TIMEOUT_MS` (mặc định `60000` ms, đọc qua `resolveTimeoutMs`) trong `AiClientService.processMaterial`.
  4. **`[PO-ĐÃ-XÁC-NHẬN: Q19-2 → A, 2026-12-06]`**: Kiểm tra chữ ký nhị phân đầu tệp ngay tại Backend Gateway (`%PDF-` tương ứng `0x25 0x50 0x44 0x46 0x2D` cho PDF; `PK\x03\x04` tương ứng `0x50 0x4B 0x03 0x04` cho DOCX) và ném `BadRequestException` (`HTTP 400`) trước khi tải tệp lên MinIO hoặc chèn dòng vào `teaching_materials`; đồng thời giữ nguyên kiểm tra cấu trúc và nội dung văn bản thực sự tại `ai-service` parser (`pypdf` / `python-docx` đánh dấu `FAILED`, `chunk_count = 0` nếu thân tệp hỏng/rỗng) và cập nhật bộ đệm kiểm thử biên `50 MB` hợp lệ trong `backend/test/material-upload.spec.ts` mang tiền tố `%PDF-1.4\n`.
- **Rationale**:
  - Giữ mã lỗi `400` kèm chuỗi `"50MB"` bảo toàn 100% hợp đồng kiểm thử hiện hành tại `backend/test/material-upload.spec.ts:189-190` trong khi vẫn cắt luồng đọc mạng ngay tại byte thứ `50 MB + 1`.
  - Dùng `new ParseUUIDPipe()` (không khóa cứng `version: "4"`) rất quan trọng vì các unit/integration test hiện có dùng UUID mẫu `11111111-1111-1111-1111-111111111111`!
- **Alternatives considered**: Giữ nguyên `PayloadTooLargeException` (`413`) — làm vỡ bài test `QA-003 AC-2` đã được duyệt trước đó; dùng `ParseUUIDPipe({ version: "4" })` — làm gãy các fixture UUID hằng số trong test.

---

## 3. Chống Giả mạo `X-Forwarded-For` trên `RateLimiterGuard` (`BE-A06`)

- **Decision**:
  - Trong `backend/src/main.ts`, chỉ bật `httpAdapter.getInstance().set("trust proxy", 1)` khi biến môi trường `TRUST_PROXY === "true"` (mặc định `false` khi chạy trực tiếp hoặc sau Nginx nội bộ chưa lọc header, và cấu hình `proxy_set_header X-Forwarded-For $remote_addr;` nếu đi qua Nginx).
  - Trong `RateLimiterGuard`, lấy địa chỉ IP tin cậy từ `req.ip || req.socket?.remoteAddress || "127.0.0.1"` (tuyệt đối không đọc trực tiếp `req.headers["x-forwarded-for"]` thủ công). Đồng thời, nếu body request có trường `email` (đăng nhập/đăng ký), kiểm tra song song khóa theo IP (`ratelimit:ip:<ip>:<path>`) và khóa kết hợp theo tài khoản (`ratelimit:acct:<normalized_email>:<path>`).
- **Rationale**: Kể cả khi kẻ tấn công xoay vòng IP botnet hoặc đứng sau proxy, khóa theo `email` ngăn chặn vét cạn mật khẩu vào một tài khoản cụ thể, đồng thời không đọc thô `x-forwarded-for` triệt tiêu hoàn toàn lỗ hổng Probe `P15`.
- **Alternatives considered**: Chuyển toàn bộ bộ đếm sang Redis ngay ở `SLICE-01` — không cần thiết cho kiến trúc 1 replica hiện tại và làm tăng bề mặt thay đổi của các unit test không dựng Redis.

---

## 4. Cô lập Hạ tầng `ai-service`, Kiểm tra Bí mật Khởi động & Port PR `#103` (`BE-A04`, `GH-02`)

- **Decision**:
  - **`[PO-ĐÃ-XÁC-NHẬN: Q19-3 → A, 2026-12-06]`**: Bảo toàn tên volume mặc định `${POSTGRES_VOLUME_NAME:-casetree-ai_postgres_data}` trong `docker-compose.yml` đúng quy tắc `SERVICE-BOUNDARIES.md §5.3`, bỏ `container_name` cứng hoặc tham số hóa để không xung đột khi chạy song song stack kiểm thử, gỡ hoàn toàn mục `ports:` khỏi `ai-service` trong `docker-compose.yml` (chỉ giữ `expose: ["8000"]` trong mạng nội bộ `edubranch_network`), và tạo tệp ghi đè `docker-compose.dev.yml` ánh xạ `127.0.0.1:${AI_SERVICE_PORT:-8000}:8000` phục vụ phát triển/kiểm thử cục bộ.
  - Mở rộng `backend/src/common/config/env.validation.ts` và thêm `@model_validator` trong `ai-service/app/core/config.py` để từ chối khởi động khi `NODE_ENV=production` / `APP_ENV=production` mà `AI_SERVICE_API_KEY`, `REDIS_PASSWORD`, `MINIO_ROOT_PASSWORD` / `MINIO_SECRET_KEY` mang giá trị mặc định mẫu (`changeme*`, `minioadmin`). Sử dụng `hmac.compare_digest` trong `ai-service/app/core/security.py`.
  - Port nguyên vẹn 2 phần đóng góp sạch từ PR `#103` (`6260d85`):
    1. `EBA-115`: `client.on("error", onClientError)` + `client.removeListener("error", onClientError)` + `client.release(destroyClient)` trong `MigrationRunner.run()` cùng unit test trong `migration-runner.spec.ts`.
    2. `EBA-114`: `matchingAuditEventTypes` & `matchingLoginFailureReasons` trong `admin-format.ts` và `admin.service.ts` cùng unit tests trong `admin.service.spec.ts` (giữ `Co-authored-by: Nguyen Duc Anh`). Tuyệt đối **không** chạm tới các tệp `case-tree.validator.ts` / `update-case-node.dto.ts` của PR `#103`.
- **Rationale**: Bảo toàn công sức thành viên, giữ nguyên vẹn bất biến `Terminal A` của PR `#109`, và đóng cứng ranh giới bảo mật nội bộ.
- **Alternatives considered**: Cherry-pick toàn bộ commit `ff5252d` của PR `#103` — bị loại vì commit đó trộn chung hunk `case-tree.validator.ts` xung đột trực tiếp với `Terminal A`.

---

## 5. Dọn Schema Di sản V1 & Ràng buộc Duy nhất `lecturer_feedback` (`T6`, `BE-A08`)

- **Decision**: Tạo `backend/migrations/V9__legacy_cleanup_and_constraints.sql` dùng khối giao dịch `DO $$ ... $$` (transactional DDL tương thích 100% với `MigrationRunner`):
  1. Đếm số bản ghi trong `debate_messages`, `debate_sessions`, `student_arguments`, `simulation_sessions` (nếu bảng còn tồn tại); nếu bất kỳ bảng nào có `COUNT(*) > 0` thì `RAISE EXCEPTION` để dừng an toàn; nếu tất cả bằng `0` thì `DROP TABLE` theo đúng thứ tự khóa ngoại ngược.
  2. Kiểm tra `lecturer_feedback` không có cặp trùng `branching_attempt_id` hoặc `review_submission_id`; xóa 2 index thường `idx_feedback_attempt_id`, `idx_feedback_submission_id` và tạo 2 `UNIQUE INDEX` từng phần `uq_feedback_branching_attempt`, `uq_feedback_review_submission`.
  3. Xóa thư mục bản sao lỗi thời `infrastructure/postgres/migrations/` (`V1..V4`) và cập nhật `docs/database/DATA-MODEL.md`.
- **Rationale**: Tuân thủ nghiêm ngặt `03-engineering-and-task-standards.md §3` (không sửa `V1..V8`, không dùng `CONCURRENTLY` bên trong giao dịch migration) và yêu cầu `T6` của PO.
- **Alternatives considered**: Đổi tên bảng sang `_deprecated_*` mà không xóa — vẫn để lại thuật ngữ cấm trong `information_schema.tables` khi hội đồng kiểm tra CSDL.

---

## 6. Fail-Closed DB Tests, `Rule B1`, Backend ESLint & Cổng CI (`BE-A05`, `BE-A09`, `AI-A04`, `T9`)

- **Decision**:
  - Tạo hàm dùng chung nhỏ `backend/test/helpers/require-postgres.ts` (hoặc cập nhật trực tiếp `beforeAll` trong các tệp `*.integration.e2e-spec.ts`): mặc định khi kết nối PostgreSQL thất bại sẽ `throw err` làm đỏ bài test ngay lập tức, trừ khi đặt tường minh `ALLOW_SKIP_DB_TESTS=true`.
  - Bổ sung `backend/tsconfig.build.json` (`"extends": "./tsconfig.json"`, `"rootDir": "src"`, `"include": ["src/**/*"]`, `"exclude": ["node_modules", "test", "dist", "**/*spec.ts"]`) và trỏ `"build": "nest build -p tsconfig.build.json"` để đầu ra luôn là `dist/main.js` khớp `Dockerfile` và `npm run start:prod` (`Rule B1`).
  - Xóa `@nestjs/swagger` và `@nestjs/throttler` khỏi `backend/package.json`; bổ sung `eslint` + `@typescript-eslint/parser` + `@typescript-eslint/eslint-plugin` với cấu hình tối giản không phá vỡ code hiện có để `npm run lint` chạy thực chất (`exit 0`).
  - Sửa `ai-service/tests/test_generation/test_live_flow2.py`: đọc `(settings.postgres_host, settings.postgres_port)`, đặt điều kiện `QA_LIVE == "1"` cho bước gọi LLM trực tiếp `generate_case`, và tách kiểm thử chu trình DFS sang cấu trúc `Terminal A` hợp lệ.
  - Chuẩn hóa `.github/workflows/{ai-service-ci.yml, frontend-ci.yml, backend-ci.yml, ci.yml}` để chạy đầy đủ PG16 + `V1..V9` cho AI CI & Integration CI, `npm run lint` cho Backend CI và `node scripts/l10n-approval-check.mjs --release` cho Frontend CI.
- **Rationale**: Không cài đặt bất kỳ công nghệ runtime mới nào (không cần ADR mới cho `SLICE-01`), đóng trọn vẹn các khoảng trống kiểm định trước khi bước vào các gói tính năng lớn `SLICE-02`..`08`.
- **Alternatives considered**: Xóa lệnh `lint` khỏi `backend/package.json` — làm giảm chất lượng kiểm tra tĩnh của Backend.
