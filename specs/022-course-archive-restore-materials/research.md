# Phase 0 Research, Data Model & Contracts: `SLICE-04 / Spec 022`

**Date**: `2026-12-06` | **Spec**: [spec.md](spec.md)

---

## 1. Kiến trúc & Cơ sở Dữ liệu (`0` Migration Mới)
- Bảng `courses` trong `V1` đã có sẵn cột `course_code VARCHAR(50)` (`NULLABLE` ở tầng DB để bảo toàn khóa học cũ theo `Batch Clarify B1`) và `is_active BOOLEAN NOT NULL DEFAULT TRUE`.
- Do đó, `Spec 022` **không tạo thêm tệp SQL migration mới**, giữ nguyên sự độc lập hoàn toàn với trục migration `V10..V14`!
- Ràng buộc `B1` được thực thi nghiêm ngặt tại `CreateCourseDto` (`@IsString() @Transform(trim) @MinLength(1) @MaxLength(50)`) và `UpdateCourseDto` (thay vì `PartialType` cho phép bỏ trống `courseCode`, `UpdateCourseDto` yêu cầu khi lưu chỉnh sửa khóa học phải có `courseCode` hợp lệ khác rỗng, đồng thời `CourseService.updateCourse` kiểm tra `is_active = TRUE` — nếu `FALSE` trả `409 ConflictException`).

## 2. Hợp đồng API Mới & Mở rộng
1. `POST /api/v1/courses` & `PUT /api/v1/courses/:courseId` (`@Roles('LECTURER')`): bắt buộc `courseCode` không rỗng (`400` nếu thiếu; `409` nếu sửa khóa học đã lưu trữ).
2. `PATCH /api/v1/courses/:courseId/archive` & **`PATCH /api/v1/courses/:courseId/restore`** (`@Roles('LECTURER')`, chủ sở hữu khóa học): đặt `is_active = FALSE` / `TRUE` một cách lũy đẳng, trả về bản ghi khóa học đã cập nhật.
3. **`PATCH /api/v1/admin/courses/:courseId/archive`** & **`PATCH /api/v1/admin/courses/:courseId/restore`** (`@Roles('ADMIN')`): cho phép Admin lưu trữ hoặc khôi phục bất kỳ khóa học nào trên màn `10.5` và ghi sự kiện kiểm toán `COURSE_ARCHIVED` / `COURSE_RESTORED` vào `audit_events`.
4. Luồng *"Tải lên lại"* (`B3`): Trên `MaterialsPage.tsx`, khi bấm **"Tải lên lại"** ở dòng `FAILED`, modal upload giữ `reuploadTargetId`; ngay sau khi `materialService.uploadMaterial` trả về bản ghi mới thành công, gọi `materialService.deleteMaterial(reuploadTargetId)` (nếu xóa bản ghi `FAILED` cũ gặp lỗi phụ thì vẫn tải lại danh sách không làm mất tệp mới).
5. Khắc phục `UI-MAT-01`: Trong modal upload của `MaterialsPage.tsx`, kiểm tra mã HTTP của lỗi tải lên: nếu `status === 400 || status === 413 || status === 415`, hiển thị dòng hướng dẫn phụ `g2.materials.uploadDialog.invalidFileHint` (*"Chỉ hỗ trợ tệp PDF hoặc DOCX hợp lệ tối đa 50 MB."*), chỉ hiển thị gợi ý kiểm tra mạng khi không có phản hồi máy chủ hoặc lỗi `5xx`/timeout!
