# Quickstart & Validation Guide: Spec 019 (`SLICE-01`)

**Date**: `2026-12-06` | **References**: [spec.md](spec.md) · [data-model.md](data-model.md) · [api-and-ci-contracts.md](contracts/api-and-ci-contracts.md)

---

## 1. Điều kiện Tiên quyết

- Node.js 20 LTS, Python 3.12, Docker Engine đang chạy (`pgvector/pgvector:pg16`).
- Biến môi trường PostgreSQL kiểm thử trỏ vào DB tạm cô lập (tuyệt đối không xóa hay ghi đè DB làm việc `edubranch_ai`).

---

## 2. Trình tự Kiểm chứng Đầu-Cuối Sau Khi Triển khai (`G8 / QG1`)

### Bước 1 — Kiểm tra Tĩnh, Biên dịch `dist/main.js` & Unit Tests Backend
```powershell
Set-Location backend
npm run lint
npm run build
Test-Path dist/main.js
```

Phải trả về True (Rule B1)

```powershell
npm test -- --runInBand
```
- **Kỳ vọng**: Cả 3 lệnh trả `exit 0`; `dist/main.js` tồn tại; bao gồm các unit test mới cho `BE-A01`, `BE-A03`, `BE-A04`, `BE-A06`, `EBA-114`, `EBA-115`.

### Bước 2 — Kiểm chứng Âm tính Fail-Closed Khi Mất Kết nối PostgreSQL (`BE-A05`)
```powershell
$env:POSTGRES_PORT="54399"
Remove-Item Env:ALLOW_SKIP_DB_TESTS -ErrorAction SilentlyContinue
npm run test:e2e -- test/migration.integration.e2e-spec.ts --runInBand
```
- **Kỳ vọng**: Lệnh PHẢI trả về mã thoát **khác `0`** (báo đỏ ngay lập tức thay vì skip xanh giả tạo).

### Bước 3 — Kiểm chứng Thực thi Migration `V1..V9` & Bộ E2E Thực tế Trên PostgreSQL 16 (`T6`, `BE-A01`, `BE-A03`, `BE-A06`, `EBA-114`)
Khởi chạy container pgvector:pg16 cô lập cho kiểm thử

```powershell
$env:POSTGRES_PORT="55432"
npm run test:e2e -- --runInBand
```
- **Kỳ vọng**:
  - `exit 0`, không có dòng cảnh báo skip PostgreSQL nào.
  - Xác nhận trên PG16: `information_schema.tables` có `0` bảng trong tập `('simulation_sessions','student_arguments','debate_sessions','debate_messages')`; `pg_indexes` có đủ `uq_feedback_branching_attempt` và `uq_feedback_review_submission`; kịch bản chèn thử 1 dòng vào bảng di sản trước khi chạy `V9` bị chặn bởi `RAISE EXCEPTION`.

### Bước 4 — Kiểm chứng AI Service `pytest` Trên PostgreSQL 16 Với Schema `V1..V9` (`AI-A04`, `T9`)
```powershell
Set-Location ../ai-service
pytest --cov=app --cov-report=xml -v
```
- **Kỳ vọng**: `exit 0`; toàn bộ các bài kiểm thử trong `tests/test_retrieval_boundary.py` thực thi thật trên PG16 (`0` skipped do thiếu DB), và `tests/test_generation/test_live_flow2.py` không gây lỗi khi `QA_LIVE` chưa bật.

### Bước 5 — Kiểm chứng Cổng L10N & Cấu hình Docker Compose (`BE-A04`)
```powershell
Set-Location ..
node scripts/l10n-approval-check.mjs --release
docker compose config --quiet
Test-Path infrastructure/postgres/migrations
```

Phải trả về False (BE-A08)
- **Kỳ vọng**: Cả hai lệnh `exit 0`; thư mục migration trùng lặp đã được dọn sạch.
