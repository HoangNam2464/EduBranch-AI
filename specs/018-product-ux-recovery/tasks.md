# Tasks: RCV-05 — Product UI/UX Recovery

**[PO-ĐÃ-XÁC-NHẬN]** PO duyệt 20 task tại G5 ngày 04/12/2026. Toàn bộ task thực thi product ở đây phụ thuộc G7. Nguồn [spec](spec.md), [design](design.md), [plan và ranh giới file](plan.md), [verification](quickstart.md). Phần quyền chính thức với Figma ghi trong quyết định riêng. RCV-05 truy vết đến Master/Group/Jira của từng cụm trong [record](record.md).

## Format: `[ID] [P?] [Story] Description`

Task kiểm thử nêu điểm vào và điều kiện hoàn thành. `[P]` chỉ các tài liệu/verifier hoặc file group độc lập. Locale và shared components phải hợp nhất tuần tự.

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 [US4] Chốt SHA, snapshot Figma, fixture QA, scope theo gate và recording baseline. Dùng `specs/018-product-ux-recovery/record.md` và `specs/018-product-ux-recovery/quickstart.md`. FR-011/012, AC-11/12, SC-004, V09. Điều kiện hoàn thành là reviewer tái lập đúng baseline và nguồn ảnh.
- [x] T002 [US2] Trình PO duyệt 07.6, 06.2, 06.3, 04.2b, Dedicated Challenge và trạng thái sidebar hẹp theo R01/P0. Ghi state, data binding và nguyên tắc DS. Cập nhật provenance node trong `specs/018-product-ux-recovery/design.md` sau khi PO duyệt. Đồng bộ Figma theo quyền ghi cụ thể. FR-004/005/006/007/010/011, AC-04/05/06/07/10/11, V03–V06/V08.

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T003 [US4] Kiểm kê key VI/EN theo từng phần trong `frontend/src/locales/vi.json`, `frontend/src/locales/en.json` và `docs/l10n/shared-copy-review.md`. Dự kiến các key base quan sát được thuộc shared. Chuẩn bị PROPOSED cho thay đổi, phối hợp T015 sau khi UI ổn định. FR-012, AC-12, V02/V04/V05/V07–V09.
- [x] T004 [P] [US3] Chốt matrix role/fixture chi tiết 04.2b theo hợp đồng tại `specs/018-product-ux-recovery/contracts/existing-feedback.md` và `specs/018-product-ux-recovery/quickstart.md`. FR-007/008, AC-07/08, V06. Test chuẩn gồm exact target, bad/missing ID, chủ khóa/khác chủ khóa, rapid navigation, duplicate feedback.

## Phase 3: User Story 1 — Student chọn, hoàn thành và xem lại lượt làm (P1)

- [x] T005 [US1] Sửa row attempt, text wrap và CTA 05.1, giữ route và dữ liệu trong `frontend/src/pages/branching/BranchingCasePlayerPage.tsx` và `frontend/src/pages/branching/components/parts.tsx`. FR-001/011, AC-01/11, V01. Kiểm riêng 1024 VI/EN với sidebar mở.
- [x] T006 [US1] Hoàn chỉnh keyboard cho nhóm phương án ở `frontend/src/pages/branching/BranchingCasePlayerPage.tsx`, giữ hành vi xác nhận và reveal. FR-002, AC-02, V01. Kiểm Arrow/Space/Tab và chưa có API trước CTA xác nhận. CTA ghi đúng một lần ở `frontend/tests/e2e/branching-terminal-consistency.spec.ts` hoặc browser probe có bằng chứng.
- [x] T007 [US1] Chuẩn hóa chart legend, history và ba nơi số đếm ở `frontend/src/pages/branching/StudentAttemptsHistoryPage.tsx`, `frontend/src/pages/branching/BranchingReviewPage.tsx` và `frontend/src/pages/branching/ReflectionPage.tsx`. FR-003/011/012, AC-03/11/12, V02. Kiểm 0/1/nhiều và reload sau làm lại.

## Phase 4: User Story 2 — Student đọc bài nộp, nhận xét và Challenge (P1)

- [x] T008 [US2] Cập nhật thông tin trạng thái và CTA 06.2/06.3 trong `frontend/src/pages/review-study/ReviewStudyPage.tsx` và `frontend/src/pages/feedback/ReviewFeedbackPage.tsx` theo design đã duyệt. FR-004/011, AC-04/11, V03. Giữ ownership và phản tư theo status.
- [x] T009 [US2] Đồng nhất Dedicated Challenge và M02 trong `frontend/src/pages/challenge/ChallengeSupportPage.tsx`, dùng candidate locales của T015. FR-005/011/012, AC-05/11/12, V04. Kiểm hai mode, error/retry/back, early skip giữ transcript vòng 1 và Back, banner/footer chỉ khi hoàn tất vòng 2, bằng `frontend/tests/e2e/review-study-challenge.spec.ts`.

## Phase 5: User Story 3 — Lecturer đưa case tới lớp và phản hồi đúng bài (P1)

- [x] T010 [US3] Cập nhật 07.6 Option C, hành động thiếu nguồn và 03.4/03.5 editor trong `frontend/src/pages/cases/AiStudioPage.tsx`, `frontend/src/pages/cases/CaseReviewPage.tsx`, `frontend/src/pages/cases/CaseReviewParts.tsx`. FR-006/011/012, AC-06/11/12, V05. Kiểm manual publish và giữ DEC-01 ở `frontend/tests/e2e/ai-studio-sources.spec.ts` cùng journey Review Study hiện có.
- [x] T011 [US3] Phục hồi đọc và render 04.2b theo E3 → E7 scoped + Case Detail trong `frontend/src/pages/feedback/StudentSubmissionFeedbackPage.tsx` và mở chi tiết từ `frontend/src/pages/feedback/LecturerFeedbackPage.tsx`. FR-007/011, AC-07/11, V06. Kiểm owner, role guard, missing/lỗi và stale render khi đổi bài hoặc tài khoản.
- [x] T012 [US3] Dùng chung quy tắc composer E6, đối chiếu kết quả với bài/principal lúc gửi, status/refresh và return filter qua `frontend/src/pages/feedback/StudentSubmissionFeedbackPage.tsx`, `frontend/src/pages/feedback/LecturerFeedbackPage.tsx`, `frontend/src/pages/feedback/lecturerFeedbackLogic.ts`, `frontend/src/pages/feedback/components/SubmissionFeedbackForm.tsx` khi cần. FR-008/011, AC-08/11, V06. Thêm hồi quy cụ thể trong `frontend/tests/e2e/lecturer-feedback-detail.spec.ts` nếu suite hiện hành chưa phủ. Không đổi API/DTO.
- [x] T013 [P] [US3] Cập nhật wording và nhãn 04.3 ở `frontend/src/pages/statistics/StatisticsPage.tsx`, dùng dataset hai nhóm của E8 và locale T015. FR-009/011/012, AC-09/11/12, V07. Kiểm cả case có 0/1/nhiều lượt, và lọc theo case.

## Phase 6: User Story 4 — Điều hướng và các trạng thái nhất quán (P2)

- [x] T014 [US4] Hoàn chỉnh sidebar, active, accessible label và compact ở `frontend/src/layouts/shell/AppShell.tsx`, `frontend/src/layouts/shell/Sidebar.tsx` và `frontend/src/layouts/shell/useSidebarCollapsed.ts`. FR-010/011, AC-10/11, V08. Kiểm ba role, resize qua 1023↔1024, khôi phục manual desktop và Admin modal regression. Kiểu hiển thị hẹp theo variant Figma đã duyệt.
- [x] T015 [US4] Hợp nhất copy và số đếm đề xuất ở `frontend/src/locales/vi.json`, `frontend/src/locales/en.json` và `docs/l10n/shared-copy-review.md` theo ownership T003. Map copy bằng locale cho `frontend/src/pages/auth/RegisterPage.tsx` và `frontend/src/pages/materials/RagSourceInspectorPage.tsx`. FR-003/005/006/009/012, AC-03/05/06/09/12, V02/V04/V05/V07–V09. EN mới/sửa PROPOSED, chờ PO.
- [x] T016 [US4] Cải thiện label, lỗi và focus đúng field của đăng ký trong `frontend/src/pages/auth/RegisterPage.tsx` và `frontend/src/pages/auth/components/AuthLayout.tsx`. Giữ khóa định danh Khoa khác, dữ liệu đã nhập và payload hiện có khi đổi locale. Giữ trạng thái Inspector đúng tại `frontend/src/pages/materials/RagSourceInspectorPage.tsx`. FR-011/012, AC-11/12, V08. Verify keyboard và hai locale, không làm Auth Recovery/OAuth/chunk API.

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T017 [US4] Thực hiện QG1 và visual preflight theo `specs/018-product-ux-recovery/quickstart.md`, chạy E2E/visual suites đã liệt kê, ghi kết quả vào `specs/018-product-ux-recovery/record.md`. FR-001–012, AC-01–12, V01–V09 và SC-001–004. Kết quả, điều kiện baseline visual và ranh giới provider nằm ở [record §10](record.md#10-developer-verification).
- [ ] T018 [US4] Reviewer độc lập chạy QG2/QG3, khóa evidence cùng SHA, xác minh Figma, state và locale. Ghi conditions hoặc blockers theo `specs/018-product-ux-recovery/record.md`. FR-001–012, AC-01–12, V01–V09 và SC-001–004.
- [ ] T019 [US4] Trình PO duyệt copy EN và chạy checker release cho QG4, ghi tình trạng QG4 và test đã chạy ở `specs/018-product-ux-recovery/record.md`. FR-012, AC-12, V09. Không giả định pass từ G0 hoặc draft review.
- [ ] T020 [US4] Bàn giao PR flow QG5–QG7 theo workflow khi đủ quyền và điều kiện, cập nhật evidence trong `specs/018-product-ux-recovery/record.md`. FR-001–012, AC-01–12, V01–V09 và SC-001–004. Jira Done sau post-merge verification.

## Phần bổ sung đã được PO ủy quyền · 05/12/2026

- [x] T021 [US3] Sửa M07 focus khi mở/đóng inspector 04.2 và nhãn ALL/PENDING ở 04.1 trong `frontend/src/pages/feedback/LecturerFeedbackPage.tsx`. FR-007/011, AC-07/11, V06. Kiểm trường hợp hàng còn trong queue hoặc rời bộ lọc sau khi E6 ghi thành công.
- [x] T022 [US4] Đối chiếu 00.4/00.5 và 04.2b bằng export Figma. Chốt reference 04.2b và fixture có dữ liệu trong `frontend/tests/visual/screens.ts` và `frontend/tests/visual/session.ts`. FR-011, AC-11, V06/V09. Ghi kết quả năm budget và hồ sơ phân loại 25 màn để QG3 xem xét.
- [x] T023 [US4] Chuẩn bị thủ tục để PO duyệt 77 mục EN và đối chiếu danh sách `NOT_APPROVED`. FR-012, AC-12, V09. Việc PO trực tiếp ký duyệt và điều kiện release thuộc T019.

## Dependencies & Execution Order

- [ĐỀ-XUẤT] T001 → T002/T003/T004. T002 cần design approval cụ thể cho các màn khác Figma. T005 → T006 vì chung Player. Phần variant shell hẹp T014 phụ thuộc T002. T007 có thể song song với T005/006 khi không đụng cùng component hoặc locale.
- [ĐỀ-XUẤT] T004 → T011 → T012. T008 và T012 hội tụ tại Review Study journey V03/V06. T009 giữ regression 05.4 và CTA 06.2. T010, T013 và T014 có thể xử lý độc lập nếu tránh file chung; đồng bộ layout theo design.
- [ĐỀ-XUẤT] T015 hợp nhất cuối sau khi các slice xác định copy. T016 sau khi key/register đủ. T017 → T018 → T019 → T020 theo gate. Các pha chờ PO/copy không làm blocker cho việc soạn hồ sơ.

## Implementation Strategy

[ĐỀ-XUẤT] Cắt theo outcome người dùng. Phần đầu ưu tiên 1024 px, zero-grading và 04.2b, sau đó các bước nối, Legend/Editor/Statistics, Sidebar và VI/EN dùng chung. Kiểm thử chức năng và accessibility trước khi chốt hình ảnh. Mỗi nhóm có điểm dừng theo file scope, từng QG và điều kiện Pilot.

## Phase 8: Remediation R05-FA-M01

- [x] T024 [US3] Sửa focus và thông báo kết quả khi gửi nhận xét bằng phím trong Branching inspector 04.2. FR-011, AC-11, V06. Kiểm pending, 201, retry, 409 và quay lại queue trên đúng lượt làm, đồng thời giữ hành vi E6 của AC-08. Điểm sửa là `frontend/src/pages/feedback/LecturerFeedbackPage.tsx`. Nghiệm thu độc lập tiếp tục theo T018.

