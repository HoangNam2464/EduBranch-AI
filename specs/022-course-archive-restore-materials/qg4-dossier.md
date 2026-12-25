# Quality Gate 4 (`QG4`) & L10N Approval Dossier — `BLOCK 03 / Spec 022` (`022-course-archive-restore-materials`)

> - **Canonical Candidate SHA-256 (`33` non-spec allowlisted paths)**: `486220017140e61f462b99e5e9eae169054882eff7f714a44992753723d3152f`
> - **Phân loại QA giao diện (`Addendum §1, §2`)**: **`Agent Autonomous Browser QA (QG3): PASS`** *(KHÔNG ghi nhận là `Human UAT` hay `PO trực tiếp nghiệm thu`)*
> - **Trạng thái cổng**: `QG1 PASS (8/8)` · `QG2 PASS (4/4 CHK [x])` · `QG3 Live Chrome PASS` → **Sẵn sàng chờ PO phê duyệt `45` khóa tiếng Anh `PROPOSED` + cấp quyền `QG4 / Commit / PR / QG6 Merge`**

## 1. Tóm tắt Kiểm chứng (`QG1` → `QG3`)
- **`QG1`**: `l10n --strict` `0` errors; BE Unit `45/45` (`553/553`), Cold-DB PG16 E2E `19/19` (`445/445` gồm `V1..V12`); FE `oxlint` `0` errors, Unit `103/103` (`391/391`), Build `0`.
- **`QG2` (`dd534a37`)**: `4/4` `CHK001`–`CHK004` `[x]`, `0` lỗi phát hiện qua toàn bộ 4 adversarial probes (`B1` legacy `NULL` + `400` DTO, `6` write locks `409` trên khóa lưu trữ, `COURSE_ARCHIVED`/`COURSE_RESTORED` `audit_events` + `10.9` search, `B3` & `UI-MAT-01`).
- **`QG3` (`9d1be0af` trên Chrome thật)**: Kiểm chứng đầy đủ `B1` (`FIN402 -> FIN402A` + chặn khoảng trắng), `B2/B5/B6` (Lưu trữ & Khôi phục ở cả Giảng viên `02.1` lẫn Admin `10.5` + `10.9` logs `VI/EN`), `B3` (`"Tải lên lại"` / `"Re-upload"` tự động gỡ bản ghi `FAILED` cũ khi bản mới lên `COMPLETED`), và **đóng dứt điểm `UI-MAT-01`** (`0` chữ `"kiểm tra kết nối"` khi HTTP `400`), `0px` overflow trên `1024/1280/1440/1920px`.

## 2. Bảng `45` Khóa Tiếng Anh Mới (`PROPOSED`) Của `Spec 022` Trình PO Phê duyệt

| # | Khóa i18n (`en.json`) | Bản gốc Tiếng Việt (`vi.json`) | Bản Tiếng Anh Đề xuất (`PROPOSED`) |
|---:|---|---|---|
| 1 | `g2.courses.restoreAction` | Khôi phục khóa học {{name}} | Restore course {{name}} |
| 2 | `g2.courses.editButton` | Chỉnh sửa khóa học | Edit course |
| 3 | `g2.courses.archiveButton` | Lưu trữ khóa học | Archive course |
| 4 | `g2.courses.restoreButton` | Khôi phục khóa học | Restore course |
| 5 | `g2.courses.archivedReadOnlyNotice` | Khóa học đang ở trạng thái lưu trữ. Hãy khôi phục khóa học để chỉnh sửa thông tin, tải tài liệu hoặc sinh Case Study mới. | This course is archived. Restore the course to edit its details, upload materials, or generate new Case Studies. |
| 6 | `g2.courses.createDialog.codeMaxLength` | Mã môn học tối đa 32 ký tự. | The course code must be at most 32 characters. |
| 7 | `g2.courses.editDialog.title` | Chỉnh sửa thông tin khóa học | Edit course details |
| 8 | `g2.courses.editDialog.description` | Cập nhật tên học phần, mã môn học bắt buộc và mô tả khóa học. | Update the course title, required course code, and course description. |
| 9 | `g2.courses.editDialog.submit` | Lưu thay đổi | Save changes |
| 10 | `g2.courses.editDialog.saving` | Đang lưu… | Saving… |
| 11 | `g2.courses.editDialog.failed` | Không lưu được thay đổi khóa học. Vui lòng thử lại. | Could not save course changes. Please try again. |
| 12 | `g2.courses.editDialog.archivedConflict` | Khóa học đã được lưu trữ nên không thể chỉnh sửa cho tới khi khôi phục. | This course is archived and cannot be edited until restored. |
| 13 | `g2.courses.editDialog.successTitle` | Đã cập nhật khóa học | Course updated |
| 14 | `g2.courses.editDialog.successMessage` | Đã lưu thông tin mới cho {{label}}. | Saved updated details for {{label}}. |
| 15 | `g2.courses.restoreDialog.title` | Khôi phục khóa học {{name}}? | Restore course {{name}}? |
| 16 | `g2.courses.restoreDialog.message` | Khóa học sẽ mở lại trong danh sách đang giảng dạy; bạn có thể chỉnh sửa thông tin, tải tài liệu và sinh Case Study mới. | The course will reopen in your active teaching list so you can edit details, upload materials, and generate new Case Studies. |
| 17 | `g2.courses.restoreDialog.confirm` | Khôi phục khóa học | Restore course |
| 18 | `g2.courses.restoreDialog.pending` | Đang khôi phục… | Restoring… |
| 19 | `g2.courses.restoreDialog.failed` | Không khôi phục được khóa học. Vui lòng thử lại. | Could not restore the course. Please try again. |
| 20 | `g2.courses.restoreDialog.successTitle` | Đã khôi phục khóa học | Course restored |
| 21 | `g2.courses.restoreDialog.successMessage` | {{label}} đã hoạt động trở lại. | {{label}} is active again. |
| 22 | `g2.materials.uploadDialog.invalidFileRejected` | Tệp không hợp lệ hoặc vượt giới hạn cho phép | Invalid file format or size limit exceeded |
| 23 | `g2.materials.uploadDialog.invalidFileRejectedHint` | Vui lòng chọn tệp PDF hoặc DOCX chuẩn (đúng định dạng tệp gốc, tối đa 50 MB mỗi tệp). | Please choose a valid native PDF or DOCX document (up to 50 MB per file). |
| 24 | `g2.materials.uploadDialog.archivedRejected` | Không thể tải tài liệu vào khóa học đang lưu trữ | Cannot upload materials to an archived course |
| 25 | `g2.materials.reuploadReplaceNotice` | Bạn đang tải tệp thay thế cho «{{name}}». Sau khi tệp mới xử lý hoàn tất, bản ghi lỗi cũ sẽ được tự động gỡ bỏ. | You are uploading a replacement for “{{name}}”. Once the new file finishes processing, the failed record will be removed automatically. |
| 26 | `g2.materials.archivedUploadLocked` | Khóa học đang lưu trữ nên tạm khóa tải tài liệu mới cho tới khi được khôi phục. | Material uploads are locked while this course is archived until it is restored. |
| 27 | `g2.materials.toast.reuploaded` | Đã tải lên lại tài liệu và gỡ bản ghi lỗi cũ. | Replacement material uploaded and failed record removed. |
| 28 | `g2.materials.toast.uploadInvalidFile` | Tệp tải lên bị từ chối: chỉ chấp nhận PDF/DOCX hợp lệ tối đa 50 MB. | Upload rejected: only valid PDF or DOCX files up to 50 MB are accepted. |
| 29 | `g6.courses.noCode` | Chưa có mã | No code |
| 30 | `g6.courses.action.archive` | Lưu trữ khóa học | Archive course |
| 31 | `g6.courses.action.restore` | Khôi phục khóa học | Restore course |
| 32 | `g6.courses.dialog.archiveTitle` | Lưu trữ khóa học {{name}}? | Archive course {{name}}? |
| 33 | `g6.courses.dialog.archiveDescription` | Khóa học sẽ chuyển sang trạng thái đã lưu trữ. Tài liệu, đoạn trích và Case Study hiện có được bảo toàn; giảng viên hoặc quản trị viên có thể khôi phục bất cứ lúc nào. | The course will move to archived status. Existing materials, chunks, and Case Studies are preserved and can be restored anytime by the owner lecturer or an administrator. |
| 34 | `g6.courses.dialog.archiveConfirm` | Lưu trữ khóa học | Archive course |
| 35 | `g6.courses.dialog.archivePending` | Đang lưu trữ… | Archiving… |
| 36 | `g6.courses.dialog.restoreTitle` | Khôi phục khóa học {{name}}? | Restore course {{name}}? |
| 37 | `g6.courses.dialog.restoreDescription` | Khóa học sẽ mở lại trạng thái đang hoạt động trên toàn hệ thống; giảng viên có thể tiếp tục cập nhật học liệu và sinh Case Study. | The course will return to active status across the platform so the lecturer can resume updating materials and generating Case Studies. |
| 38 | `g6.courses.dialog.restoreConfirm` | Khôi phục khóa học | Restore course |
| 39 | `g6.courses.dialog.restorePending` | Đang khôi phục… | Restoring… |
| 40 | `g6.courses.dialog.cancel` | Hủy bỏ | Cancel |
| 41 | `g6.courses.toast.archiveSuccess` | Đã lưu trữ khóa học {{name}} | Archived course {{name}} |
| 42 | `g6.courses.toast.restoreSuccess` | Đã khôi phục khóa học {{name}} | Restored course {{name}} |
| 43 | `g6.courses.toast.actionError` | Không thể thay đổi trạng thái lưu trữ khóa học. Vui lòng thử lại. | Could not update course archive status. Please try again. |
| 44 | `g6.logs.events.COURSE_ARCHIVED` | Lưu trữ khóa học | Course archived |
| 45 | `g6.logs.events.COURSE_RESTORED` | Khôi phục khóa học | Course restored |

---

## PO QG4 Approval Record (2026-12-07)
- **PO L10N Approval**: Approved all 45 Spec 022 English keys (APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022).
- **PO QG4 Verdict**: PASS WITH CONDITIONS (consolidated batch authorization on 2026-12-07; Figma live comparison remains BLOCKED on workspace quota; Agent Autonomous Browser QA is strictly recorded separately from Team QA and Human UAT).