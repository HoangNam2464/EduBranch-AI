# Feature Specification: RCV-03 — Quyền đọc khóa học và QA thành viên

**Feature Branch**: `docs/capstone-recovery-audit` (outputs); implementation đề xuất `fix/student-course-access-backend` sau G7.
**Created**: 2026-11-30. **Status**: G0 và outputs G1–G6 APPROVED bởi PO ngày 2026-11-30; G7 APPROVED bởi PO ngày 2026-11-30. Nội dung requirements giữ đúng bản đã trình.
**Input**: PO: “Duyệt G0 RCV-01 và RCV-03”. Bounded RCV-03 ở Recovery §8, không merge whole material-backend.

## Sources & scope

- [PO-ĐÃ-XÁC-NHẬN] G0 bao gồm reuse d0ab9ff và review QA016/021/022; không phải duyệt code/outputs. Nguồn normative: OPD-001→A trong PO ledger (direct PUBLISHED link được giữ), FND §1/3/4, feature-course/feature-case-review và spec011; `docs/features/FEATURE-COURSE-AND-MATERIALS.md`; spec011 case-access, spec007 chỉ reuse profile/admin contracts có liên quan.
- [DỮ-KIỆN] Parent BE-029/EBA-97, FE-028/EBA-92, FE-030/EBA-94, QA-021/EBA-103, QA-022/EBA-104, QA-016/EBA-81. Jira current assignee QA là Nam, author candidate Nguyễn Đức Anh; hai lớp không thay nhau. Live details/AC tại CSV audit, không tạo lại task ID EBA-432 từ commit cũ.
- [ĐỀ-XUẤT] Thay đúng quyền course detail của Student; review/adapt QA harness để có thể chạy lại đáng tin, bảo toàn historical evidence. Không thêm feature admin/profile/invite expiry, không UI redesign hoặc migration. Figma chỉ đọc; UI QA dùng màn hiện có. [SUPERSEDED một phần bởi Approved direct-link addition bên dưới] Exclusion FE product ban đầu có ngoại lệ đúng bảy paths PO duyệt cho FR-002; không UI redesign hoặc permission change.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Đọc khóa học đúng enrollment (Priority: P1)

[ĐỀ-XUẤT] Student chỉ đọc course detail khi đã tham gia khóa, kể cả khóa chưa tham gia có case PUBLISHED. Direct link case PUBLISHED vẫn hoạt động theo OPD-001→A.
**Why this priority**: Đóng lỗi vượt quyền metadata đã tái hiện HTTP200 thay403.
**Independent Test**: HTTP thật/PG16 với Student enrolled/unenrolled, Lecturer owner/foreign, Admin; case DRAFT/PUBLISHED, khóa tồn tại/không tồn tại.
**Acceptance Scenarios**:
1. Given known course có published case nhưng Student chưa enrolled, When GET course detail/list cases, Then403; course không lọt my courses/dashboard; không lộ invite/lecturer fields.
2. Given Student enrolled, When GET course, Then200 safe projection hiện có; course không tồn tại trả404.
3. Given direct PUBLISHED case link, When Student chưa enrolled mở case, Then200; DRAFT vẫn403, không tự enroll.
4. Given lecturer khác chủ khóa, When GET course, Then403; owner và Admin giữ quyền hiện hành.

### User Story 2 — QA021/022 cho kết quả tin cậy (Priority: P1)

[ĐỀ-XUẤT] Người kiểm thử tái chạy harness trên fixture riêng, nhận exit khác0 khi assertion sai, evidence không chứa token/password và không thay dữ liệu người dùng.
**Independent Test**: positive run trên test API/DB riêng; cố ý đặt expected status sai hoặc trả profile sai để chứng minh runner failed; kiểm cleanup exact fixture IDs và restore trong finally.
**Acceptance Scenarios**:
1. Given login hợp lệ, When harness tiếp tục, Then token thật chỉ ở memory; evidence redact trên bản sao, không parse lại token đã redact.
2. Given response sai status/shape/content hoặc request lỗi, When runner tổng kết, Then thất bại có thể phát hiện qua exit code; dashboard rỗng/null không tự PASS; profile người khác không đổi được assert thật.
3. Given API/DB không phải isolated fixture target, When chạy, Then dừng trước mutate; cleanup không wildcard/hardcode edubranch_ai hoặc demo IDs.
4. Given role isolation/admin state mutation trên fixture, When kiểm xong hoặc lỗi, Then restore state trong finally; bằng chứng mới tách khỏi historical29/11.

### User Story 3 — Giữ bằng chứng đóng góp và review QA016 (Priority: P2)

[ĐỀ-XUẤT] Reviewer nhận bundle rõ nguồn, biết phần đã chạy và phần chưa kiểm chứng.
**Independent Test**: đối chiếu đúng bảy file13a99f9 và ba file2403aaf với manifest, diff không có legacy migrations; kiểm provenance với commit author.
**Acceptance Scenarios**:
1. Given bundle QA016 từ nhánh cũ, When selective integration, Then chỉ bảy file được review, không kéo V6 migration cũ hoặc code khác; fixture target được tách trước chạy tải.
2. Given workload không gọi AI, When báo cáo latency/load, Then AI calls0 không biến thành proof live generation hoặc cost0; token/cost ghi NOT MEASURED.
3. Given QA report cũ API pass và UI chưa chạy, When cập nhật contribution, Then giữ author/SHA/date và phân biệt recovery reviewer, current assignee, retest SHA; không đánh dấu task Done toàn bộ.

### Edge Cases

[ĐỀ-XUẤT] Course missing/archived theo policy sẵn có; unenrolled course có published case; direct case link không enrollment; profile spoofed ID; API401/403/5xx; JSON lỗi/null; token redact; runner bị ngắt; cleanup target sai; ID trùng demo; UI state chưa có screenshot; invite disabled không phải time-expiry.

## Requirements *(mandatory)*

- **FR-001** [ĐỀ-XUẤT; enrollment policy, d0ab9ff remediation]: Course detail Student phải dùng enrollment EXISTS; known unenrolled403, missing404, enrolled200, không thay response shape/lecturer/Admin permissions.
- **FR-002** [PO-ĐÃ-XÁC-NHẬN; OPD-001→A/FND]: Giữ direct PUBLISHED case200 không enrollment; DRAFT403; course case-list vẫn403 nếu chưa enrolled; không implicit enrollment.
- **FR-003** [ĐỀ-XUẤT; QA021/022]: Harness phải assert status + shape + meaningful content, exit nonzero khi fail/infra absent; raw credential chỉ memory, evidence redact riêng; không coi warn-and-return trong PG tests là verification.
- **FR-004** [ĐỀ-XUẤT; policy §7, QA016/021/022]: Chỉ mutate isolated test target, fixture exact IDs/manifest, restore/cleanup trong finally; không hardcode DB người dùng, wildcard cleanup hoặc demo target. Không chạy harness cũ nguyên bản.
- **FR-005** [ĐỀ-XUẤT; contribution directive]: Giữ author và lịch sử candidate d0ab9ff/2403aaf/13a99f9; ghi evidence hồi quy riêng theo run/SHA, không overwrite bản cũ, không tự Jira Done.
- **FR-006** [ĐỀ-XUẤT; QA016]: Review/selective port đúng bảy file QA016, không kéo migration/backend branch; lần này chỉ review/port và chuẩn bị fixture isolation, không chạy lại campaign tải; ghi đúng environment/concurrency/duration/latency/error của evidence gốc, current load NOT VERIFIED, không SLA/cost chưa đo.
- **FR-007** [ĐỀ-XUẤT; workflow]: API/PG pass khác UI pass. QA021/022 UI phải có dữ liệu thật, screenshot/current SHA khi chạy; task đầy đủ còn NOT VERIFIED nếu expiry/UI/live-AI ngoài scope chưa kiểm được.

### Key Entities

[DỮ-KIỆN] course_enrollments(course_id,student_id), courses, users, cases.status, fixture manifest và sanitized evidence; không schema/entity nghiệp vụ mới. Fixture manifest chỉ artifact test.

## Success Criteria *(mandatory)*

- **SC-001** [ĐỀ-XUẤT]: Matrix US1 thực chạy HTTP/PG và đúng expected statuses; case policy không đổi; assertions PG H3 sửa đúng enrollment, giữ H1 direct case.
- **SC-002** [ĐỀ-XUẤT]: QA021/022 positive run + deliberate failure chứng minh exit/nonsecret evidence; cleanup chỉ exact fixture, không ảnh hưởng account/course ngoài run.
- **SC-003** [ĐỀ-XUẤT]: Manifest QA016 đủ bảy file/SHA/author/limitations, migration diff rỗng; historical results không ghi current PASS nếu chưa rerun.
- **SC-004** [ĐỀ-XUẤT]: QG1/QG2 đúng revision, QG3 khi có UI evidence, không dùng số unit/test cũ thay independent verification; không mở rộng Done.

## Clarifications

### Session 2026-11-30

- [PO-ĐÃ-XÁC-NHẬN] “Duyệt G0 RCV-01 và RCV-03”, cho scope d0ab9ff/review member QA, chuẩn bị batch outputs G1–G6 và trình G7 riêng.
- [DỮ-KIỆN] Direct link theo OPD-001 đã chốt, không hỏi lại. Invite time-expiry implementation và full live-AI load không nằm gói; historical disabled410 không chứng minh expiry theo thời gian. Không còn câu hỏi nghiệp vụ mới cho course predicate/harness; phạm vi G7 cần PO xác nhận outputs.


## Approved direct-link addition — 2026-11-30

[PO-ĐÃ-XÁC-NHẬN] PO nguyên văn: “Tôi **chọn phương án 1 — Duyệt bổ sung đúng 7 đường dẫn và regression nêu trong hồ sơ.**”. Đúng hồ sơ DIRECT-LINK-BLOCKER.md và proposedpatch đã trình; bổ sung bảy đường dẫn sau:

- `frontend/src/pages/branching/components/useStudentCase.ts`
- `frontend/src/pages/branching/BranchingCasePlayerPage.tsx`
- `frontend/src/pages/branching/BranchingReviewPage.tsx`
- `frontend/src/pages/branching/ReflectionPage.tsx`
- `frontend/src/pages/review-study/ReviewStudyPage.tsx`
- `frontend/src/pages/branching/components/useStudentCase.spec.ts`
- `frontend/package.json`

[PO-ĐÃ-XÁC-NHẬN] Extend existing `frontend/tests/e2e/branching-terminal-consistency.spec.ts` regression: unenrolled direct PUBLISHED Branching player→terminal→JourneyReview/reflection/history, ReviewStudy opening; enrolled flow and DRAFT403 retained. Course-fetch403 only becomes unavailable metadata, existing placeholder, case errors/course401/404/500/network still propagate. No API/enrollment/auth/locale/Figma/admin change. No gate waiver; RCV01G6 remains pending. Implementation remains Stage8; reviewer-owned checklist markers untouched under existing proceed approval.
