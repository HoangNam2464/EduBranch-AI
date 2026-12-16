# Quickstart & Verification Guide: `SLICE-02 / Spec 020`

**Date**: `2026-12-06` | **Spec**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

---

## 1. Kiểm thử Kỹ thuật Tự động (`QG1` — Sau khi có `G7` và hoàn tất `T001`–`T025`)

1. Backend Lint, Build (Rule B1), Unit & Fail-Closed PG16 E2E (V1..V10)

```powershell
Set-Location D:\CAPSTONE_2026\EduBranch-AI-full-audit\backend
npm run lint
npm run build
npm test -- --runInBand
npm run test:e2e -- --runInBand
```

2. AI Service Pytest trên PostgreSQL 16 + MinIO (0 DB/MinIO skips)

```powershell
Set-Location D:\CAPSTONE_2026\EduBranch-AI-full-audit\ai-service
pytest --cov=app -rs -v
```

3. Frontend Lint, Unit, Build & L10N Strict Gate

```powershell
Set-Location D:\CAPSTONE_2026\EduBranch-AI-full-audit\frontend
npm run lint
npm test
npm run build
Set-Location D:\CAPSTONE_2026\EduBranch-AI-full-audit
node scripts/l10n-approval-check.mjs --strict
```

---

## 2. Kịch bản Nghiệm thu Trình duyệt Thật (`QG3 — Browser First Acceptance`)

Thực hiện trên Google Chrome thật với đủ 6 container Docker đang chạy (`frontend`, `backend`, `ai-service` nội mạng, `postgres` đã chạy `V10`, `redis`, `minio`):

1. **Tải tài liệu mới & Kiểm tra Màn `02.7` (`US2` + `US4`)**:
   - Đăng nhập tài khoản Giảng viên sở hữu khóa học (`gv.tranminhkhoi@vku.udn.vn`) qua form `/login`.
   - Tải lên tệp giáo trình PDF/DOCX nhiều trang → xác nhận trạng thái `COMPLETED`.
   - Bấm mở màn Kiểm tra nguồn RAG (`02.7` — `/lecturer/courses/:courseId/materials/:materialId/chunks`).
   - Xác nhận: thẻ KPI hiển thị đúng **Số đoạn trích** và **Số trang** (không còn `"—"` với PDF); danh sách đoạn trích hiển thị đầy đủ nội dung thực tế, huy hiệu `#01`, `Trang X`, số token `<= 600`; thử ô tìm kiếm từ khóa và chuyển trang đoạn trích; bấm `F5` reload giữ nguyên dữ liệu; chuyển đổi `VI ↔ EN` ở `1440px` & `1024px` (`0px` tràn ngang, `0` lỗi console).
2. **Kiểm tra Phân quyền Nghiêm ngặt trên `02.7` (`B4` / `BE-PROP-1`)**:
   - Đăng nhập tài khoản Sinh viên đã ghi danh khóa học (`sv.nguyenminhanh@vku.udn.vn`), Quản trị viên (`admin.qtht@vku.udn.vn`), và một Giảng viên thứ hai không sở hữu khóa học → truy cập URL `02.7` và `GET /api/v1/materials/:id/chunks` → xác nhận bị chặn `403 Forbidden` `100%`.
3. **Sinh `Review Study` bằng AI & Tạo Thủ công (`US1` + `US3`)**:
   - Đăng nhập lại Giảng viên sở hữu khóa học → mở `/lecturer/ai-studio` (`07.6`).
   - Chọn **Phương án B** (*Tình huống phân tích mở — Sinh bằng AI*), đi qua Bước 2 (`07.5`: nhập chủ đề, tích chọn tài liệu `COMPLETED`) và Bước 3 (`07.7`: kiểm tra bảng tóm tắt hiển thị đúng chế độ `Review Study`) → bấm *"Sinh bản nháp"*.
   - Xác nhận: hộp thoại tiến trình `03.2` xuất hiện (không tự ngắt ở `30s`), sinh xong mở thẳng màn biên tập `03.7` (`/lecturer/cases/:caseId/review`) với `status = DRAFT`, đầy đủ `contextText` và `problemText` bám sát giáo trình (`0` lời giải mẫu viết hộ sinh viên, `0` điểm số).
   - Duyệt xuất bản 4 bước (`DRAFT → REVIEWED → APPROVED → PUBLISHED`), đăng nhập Sinh viên mở làm bài `Review Study` xác nhận luồng học thông suốt đầu-cuối.
   - Quay lại `/lecturer/ai-studio`, chọn **Phương án C** (*Tạo thủ công từ đầu*) → xác nhận vẫn tạo nháp thủ công bình thường.
4. **Kiểm chứng Khử trùng Bền vững Qua Restart (`T1`)**:
   - Gửi yêu cầu `POST /api/v1/cases/generate` với `idempotencyKey` cố định → nhận `caseId_1`; khởi động lại container `backend` & `ai-service` → gửi lại đúng yêu cầu đó → xác nhận trả về đúng `caseId_1` và tổng số dòng trong bảng `cases` không đổi; gửi cùng `idempotencyKey` nhưng đổi `topicHint` → nhận `409 Conflict`.
