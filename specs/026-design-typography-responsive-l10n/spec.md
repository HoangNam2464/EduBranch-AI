# Feature Specification: Chuẩn hóa Typography (`Plus Jakarta Sans` + `Inter`), Sửa Lỗi Responsive/Token Giao diện (`390px–1920px`), Đồng bộ Figma & Làm sạch L10N/Mã Chết (`BLOCK 05 / Spec 026`)

**Feature Branch**: `fix/design-typography-responsive-l10n` | **Created**: `2026-12-06` | **Status**: `G0–G6 Completed (Analyze PASS)` — Awaiting PO `G7` Authorization

## Clarifications (`Session 2026-12-06 — 0 Open Clarifications`)
- **Typography (`OPT-D T7`, `FIG-01`)**: Chuẩn hóa cặp phông chữ **`Plus Jakarta Sans`** (tiêu đề / điểm nhấn thương hiệu) + **`Inter`** (văn bản nội dung / bảng biểu / biểu mẫu, hỗ trợ trọn vẹn dấu tiếng Việt) xuyên suốt ứng dụng Web và đối chiếu đồng bộ với Figma.
- **Chủ đề màu (`OPT-D T8`, `FIG-03`)**: Giữ nhất quán Light Theme (*Academic Navy `#2A4E7F` & Sky `#00A5F5`*), gỡ bỏ mọi biểu tượng/mảnh ghép Dark Mode còn sót.
- **Phạm vi đóng Findings Mở**: Đóng dứt điểm `FE-A01`, `FE-A05`, `FE-A06`, `RUN-01`, `RUN-03`, `RUN-05`, `UI-SD-01`, `UI-SD-02`, `UI-CR-01` và dọn sạch `30` khóa `STALE` trong `docs/l10n/shared-copy-review.md`.

## Functional Requirements & Success Criteria
- **FR-001 (`T7`, `FIG-01`)**: Cài đặt và khai báo `@fontsource/plus-jakarta-sans` + `@fontsource/inter` (thay thế phông cũ) trong `frontend/src/index.css` / cấu hình style, đảm bảo hiển thị sắc nét dấu tiếng Việt trên mọi trình duyệt.
- **FR-002 (`FE-A01`)**: Thay thế 3 class màu không tồn tại trong TailwindCSS v4 (`bg-danger-bg`, `text-danger-text`, `bg-error-surface`) bằng token chuẩn `bg-error-bg`, `text-error-text` trên `ReviewStudyPage.tsx` và `ProfileEditPage.tsx`.
- **FR-003 (`FE-A05`, `RUN-01`)**: Khắc phục tràn ngang ở `390x844` trên `LandingPage.tsx` (`overflowPx = 0`), bổ sung `ErrorBoundary` toàn cục + màn `/500` (`01.7`) và khai báo `tsx` rõ ràng trong `frontend/package.json` `devDependencies`.
- **FR-004 (`UI-SD-01`, `UI-SD-02`, `RUN-03`, `RUN-05`, `UI-CR-01`)**:
  - Dịch huy hiệu `"Lượt làm #N"` sang khóa i18n trên `StudentDeskPage.tsx` (`UI-SD-01`), điều hướng trực tiếp thẻ `REVIEW_STUDY` sang `/student/cases/:caseId/review-study` thay vì qua màn trung gian, và sửa bố cục thẻ KPI ở `EN 1024px` không tràn viền (`UI-SD-02`), đồng thời kiểm tra `ProfileEditPage` ở `1024px`.
  - Đồng bộ nhãn đơn ngữ trên màn `VI`/`EN` (`RUN-05`: bỏ từ cấm `"Simulation"` trên Landing EN, sửa số ít `"1 step"`, cập nhật `document.title` theo ngôn ngữ), và lưu/hiển thị trích dẫn đoạn nguồn trên màn `03.4/03.7` (`UI-CR-01`).
- **FR-005 (`FE-A06`, `FIG-02..06`)**: Xóa đúng 3 tệp mã chết `0` imports (`src/stores/caseStudyStore.ts`, `src/pages/StatisticsPage.tsx`, `src/pages/student/ReviewFeedbackPage.tsx`), dọn `30` khóa `STALE` trong `docs/l10n/shared-copy-review.md`, và cập nhật `docs/mvp-scope/MVP-FIGMA-REGISTER.md` + kiểm thử Visual/Responsive `390/1024/1280/1440/1920px`.
- **SC-001..SC-004**: `0px` tràn ngang trên toàn bộ các trang ở `1024/1280/1440/1920px` (và `390px` cho trang công khai/auth) ở cả `VI` và `EN`; `l10n-approval-check.mjs --release` đạt `0` errors & `0` stale warnings; `Agent Autonomous Browser QA` xác nhận đóng `100%` `UI-SD-01/02`, `FE-A01/05/06`, `RUN-01/05`.
