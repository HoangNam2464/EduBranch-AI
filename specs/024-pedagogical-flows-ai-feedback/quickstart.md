# Quickstart & Browser First Acceptance Guide: `SLICE-06 / Spec 024`

1. **Automated `QG1`**: Backend + AI Service + Frontend + `l10n --strict` (`V1..V13`).
2. **Real-Browser `QG3` (`1024/1280/1440/1920px` · `VI` & `EN`)**:
   - Giảng viên bật `is_pivotal` trên 1 nút cây quyết định và đặt `max_attempts = 2` → xuất bản.
   - Sinh viên đi cây ở bố cục 2 cột (`C2`), chọn phương án rồi bấm xác nhận (`C1`, `0` lộ hệ quả), vào `Journey Review` bị yêu cầu nhập lập luận ở nút then chốt (`C3`) trước khi nộp phản tư; thử Retry vượt `2` lần bị chặn `409` (`C4`); thử sửa `reasoning` sau khi nộp `reflection` bị chặn (`BE-A09`).
   - Giảng viên mở `04.2b`, bấm **AI gợi ý nhận xét** (`C8`), kiểm tra `0` điểm số/xếp loại, chỉnh sửa và bấm gửi → Sinh viên xem nhận xét trên cả `05.4`/`05.8`/`05.9` (`C5`) và `06.3` có `lecturerName`; kiểm tra direct-link `05.1` không còn log `403` phụ (`UI-DC-01`).
