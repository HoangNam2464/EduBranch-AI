# Hồ sơ Sẵn sàng `G7` (`G7 Readiness Dossier`) — `BLOCK 05 / Spec 026` (`026-design-typography-responsive-l10n`)

- **Trạng thái cổng hiện tại**: `G0–G6 COMPLETED (Analyze PASS)` — **Sẵn sàng nhận quyền `G7` từ Product Owner ngay sau khi lô `Spec 021–025` hoàn tất tích hợp vào `develop`**.
- **Nhánh triển khai dự kiến**: `fix/design-typography-responsive-l10n` (phân nhánh từ `develop` sau khi merge `Spec 021–025`, kế thừa đầy đủ `V1..V15`).
- **Kế thừa & Đối soát phụ thuộc đã hoàn tất (`2026-12-06`)**:
  1. Đã hiệu chỉnh chính xác đường dẫn tệp trong `spec.md` & `plan.md`: `frontend/src/pages/dashboard/StudentDeskPage.tsx` (thay cho tên cũ `StudentDashboardPage.tsx`), đồng thời ghi nhận cải tiến điều hướng trực tiếp thẻ `REVIEW_STUDY` trên `StudentDeskPage.tsx` phát hiện từ `Spec 023` `QG3`.
  2. Đã khóa danh sách `22` tệp allowlist độc lập (`.agents/rules/01-ui-design-standards.md`, `docs/05_FIGMA.md`, `docs/mvp-scope/MVP-FIGMA-REGISTER.md`, `docs/l10n/shared-copy-review.md`, `frontend/package.json`, `frontend/src/index.css`, `ErrorBoundary.tsx`, `LandingPage.tsx`, `StudentDeskPage.tsx`, `ReviewStudyPage.tsx`, `ProfileEditPage.tsx`, `CaseReviewPage.tsx`, và xóa đúng `3` tệp mã chết `0` imports `FE-A06`).
  3. **Ranh giới Figma `Q7`**: `Figma` hiện ở chế độ chỉ đọc mặc định theo `02-agent-operating-policy.md §11`; mọi đồng bộ trực tiếp lên tệp Figma Cloud (`FIG-01..06`) chỉ thực hiện nếu PO cấp quyền ghi cụ thể, còn chuẩn hóa mã nguồn (`@fontsource/plus-jakarta-sans` + `@fontsource/inter`, Light Theme tokens, `0px` tràn ngang `390px–1920px`, dọn `30` khóa `STALE`) sẵn sàng thực thi ngay khi có `G7`.
  4. **Tuyệt đối chưa chỉnh sửa bất kỳ tệp mã sản phẩm nào thuộc phạm vi `Spec 026` trước khi có lệnh `G7` của PO.**
