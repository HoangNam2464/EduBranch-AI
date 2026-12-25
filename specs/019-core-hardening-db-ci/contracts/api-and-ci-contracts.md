# Phase 1 Interface & CI Contracts (Spec 019)

**Date**: `2026-12-06` | **Scope**: Backend REST Gateway (`/api/v1/*`) & GitHub Actions Workflows (`.github/workflows/*`)

---

## 1. Hợp đồng REST API (`/api/v1/*`)

### 1.1. `GET /api/v1/student/dashboard` (`BE-A01`)
- **Quyền**: `@Roles("STUDENT")` (JWT bắt buộc).
- **Hợp đồng bất biến dữ liệu trả về (`200 OK`)**:
  - Giữ nguyên cấu trúc JSON `{ status: "SUCCESS", data: { enrolledCourses, recentCases, activeCases, stats: { totalEnrolled, totalActiveCases, totalPublishedCases } } }`.
  - Mảng `activeCases`: các phần tử có `id` (`branching_attempts.id`) **duy nhất tuyệt đối** (`new Set(activeCases.map(x => x.id)).size === activeCases.length`), thuộc về chính `studentId` trong JWT, `is_completed = false`, `cases.status = 'PUBLISHED'`, `courses.is_active = true`.
  - `stats.totalActiveCases === activeCases.length`.
  - **Phạm vi hiển thị (`Q19-1 → B`)**: Bao gồm mọi lượt làm `branching_attempts` đang dở hợp lệ của chính `studentId` trên các tình huống `PUBLISHED` thuộc khóa học `is_active = true`, kể cả các tình huống mở qua đường dẫn trực tiếp chưa ghi danh; tuyệt đối không tự động ghi danh và không đưa khóa học chưa ghi danh vào `enrolledCourses` hay `recentCases`.

### 1.2. `GET /api/v1/admin/logs` (`GH-02` / `EBA-114` — Đối chiếu Figma `10.9` `536:9348`)
- **Quyền**: `@Roles("ADMIN")`.
- **Tham số truy vấn**: `search?: string`, `eventType?: AuditEventType | AuditEventType[]`, `timeRange?: "today" | "7d" | "30d" | "all"`, `order?: "newest" | "oldest"`, `page?: number`, `size?: number`.
- **Hành vi mở rộng của `search`**:
  - Ngoài khớp `ILIKE` đã thoát ký tự đặc biệt trên `u.full_name`, `u.email`, `ae.event_type`, `ae.meta->>'caseTitle'`, `ae.meta->>'fileName'`, `ae.meta->>'targetName'`, hệ thống ánh xạ `search` (trim + lowercase) qua bảng nhãn VI/EN của 10 `AuditEventType` (`matchingAuditEventTypes`) và 3 mã lý do đăng nhập thất bại (`matchingLoginFailureReasons` trên `ae.meta->>'reason'`).
  - Cấu trúc JSON trả về giữ nguyên 100% tương thích với `AdminLogsPage.tsx`.

### 1.3. Nhóm Endpoints Tài liệu Giảng dạy (`BE-A03`)
- **Áp dụng `ParseUUIDPipe` cho tham số đường dẫn**:
  - `POST /api/v1/courses/:courseId/materials`
  - `GET /api/v1/courses/:courseId/materials`
  - `GET /api/v1/materials/:id`
  - `PATCH /api/v1/materials/:id`
  - `DELETE /api/v1/materials/:id`
  - Truyền `:courseId` hoặc `:id` không phải UUID hợp lệ → trả **`400 Bad Request`** (`Validation failed (uuid is expected)`), không bao giờ trả `500`.
- **Giới hạn luồng tải tệp, Chữ ký nhị phân (`Q19-2 → A`), Timeout & Đồng bộ Admin (`F-01`, `F-07`)**:
  - Qua cả Gateway trực tiếp lẫn Nginx reverse proxy (`client_max_body_size 52m`), tệp hợp lệ đúng bằng ngưỡng **`MAX_UPLOAD_SIZE_MB * 1024 * 1024`** (mặc định **`50 MB` = `52.428.800 bytes`**) phải **thành công (`201`)** nhờ `FileInterceptor` đặt `limits.fileSize = maxBytes + 1` và `MaterialService` kiểm tra `file.size > maxBytes`.
  - Tệp từ **`maxBytes + 1` byte** trở lên bị ngắt ngay tại Multer và trả về **`400 Bad Request` JSON** với thông điệp chứa `"50MB"` mặc định (hoặc `${mb}MB` khi cấu hình khác), tương thích `QA-003 AC-2` (Nginx không trả HTML `413`).
  - `GET /api/v1/admin/settings` trả `limits.maxFileSize` khớp động `${resolveMaxUploadMb()} MB` theo `MAX_UPLOAD_SIZE_MB`.
  - Frontend `materialService.uploadMaterial` dùng timeout riêng `MATERIAL_UPLOAD_TIMEOUT_MS = 75_000` (`> 60s` AI ingestion timeout và `< 180s` Nginx `proxy_read_timeout`).
  - Tệp sai chữ ký nhị phân đầu tệp (`%PDF-`, `PK\x03\x04`) bị từ chối **`400 Bad Request`** tại Gateway trước MinIO/DB; tệp hỏng thân tiếp tục do `ai-service` parser xử lý thành `FAILED`, `chunk_count = 0`.
  - Cuộc gọi nội bộ `POST /internal/v1/ingestion/process` dùng `AbortSignal` theo `AI_INGESTION_TIMEOUT_MS` (mặc định `60000` ms); khi Gateway hết hạn chuyển tài liệu về `FAILED`, `ai-service` phải từ chối chốt `COMPLETED` (`WHERE processing_status IN ('PENDING', 'PROCESSING')`), rollback transaction và xóa sạch `document_chunks` mà không ghi đè lỗi timeout.

### 1.4. Giới hạn Tần suất Xác thực (`POST /api/v1/auth/login` & `/register` — `BE-A06` + `F-02`)
- Express dùng `configureTrustProxy` (`TRUST_PROXY` kết hợp `TRUSTED_PROXY_HOST` mặc định `frontend` trên Docker Compose và/hoặc `TRUSTED_PROXY_IPS`), chỉ tin cậy hop TCP trực tiếp (`hopIndex === 0`) của proxy đã xác minh; kết nối trực tiếp tới `:8080` bị từ chối tin `X-Forwarded-For` và bị phạt theo địa chỉ peer thực tế.
- `RateLimiterGuard` **chỉ đọc `req.ip || req.socket?.remoteAddress`** (không tự phân tách `req.headers["x-forwarded-for"]`) kết hợp khóa chuẩn hóa theo `email`; người dùng hợp lệ khác phía sau cùng Nginx được tách biệt theo IP cuối cùng do Nginx gắn, không gây khóa đồng loạt. Khi vượt ngưỡng, trả **`429 Too Many Requests`** kèm các header `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.

---

## 2. Hợp đồng Cổng Kiểm tra Tự động GitHub Actions (`OPT-D T9` & `GH-06`)

Chuẩn hóa tên Job cố định để sẵn sàng cấu hình Required Status Checks trên GitHub Ruleset:

| Tệp Workflow | Tên Job Chuẩn (Status Check Name) | Các bước bắt buộc trong Job |
|---|---|---|
| `.github/workflows/backend-ci.yml` | `NestJS Build & Test` | Dựng service `pgvector/pgvector:pg16` → `npm ci` → **`npm run lint`** → `npm run build` (xác minh tồn tại `dist/main.js`) → `npm test -- --runInBand` → kiểm tra sẵn sàng PG16 + `vector` → `npm run test:e2e -- --runInBand` (fail-closed, `0` suite PG bị skip). |
| `.github/workflows/ai-service-ci.yml` | `FastAPI Tests (Python 3.12)` | Dựng service **`pgvector/pgvector:pg16`** + **`ci-minio`** (`127.0.0.1:9000`) → nạp `V1..V9` → `pip install` → `pytest --cov=app --cov-report=xml -rs -v` với `QA_LIVE=0` và bước **fail-closed** nếu bài PG/MinIO (`test_retrieval_boundary`, `test_challenge_retrieval_db`, `test_ingestion_edge_live`, `test_live_flow1`) bị skip; chỉ giữ 3 test LLM thật sau `QA_LIVE=1`. |
| `.github/workflows/frontend-ci.yml` | `React Build (Node 20)` | `npm ci` → `npm run lint` → `npm test` → **`node ../scripts/l10n-approval-check.mjs --release`** → `npm run build`. |
| `.github/workflows/ci.yml` | `Backend (NestJS)` / `AI Service (FastAPI)` / `Frontend (React)` | Dựng `pgvector:pg16` + **`ci-minio`**, chạy fail-closed skip-ban trên **cả** Backend E2E lẫn AI Pytest (`-rs -v`), `npm run lint` Backend và `l10n-approval-check.mjs --release` Frontend trước khi mở Release PR vào `main`. |
