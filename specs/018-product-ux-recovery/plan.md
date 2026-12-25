# Implementation Plan: RCV-05 — Nâng chất lượng trải nghiệm EduBranch AI

**Branch**: `feature/product-ux-recovery` · **Date**: 04/12/2026 · **Spec**: [spec.md](spec.md) · **Gate**: G3 đã duyệt ngày 04/12/2026. Chờ G7

## Summary

[ĐỀ-XUẤT] Cải thiện ba điểm nối của sản phẩm: vào và xem lại lượt làm Branching; nộp → nhận xét → phản tư của Review Study kèm Challenge; AI Studio → Editor → xuất bản và Feedback/Statistics của Lecturer. Dùng DS hiện hành để thống nhất shell, trạng thái, icon và hành động. Khôi phục 04.2b qua các API hiện có. Phương án thiết kế đã được PO duyệt. Đồng bộ đúng các frame R04-DESIGN và màn có delta đã chốt sau khi có quyền ghi Figma theo phạm vi G7. [Phương án thiết kế](design.md)

## Technical Context

| Hạng mục | Quyết định hoặc dữ kiện |
| --- | --- |
| Ngôn ngữ và stack | [DỮ-KIỆN] React 19, TypeScript, Tailwind CSS, i18next, Vite, NestJS gateway và PostgreSQL hiện hành. Dùng `paths.ts`, `apiClient`, DS `src/components/ds`, `src/components/feedback` và Lucide hiện có. |
| Phạm vi phân tầng | [ĐỀ-XUẤT] FE trình bày, điều hướng, giữ state cục bộ và xử lý trạng thái. Gateway tiếp tục là nguồn quyền và ghi nhận nghiệp vụ. Không có thay đổi API/BE/DB/AI-service, dependency, CI hoặc `.specify` tracked. |
| Dữ liệu và quyền 04.2b | [ĐỀ-XUẤT] E3 → E7 lọc theo case + Case Detail → E6 nếu được phép gửi. Chỉ nhận kết quả khớp `submissionId`, `caseId`, `studentId`, mode và principal hiện tại. Kiểm tra case/queue cũng khớp học phần. Hủy hoặc bỏ qua kết quả cũ khi chuyển URL/tài khoản. [Hợp đồng](contracts/existing-feedback.md) |
| Điều hướng quay lại | [ĐỀ-XUẤT] Giữ URL queue đang hoạt động và ngữ cảnh qua history nội bộ có kiểm tra. Chỉ quay lại hai điểm vào Lecturer Feedback đã có, truyền filter không chứa nội dung bài. Refresh/truy cập trực tiếp vẫn mở chi tiết. Khi không có nguồn Back đã kiểm tra, về overview. Không đặt quy ước canonical toàn sản phẩm. |
| Màn hẹp và accessibility | [ĐỀ-XUẤT] Dùng reflow theo bề rộng nội dung, giữ scroll nội vùng bảng/cây; sidebar auto-compact dưới 1024 theo R01, không ghi đè lựa chọn desktop. Group phương án native radio hoặc tương đương hành vi, focus rõ, label và lỗi liên kết. Chủ động reuse Button/Field/OptionCard phù hợp. Bảo toàn tab order, modal focus trap và ESC hiện có. |
| VI/EN | [ĐỀ-XUẤT] Sửa số đếm có count interpolation, kiểm tra số ít/số nhiều. Thay đổi base locale dùng registry hiện sở hữu key, không đăng ký trùng. Mapped lỗi Inspector theo trạng thái thật, dịch nhóm khoa và nhãn được PO duyệt, giữ giá trị dữ liệu ứng dụng. Tách dev check, PO English copy approval và release check. |
| Kiểm thử | [ĐỀ-XUẤT] Cổng QG theo workflow. Playwright/Vite/Gateway thật với Postgres/Redis/MinIO đã có, fixture riêng. So 1024/1280/1440/1920 x VI/EN, 3–4 vòng QG3 cho màn trong scope, có ảnh trước/sau, status HTTP và lỗi console. [Verification](quickstart.md) |

## Constitution Check

| Nguyên tắc | Đối chiếu trước thiết kế |
| --- | --- |
| AGENTS 5–7, R01 §0, Figma authority | [DỮ-KIỆN] Các hạng mục mở nằm trong Clarifications. Giữ 05.5/05.6 HOLD, route policy, typography toàn cục và các mục chưa duyệt. Figma chính thức chỉ sync theo quyết định cụ thể của PO. |
| FND §3 và SERVICE-BOUNDARIES | [ĐỀ-XUẤT] FE dùng gateway và service sẵn có, giữ auth guards, owner check và DTO. Scoped 04.2b không cần endpoint mới. Nếu cần field/API, quyền hay nghiệp vụ mới, dừng phần phụ thuộc và trình PO. |
| FND §4–6 và recovery invariants | [ĐỀ-XUẤT] Bảo toàn DEC-01 fail-closed, terminal explicit, enrollment/direct-link, lifecycle, một lần nhận xét, phản tư và Zero Grading. Chủ bài chỉ đọc nhận xét của mình. No new grading/AI authoring in Lecturer. |
| AGENTS 8–12 và workflow QG1–QG7 | [ĐỀ-XUẤT] Stakeholder duyệt AC, locale và Figma. Chứng cứ đúng SHA, đầy đủ locale/viewport trong kế hoạch. QG2/QG3 có reviewer độc lập, QG4 checker release, QG7 retest đúng develop merge. |
| FND §7, policy §7 | [DỮ-KIỆN] Một nhánh local theo feature. Planning docs và ignored active feature pointer ở worktree riêng, không product implementation trước G7. |

## Project Structure

### Documentation (this feature)

```text
specs/018-product-ux-recovery/
├── spec.md
├── record.md
├── plan.md
├── design.md
├── research.md
├── data-model.md
├── contracts/existing-feedback.md
├── quickstart.md
├── checklists/requirements.md
├── checklists/pilot-ux.md
└── tasks.md
```

[ĐỀ-XUẤT] Các API/data model giữ hợp đồng hiện hành. Đọc [research](research.md), [data model](data-model.md) và [binding 04.2b](contracts/existing-feedback.md) để đối chiếu quyền, quan hệ và trạng thái.

### Source Code (repository root)

[ĐỀ-XUẤT] Phạm vi file sau G7 theo nhóm dưới đây. Các test chuyên biệt chỉ bổ sung ở suite được liệt kê khi cần chứng minh hồi quy.

| Nhóm | File được đề xuất | Màn / AC |
| --- | --- | --- |
| A · Branching | `frontend/src/pages/branching/BranchingCasePlayerPage.tsx`, `frontend/src/pages/branching/components/parts.tsx`, `frontend/src/pages/branching/StudentAttemptsHistoryPage.tsx`, `frontend/src/pages/branching/BranchingReviewPage.tsx`, `frontend/src/pages/branching/ReflectionPage.tsx` | 05.1/2/4/7/9/10 · AC-01/02/03/11/12 |
| B · Review/Challenge Student | `frontend/src/pages/review-study/ReviewStudyPage.tsx`, `frontend/src/pages/feedback/ReviewFeedbackPage.tsx`, `frontend/src/pages/challenge/ChallengeSupportPage.tsx` | 06.2/06.3/Dedicated · AC-04/05/11/12 |
| C · Studio/Editor | `frontend/src/pages/cases/AiStudioPage.tsx`, `frontend/src/pages/cases/CaseReviewPage.tsx`, `frontend/src/pages/cases/CaseReviewParts.tsx` | 07.6, 03.4/03.5 · AC-06/11/12 |
| D · Feedback Lecturer | `frontend/src/pages/feedback/LecturerFeedbackPage.tsx`, `frontend/src/pages/feedback/StudentSubmissionFeedbackPage.tsx`, `frontend/src/pages/feedback/components/SubmissionFeedbackForm.tsx` (mới nếu cần dùng chung composer), `frontend/src/pages/feedback/lecturerFeedbackLogic.ts` | 04.1/04.2b · AC-07/08/11/12. Dùng service E3/E6/E7 và `caseService` hiện có. |
| E · Statistics | `frontend/src/pages/statistics/StatisticsPage.tsx` | 04.3 · AC-09/11/12 |
| F · Shell/Field | `frontend/src/layouts/shell/AppShell.tsx`, `frontend/src/layouts/shell/Sidebar.tsx`, `frontend/src/layouts/shell/useSidebarCollapsed.ts`, `frontend/src/pages/auth/RegisterPage.tsx`, `frontend/src/pages/auth/components/AuthLayout.tsx`, `frontend/src/pages/materials/RagSourceInspectorPage.tsx` | Shell ba role, 00.4/00.5 và 02.7 · AC-10/11/12 |
| L · Locale và source registry | `frontend/src/locales/vi.json`, `frontend/src/locales/en.json`, `docs/l10n/shared-copy-review.md`, registry dự kiến cho các key base trong slice. Kiểm owner theo T003 trước khi đổi. Nếu dự kiến chạm registry khác, đưa vào phạm vi file để PO duyệt trước G7. | M02, M-3b/c/d, F-RCV01-L2, nhãn và state · AC-03/05/06/09/10/11/12 |
| V · Verification | `frontend/tests/e2e/branching-terminal-consistency.spec.ts`, `frontend/tests/e2e/enrollment-role-isolation.spec.ts`, `frontend/tests/e2e/review-study-challenge.spec.ts`, `frontend/tests/e2e/ai-studio-sources.spec.ts`, `frontend/tests/visual/visual.spec.ts`; có thể thêm `frontend/tests/e2e/lecturer-feedback-detail.spec.ts` cho 04.2b. | QG1/2/3, tất cả AC. Giữ fixtures chạy thường, ghi bằng chứng dưới baseline/SHA riêng. |
| H · Design handoff | `specs/018-product-ux-recovery/design.md`; đích Figma được đề nghị cụ thể trong hồ sơ G7. Ghi node ID và readiness sau khi có quyền ghi và sync. | AC-01–12, các extension R04-DESIGN, parity M03 và a11y. |

[ĐỀ-XUẤT] Chia đợt theo `A` Student Branching, `B–D` lifecycle liên vai trò, `E–F` consistency, sau đó final visual/l10n. Các nhóm chia sẻ locale dùng một bước tổng hợp. Files ngoài bảng, thay đổi registry khác hoặc mở scope sản phẩm trình lại PO. Admin domain, Profile, sidebar label business, course list/query, OAuth/reset, API đọc đoạn trích, global font, migrations, provider/model, pipeline và CI giữ phạm vi riêng.

## Complexity Tracking

- [DỮ-KIỆN] 04.2b có route nhưng còn trang unavailable trong source, trong khi E3/E7 hoạt động. Tách module hiển thị khỏi composer khi đủ để dùng chung một đường ghi. Nếu extract không khả thi, giữ thay đổi trên các file D được duyệt và không tạo quy tắc submit mới.
- [ĐỀ-XUẤT] Không bind dữ liệu chi tiết theo `history.state` hoặc cache queue. E3 là bước bắt buộc cho chính URL và principal. Nếu E7 thiếu đúng bản ghi hoặc Case Detail lệch, báo không khả dụng và khóa ghi. Không cần log payload bài nộp trong bằng chứng.
- [DỮ-KIỆN] Figma 04.2b có đề xuất Lưu nháp, điều hướng bài trước/sau, transcript và bộ đếm 2000 trong mockup. Hợp đồng nhận xét hiện hữu tối đa 3000 và một lần gửi theo FR-05/20 đã duyệt. Draft, previous/next và transcript Lecturer cần phạm vi nghiệp vụ riêng. PO đã duyệt biến thể 04.2b theo hiện trạng hợp đồng tại G3. Lưu nháp và quyền đọc transcript Lecturer nằm ngoài RCV-05. [Đối chiếu 04.2b](contracts/existing-feedback.md)

## Phạm vi bổ sung · Final UX Closure

- [PO-ĐÃ-XÁC-NHẬN · T021] Dùng heading focus được trong inspector 04.2 và khôi phục focus trong `LecturerFeedbackPage.tsx`. [DỮ-KIỆN] 04.1 dùng nhãn locale hiện hành cho giá trị ALL và chuyển số đếm sang tùy chọn PENDING. Data, API, route và logic lọc dùng hợp đồng có sẵn.
- [PO-ĐÃ-XÁC-NHẬN · T022] Reference được xem xét cho 00.4, 00.5 và 04.2b. [DỮ-KIỆN] Delta visual trong repo gồm `frontend/tests/visual/figma/04.2b.png`, `frontend/tests/visual/screens.ts` và `frontend/tests/visual/session.ts`. Suite chờ queue có dữ liệu ở 04.1, mở inspector thật ở 04.2 và chờ bài nộp cùng composer ở 04.2b. Bằng chứng thuộc thư mục Final Closure và truy về SHA-256 của candidate.
- [PO-ĐÃ-XÁC-NHẬN · T023] PO ghi quyết định copy theo phiếu 77 dòng. Implementer giao chỉ dẫn duyệt và đối chiếu với checker hiện hành. QG2/QG3 cần reviewer độc lập trên fingerprint mới.
- [PO-ĐÃ-XÁC-NHẬN · T024] R05-FA-M01 chỉ thay đổi focus và thông báo E6 trong `frontend/src/pages/feedback/LecturerFeedbackPage.tsx`. Tái sử dụng khóa ghi, copy locale và token hiện có. V06 kiểm E6 bằng phím qua queue tổng và queue theo case, bao gồm pending, ghi thành công, thử lại và reconcile.

