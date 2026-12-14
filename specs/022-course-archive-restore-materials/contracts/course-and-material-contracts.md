# Phase 1 API & L10N Contracts: `SLICE-04 / Spec 022` (`Course Code, Archive/Restore & Material Re-upload`)

**Date**: `2026-12-06` | **Spec**: [spec.md](../spec.md) | **Migrations**: `V12__course_audit_event_types.sql` *(mở rộng `audit_events_event_type_check` cho `COURSE_ARCHIVED` & `COURSE_RESTORED`; bảng `courses` giữ nguyên cột `course_code` & `is_active`)*

---

## 1. Public REST API Contracts — Khóa học (`B1, B2, B5, B6`)

1. **`POST /api/v1/courses` & `PUT /api/v1/courses/:courseId`** (`@Roles('LECTURER')`):
   - `courseCode`: bắt buộc chuỗi khác rỗng sau khi `trim()` (`1..32` ký tự; trả `400 Bad Request` nếu thiếu hoặc toàn khoảng trắng).
   - V20 bổ sung `sectionCode` (1–32 ký tự, viết hoa, bắt đầu bằng chữ hoặc số, cho phép thêm dấu chấm, gạch dưới và gạch ngang), `semester` (1, 2, 3 tương ứng HK1, HK2, hè) và dùng `academicYear` của V19 (năm bắt đầu). API đọc trả `section_code`, `semester`, `academic_year`. Lớp cũ có thể thiếu cả mã lớp và học kỳ. Khi có một trong hai trường này, lớp phải có đủ cả ba.
   - Khi tạo, sửa hoặc khôi phục, hai lớp đang hoạt động không được trùng giảng viên, mã học phần (bỏ khoảng trắng và không phân biệt hoa thường), mã lớp, học kỳ và năm học. Các giá trị thiếu tương ứng được xem là bằng nhau. Trả HTTP 409 với `code=COURSE_OFFERING_EXISTS` khi trùng.
   - Nếu khóa học đang lưu trữ (`is_active = false`), `PUT /api/v1/courses/:courseId` trả `409 Conflict` (`COURSE_ARCHIVED_READ_ONLY`).
   - Các API đọc (`GET /courses`, `GET /courses/:id`, `GET /student/courses`, `GET /admin/courses`) giữ tương thích ngược `courseCode: string | null` cho dữ liệu lịch sử `course_code IS NULL` (tuyệt đối không tự sinh mã giả).
2. **`PATCH /api/v1/courses/:courseId/archive` & `PATCH /api/v1/courses/:courseId/restore`** (`@Roles('LECTURER')`, chủ sở hữu khóa học):
   - Đặt `is_active = false` (`archive`) hoặc `is_active = true` (`restore`), trả `200 OK` kèm bản ghi khóa học cập nhật (`403` nếu không sở hữu, `404` nếu không tồn tại).
3. **`PATCH /api/v1/admin/courses/:courseId/archive` & `PATCH /api/v1/admin/courses/:courseId/restore`** (`@Roles('ADMIN')`):
   - Đặt `is_active = false` / `true` và ghi sự kiện vào `audit_events` (`COURSE_ARCHIVED` / `COURSE_RESTORED`).

---

## 2. UI & L10N Contracts — Tài liệu `02.4–02.5b` (`B3` & `UI-MAT-01`)

- Dòng tài liệu `processingStatus === 'FAILED'` hiển thị nút **"Tải lên lại"** (`VI`) / **"Re-upload"** (`EN`), mở hộp thoại chọn tệp thay thế; sau khi tệp mới tải lên thành công, bản ghi `FAILED` cũ được xóa sạch.
- Khi `uploadMaterial` nhận lỗi đầu vào HTTP `400` (sai chữ ký `%PDF-`/`PK\x03\x04`, sai đuôi tệp hoặc `> 50 MB`), hộp thoại hiển thị hướng dẫn kiểm tra định dạng PDF/DOCX và dung lượng tối đa `50 MB` thay vì thông báo lỗi mạng (`UI-MAT-01`).
- Mọi khóa tiếng Anh mới đăng ký trạng thái `PROPOSED` trong `docs/l10n/shared-copy-review.md` (`l10n-approval-check.mjs --strict` `exit 0`).
