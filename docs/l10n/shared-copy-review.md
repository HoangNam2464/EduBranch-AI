# Shared Localization Copy Review [Shared Namespaces]

> **Governance Notice**:
> - **Purpose**: Central copy review registry for shared localization namespaces (base `en.json`, `states.*`, `shell.*`, and any UI string not owned by a single feature directory).
> - **Registry Schema**: Schema A (`| key | vi | en | status | approved_by | approved_on | source |`). Status values: `PROPOSED`, `APPROVED`, `CHANGES_REQUESTED`. A row with status `APPROVED` strictly requires a non-empty, non-placeholder `approved_by` and a valid calendar date `approved_on` in `YYYY-MM-DD` format (rejected otherwise with `APPROVAL_INCOMPLETE`).
> - **Array Key Notation**: For array values (e.g. i18next `returnObjects`), keys descend into arrays using numeric index segments (e.g. `g1.landing.how.steps.0`, `g1.landing.how.steps.0.title`); leaf nodes must be strings (numbers, booleans and null are flagged as errors).
> - **Status Authority**: ONLY the Product Owner (PO) sets status to `APPROVED` and fills `approved_by` and `approved_on`. Implementers and agents draft copy only (status `PROPOSED`, approval cells `—`) and MUST NEVER mark copy APPROVED.
> - **Release Scope Rule**: Every English key across all `frontend/src/locales/*.en.json` (including base `en.json`) at release time is in release scope. Any English key in a locale file without a corresponding registry entry is flagged as `UNREGISTERED` by `scripts/l10n-approval-check.mjs`. Quality Gate QG4 fails while any English key in scope is not `APPROVED`, or if no English locale files are found (`NO_EN_LOCALES`). Regression test suite: `node --test scripts/l10n-approval-check.test.mjs`.
> - **Preflight Registration Note**: Task T028 registers the shared keys (base `en.json`, `states.*`, `shell.*`, …) from the merged FE-023 source as `PROPOSED` into this registry prior to feature implementation.

---

## Shared Copy Review Table

| key | vi | en | status | approved_by | approved_on | source |
|---|---|---|:---:|:---:|:---:|---|
| `common.appName` | EduBranch AI | EduBranch AI | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `common.backHome` | Về trang chủ | Back to home | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g1.landing.hero.category` | Nền tảng Tình huống Thực nghiệm & Tư duy Bậc Đại học | Experiential Case & Critical Thinking Platform for Higher Education | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.badges.grounded` | Bám sát học liệu môn học | Grounded in your course materials | APPROVED | Nguyễn Hoàng Nam | 2026-12-11 | PO-BATCH-2026-12-11 (PR #125) |
| `g1.landing.hero.badges.pedagogical` | Cây quyết định đa nhánh thực tế | Realistic multi-branch decision trees | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.badges.approved` | Giảng viên phê duyệt toàn quyền | Lecturer holds 100% approval authority | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.diagram.decisionPoint1` | Điểm quyết định 1 | Decision point 1 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g1.landing.hero.diagram.journeyReview` | Journey Review | Journey review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g1.landing.hero.diagram.attempt2Title` | Lượt làm 2: Hướng đi mới và Kết cục | Attempt 2 · Next action & Outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g1.landing.hero.diagram.retrospective` | Rút kinh nghiệm | Retrospective | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g1.landing.hero.diagram.attempt2Text` | Tự động gửi voucher xin lỗi cho khách hàng phải chờ ➔ Giữ chân khách hàng và biến sự cố thành cơ hội củng cố sự hài lòng. | Automatically send an apology voucher to waiting customers ➔ Retain customers and turn an incident into an opportunity to build satisfaction. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g1.landing.hero.diagram.phaseProgress` | Pha {{current}} trên {{total}} | Phase {{current}} of {{total}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g1.landing.how.demo.draftGenerated` | Đã sinh bản nháp | Draft generated | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g1.landing.how.demo.done` | Đã xong | Done | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g1.landing.how.demo.publishedForClass` | Đã xuất bản cho lớp | Published for class | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g1.landing.modes.branching.diagram.init` | Khởi tạo | Initialize | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g1.landing.modes.branching.diagram.option1` | Lựa chọn 1 | Choice 1 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g1.landing.modes.branching.diagram.option2` | Lựa chọn 2 | Choice 2 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g1.landing.modes.branching.diagram.outcome` | Kết cục | Outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g1.landing.modes.review.completed` | Hoàn tất | Completed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g1.landing.modes.review.receiveFeedback` | Nhận phản hồi Giảng viên → | Receive lecturer feedback → | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g4.calendar.today` | Hôm nay | Today | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g4.dashboard.createdOn` | Tạo ngày {{date}} | Created {{date}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #134 |
| `g4.dashboard.openFeedback` | Mở danh sách bài nộp | View submissions and give feedback | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.dashboard.dueSummary` | Bài đến hạn trong tháng · {{count}} | Cases due this month matching the filters · {{count}} | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.dashboard.moreCases` | +{{count}} case khác | +{{count}} other cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g4.dashboard.access` | Truy cập | Access | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g4.dashboard.courseSectionFallback` | HỌC PHẦN | COURSE | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g4.dashboard.statusActive` | Đang giảng dạy | Active | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g4.dashboard.statusInactive` | Tạm dừng | Paused | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g4.dashboard.casesCount` | {{total}} case ({{published}} xuất bản) | {{total}} cases ({{published}} published) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g4.dashboard.materialsCount` | {{ready}}/{{total}} tài liệu | {{ready}}/{{total}} materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g4.dashboard.materialsLink` | Tài liệu → | Materials → | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g4.dashboard.enterCourse` | Vào lớp học | Enter course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g4.dashboard.quickActions.title` | Hành động nhanh | Quick Actions | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.quickActions.subtitle` | Lối tắt thao tác cho giảng viên | Shortcuts for teaching operations | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.quickActions.aiStudioBadge` | AI Studio | AI Studio | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g4.dashboard.quickActions.aiStudio.title` | Sinh Case bằng AI | AI Case Studio | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.quickActions.aiStudio.desc` | Sinh bản nháp case từ tài liệu môn học của bạn. | Generate a draft case from your course materials. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.quickActions.materials.title` | Kho tài liệu học phần | Course Materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.quickActions.materials.desc` | Tải tài liệu PDF hoặc Word lên và theo dõi khi tài liệu sẵn sàng sử dụng. | Upload PDFs or Word documents and see when they are ready to use. | APPROVED | Nguyễn Hoàng Nam | 2026-12-11 | PO-BATCH-2026-12-11 (PR #125) |
| `g4.dashboard.quickActions.cases.title` | Phê duyệt tình huống | Approve Cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.quickActions.cases.desc` | Rà soát cây quyết định, phê duyệt và xuất bản case cho lớp. | Review decision trees, approve and publish cases to your class. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.quickActions.stats.title` | Báo cáo & Thống kê | Reports & Analytics | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.quickActions.stats.desc` | Theo dõi lựa chọn rẽ nhánh và hành vi của người học. | Track branching decisions and learner behavior. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.coursesSection.title` | Khóa học phụ trách | Your courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.coursesSection.subtitle` | Tổng quan trạng thái học phần, tài liệu và tình huống | Overview of course status, materials and case scenarios | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.coursesSection.viewAll` | Xem tất cả khóa học | View all courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.coursesSection.noCoursesTitle` | Chưa có khóa học nào | No courses yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX |
| `g4.dashboard.coursesSection.noCoursesDesc` | Tạo khóa học đầu tiên để tải lên tài liệu và tạo case study. | Create your first course to upload materials and create cases. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.coursesSection.createCourse` | Tạo khóa học mới | Create new course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-54-FIX; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.selectNextNode` | Chọn tình huống tiếp theo | Choose the next situation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-009/FE-010 node editor |
| `caseReview.branching.maxOptions` | Mỗi tình huống có tối đa {{max}} phương án | A situation has at most {{max}} options | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-009/FE-010 node editor |
| `caseReview.validation.nextRequired` | Mỗi phương án của {{node}} cần chọn tình huống tiếp theo. | Each option of {{node}} needs a next situation. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-009/FE-010 node editor |
| `caseReview.branching.treeTitle` | Cây quyết định | Decision tree | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.branching.nodeCount` | {{count}} nút | {{count}} nodes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.branching.treeValid` | Hợp lệ · mọi nhánh dẫn tới kết cục | Valid · every branch reaches an outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.branching.treeInvalid` | {{count}} lỗi cấu trúc cần sửa | {{count}} structure issues to fix | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.branching.badgeStart` | Bắt đầu | Start | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.branching.badgeOutcome` | Kết cục | Outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.branching.badgePoint` | Điểm {{n}} | Point {{n}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.branching.treeHint` | Chọn một nút để sửa nội dung ở cột trái. | Select a node to edit its content in the left column. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.branching.topologyLabel` | Cấu trúc nhánh: | Topology: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.branching.topology` | {{nodes}} nút · {{situations}} tình huống · {{outcomes}} kết cục | {{nodes}} nodes · {{situations}} situations · {{outcomes}} outcomes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop); re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.checkLabel` | Kiểm tra cây: | Tree check: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.branching.issueCount` | {{count}} lỗi cấu trúc | {{count}} structure issues | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.branching.optionSummary` | Phương án {{n}} · {{text}} → {{target}} | Option {{n}} · {{text}} → {{target}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.branching.expandOption` | Mở phương án {{n}} | Open option {{n}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.review.answersHint` | Mỗi sinh viên nộp một lần. Bạn phản hồi bằng nhận xét, không chấm điểm. | Each student submits once. You respond with comments, not grades. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.errors.detail` | Chi tiết: {{detail}} | Details: {{detail}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.sources.title` | Đoạn nguồn được trích | Cited source passages | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.sources.unavailable` | Tình huống này được biên soạn thủ công hoặc chưa ghi nhận đoạn nội dung nguồn cụ thể. Bạn có thể mở tài liệu học phần để đối chiếu. | The system does not return cited source passages for this case yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.bar.label` | Thanh duyệt case | Case review bar | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.bar.stepper` | Tiến độ duyệt case | Case review progress | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.bar.locked.DRAFT` | Phê duyệt và Xuất bản bị khóa cho đến khi case được đánh dấu đã rà soát. | Approve and Publish stay locked until the case is marked as reviewed. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.bar.locked.REVIEWED` | Có thể phê duyệt; Xuất bản vẫn khóa. | You can approve now; Publish stays locked. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.bar.locked.APPROVED` | Nội dung đã chốt. Có thể xuất bản cho sinh viên hoặc trả về bản nháp để sửa tiếp. | The content is final. Publish it for students or return it to draft to keep editing. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.bar.locked.PUBLISHED` | Sinh viên trong khóa đã thấy case. Chỉ còn sao chép đường dẫn gửi lớp. | Students in the course can see the case. Only copying the class link remains. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.publishModal.description` | Sau khi xuất bản, sinh viên trong khóa {{course}} có thể mở và làm case này. | Once published, students in {{course}} can open and work on this case. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.publishModal.descriptionNoCourse` | Sau khi xuất bản, sinh viên trong khóa có thể mở và làm case này. | Once published, students in the course can open and work on this case. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.publishModal.points` | {{count}} điểm quyết định | {{count}} decision points | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.publishModal.outcomes` | {{count}} kết cục | {{count}} outcomes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.publishModal.checkTree` | Cây quyết định hợp lệ, mọi nhánh đều dẫn tới kết cục | The decision tree is valid and every branch reaches an outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.publishModal.checkConsequences` | Mọi phương án đều có hệ quả | Every option has a consequence | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop); re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `caseReview.publishModal.checkApproved` | Đã rà soát và phê duyệt | Reviewed and approved | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.publishModal.checkContext` | Đã có bối cảnh & số liệu | Context and data are filled in | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.publishModal.checkProblem` | Đã có vấn đề cần phân tích | The problem to analyse is filled in | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.publishModal.checkOk` | Đạt | Passed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.publishModal.checkFailed` | Chưa đạt | Not passed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.publishModal.warning` | Lưu ý quan trọng: Sau khi xuất bản, sinh viên có thể truy cập Case Study ngay và nội dung sẽ được khóa cố định khi bắt đầu có lượt làm bài. | After publishing, the case content can no longer be edited. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | Figma 03.4–03.7 (missing keys on develop) |
| `caseReview.errors.invalid` | Dữ liệu chưa hợp lệ. Hãy kiểm tra lại các trường đã sửa. | Some data is not valid. Check the fields you changed. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-009/FE-010 node editor (missing keys on develop) |
| `caseReview.errors.forbidden` | Bạn không có quyền thực hiện thao tác này. | You do not have permission for this action. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-009/FE-010 node editor (missing keys on develop) |
| `caseReview.errors.notFound` | Không tìm thấy case hoặc nội dung cần lưu. | The case or the content to save was not found. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-009/FE-010 node editor (missing keys on develop) |
| `caseReview.errors.conflict` | Thao tác xung đột với dữ liệu hiện tại. | This action conflicts with the current data. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-009/FE-010 node editor (missing keys on develop) |
| `caseReview.errors.network` | Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại. | Cannot reach the server. Check your connection and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-009/FE-010 node editor (missing keys on develop) |
| `caseReview.errors.generic` | Đã có lỗi xảy ra. Vui lòng thử lại. | Something went wrong. Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-009/FE-010 node editor (missing keys on develop) |
| `g2.courses.details.inviteCode` | Mã mời sinh viên | Student invite code | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g2.courses.details.inviteCodeHelp` | Sinh viên dùng mã này để tham gia lớp học trên Bàn học của mình. | Students use this code to join the class on their Student Desk. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g2.courses.details.copyCode` | Sao chép mã | Copy code | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g2.courses.details.codeCopied` | Đã sao chép mã mời vào bộ nhớ tạm | Invite code copied to clipboard | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g2.courses.details.rotateCode` | Đổi mã mới | Rotate code | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g2.courses.details.createCode` | Tạo mã mời | Create invite code | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g2.courses.details.noCodeYet` | Chưa tạo mã mời | No invite code yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g2.courses.details.disableCode` | Vô hiệu hóa | Disable code | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g2.courses.details.enableCode` | Cấp lại mã | Re-enable code | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g2.courses.details.codeDisabled` | Mã mời đã bị vô hiệu hóa | Invite code is disabled | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g2.courses.details.copyError` | Không thể sao chép mã mời vào bộ nhớ tạm | Unable to copy invite code to clipboard | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g2.courses.details.createError` | Không thể tạo mã mời sinh viên | Unable to create student invite code | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g2.courses.details.rotateError` | Không thể đổi mã mời mới | Unable to rotate invite code | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g2.courses.details.disableError` | Không thể vô hiệu hóa mã mời | Unable to disable invite code | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g2.courses.details.loadError` | Không thể tải thông tin mã mời | Unable to load invite code information | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.desk.title` | Bàn học | Student Desk | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.desk.stats.enrolledCourses` | Lớp học đã tham gia | Enrolled classes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.desk.stats.activeCases` | Bài làm đang dở | In-progress attempts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.desk.stats.publishedCases` | Case study khả dụng | Available cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.desk.activeCasesTitle` | Tiếp tục bài làm dở | Continue in-progress cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.desk.continueCase` | Làm tiếp | Resume | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.desk.myCoursesTitle` | Học phần của tôi | My Courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.desk.noActiveCases` | Không có case nào đang làm dở. | No cases in progress. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.desk.noEnrolledCourses` | Chưa tham gia khóa học nào. | You have not enrolled in any course yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.courses.joinSuccess` | Tham gia lớp học thành công! | Successfully joined class! | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.courses.enrolledAt` | Đã tham gia: {{date}} | Enrolled on: {{date}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.courses.viewCases` | Vào học | View cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.courses.error.invalidCode` | Mã lớp không hợp lệ hoặc để trống. | Invalid or empty class code. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.courses.error.notFound` | Mã lớp không tồn tại. Vui lòng kiểm tra lại. | Class code does not exist. Please check again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.courses.error.archived` | Khóa học này đã được lưu trữ, không thể tham gia. | This course has been archived and cannot be joined. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.courses.error.alreadyEnrolled` | Bạn đã tham gia lớp học phần này rồi. | You have already joined this class. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.courses.error.disabled` | Mã lớp này đã hết hạn hoặc bị giảng viên vô hiệu hóa. | This class code has expired or was disabled by the lecturer. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.courses.error.generic` | Không thể tham gia lớp học. Vui lòng thử lại sau. | Could not join class. Please try again later. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-028/BE-029 |
| `g5.challenge.counterQuestionLabel` | Câu hỏi phản biện từ AI | AI counter-question | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.completedSubtitle` | Vòng 2/2 đã hoàn tất. Phiên Socratic Challenge kết thúc sau 2 vòng, câu trả lời được lưu cùng lập luận ở bước {{n}} và không chấm điểm. | Round 2/2 · Completed. The challenge session concluded after 2 rounds. Your answer is saved alongside your reasoning at step {{n}}. No score is assigned. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.r1Question` | Vòng 1: Câu hỏi gợi mở từ AI | Round 1 · AI counter-question | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.r1Answer` | Vòng 1: Câu trả lời của bạn | Round 1 · Your response | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.r2Question` | Vòng 2: Câu hỏi gợi mở từ AI | Round 2 · AI counter-question | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.completedFooter` | Đã hoàn tất 2/2 vòng, không chấm điểm | Round 2 / 2 · Completed · Not graded | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.backToReview` | Quay lại Journey Review | Back to Journey Review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.loading` | Đang tải phiên Socratic Challenge | Loading AI challenge session... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.generating` | AI đang chuẩn bị câu hỏi gợi mở | AI is generating counter-question... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.sending` | Đang gửi phản hồi | Sending response... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.errorTitle` | Không thể tải Socratic Challenge | Unable to load AI challenge | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.retry` | Thử lại | Retry | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.roundLabel` | Vòng {{round}} | Round {{round}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.unavailableBody` | Lưu lập luận trước khi mở Socratic Challenge. Bạn vẫn có thể tiếp tục Journey Review. | Save your reasoning before opening the AI challenge. You can still continue Journey Review. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.errors.maxRoundsReached` | Phiên Socratic Challenge đã hoàn tất 2 vòng tối đa nên không thể gửi thêm câu trả lời. | Challenge support session has reached the maximum of 2 rounds. No further replies can be submitted. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.errors.aiUnavailable` | Socratic Challenge tạm thời không khả dụng. Bạn có thể tiếp tục học và thử lại sau. | Socratic Challenge is temporarily unavailable. You can continue studying and try again later. | APPROVED | PO | 2026-12-13 | FE-021/BE-027 · RW-QA-007 |
| `g5.challenge.errors.forbidden` | Bạn không có quyền truy cập phiên Socratic Challenge này. | You do not have permission to access this challenge session. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.errors.notFound` | Không tìm thấy dữ liệu phiên Socratic Challenge. | Challenge support session not found. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.challenge.errors.generic` | Đã xảy ra lỗi trong phiên Socratic Challenge. Vui lòng thử lại. | An error occurred during challenge support. Please retry. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-021/BE-027 |
| `g5.feedback.errors.validation` | Nội dung phản tư không hợp lệ (tối thiểu 10 ký tự, tối đa 3000 ký tự). | Invalid reflection content (must be between 10 and 3000 characters). | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.errors.forbidden` | Bạn không có quyền thực hiện thao tác này. | You do not have permission to perform this action. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.errors.notFound` | Không tìm thấy bài nộp hoặc tình huống học tập. | The submission or learning case could not be found. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.errors.conflict` | Bài nộp chưa có nhận xét của giảng viên hoặc đã được phản tư trước đó. | The submission is either not yet reviewed or reflection has already been submitted. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.errors.network` | Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng và thử lại. | Unable to connect to the server. Please check your connection and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.errors.generic` | Đã xảy ra lỗi không xác định. Vui lòng thử lại sau. | An unexpected error occurred. Please try again later. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.errors.loadFeedback` | Không thể tải nhận xét của giảng viên. | Unable to load lecturer feedback. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.analysisTitle` | 1. Phân tích tình huống | 1. Situation Analysis | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g5.feedback.backToCase` | Quay lại tình huống | Back to Case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.backToDesk` | Về Bàn học | Back to Desk | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.caseAndCourse` | Tình huống: {{case}} · Học phần: {{course}} | Case: {{case}} · Course: {{course}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.emptyAnalysis` | Bạn không điền phần phân tích tình huống | You did not provide a situation analysis | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g5.feedback.feedbackSentAt` | Gửi ngày {{time}} | Sent on {{time}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.lecturerFeedbackNotice` | Nhận xét 100% mang tính định tính sư phạm từ giảng viên. Tuyệt đối không có điểm số hay AI chấm điểm. | 100% human qualitative academic feedback. Strictly no grading, points, or AI scoring. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.lecturerFeedbackTitle` | Nhận xét định tính của giảng viên | Lecturer Qualitative Feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.noFeedbackYet` | Chưa có nhận xét nào từ giảng viên | No feedback provided yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.notFoundBody` | Bài nộp không tồn tại hoặc đã bị xóa. | The submission does not exist or has been removed. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.notFoundTitle` | Không tìm thấy bài làm | Submission Not Found | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.pendingBody` | Giảng viên của bạn chưa gửi nhận xét định tính cho bài làm này. Ô phản tư sẽ được mở sau khi có nhận xét từ giảng viên. | Your lecturer has not provided qualitative feedback for this submission yet. The reflection composer will unlock once feedback is available. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.pendingTitle` | Bài làm đang chờ Giảng viên nhận xét | Awaiting Lecturer Feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.reasoningTitle` | 3. Lập luận căn cứ & đánh đổi | 3. Supporting Reasoning & Trade-offs | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g5.feedback.reflectedBadge` | Đã phản tư | Reflected | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g5.feedback.reflectionDescription` | Sau khi đọc nhận xét định tính của giảng viên, hãy viết bài phản tư so sánh, đánh giá lại lập luận hoặc giải pháp ban đầu của bạn. | After reading the lecturer's qualitative feedback, write a reflective commentary comparing your initial reasoning and proposed solution. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.reflectionFailed` | Không thể nộp bài phản tư: {{error}} | Failed to submit reflection: {{error}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.reflectionHelper` | {{current}} / {{max}} ký tự | {{current}} / {{max}} characters | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.reflectionLockedNotice` | Bài phản tư chỉ mở sau khi giảng viên đã gửi nhận xét. | Your reflection unlocks once the lecturer has sent feedback. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g5.feedback.reflectionLockedTitle` | Ô nhập bài phản tư đang bị khóa | Reflection Composer is Locked | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.reflectionMin` | Bài phản tư phải có ít nhất 10 ký tự. | Reflection commentary must contain at least 10 characters. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.reflectionPlaceholder` | Viết bài phản tư của bạn tại đây (tối thiểu 10 ký tự) | Write your post-feedback reflection here (minimum 10 characters)... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.reflectionSubmittedAt` | Đã nộp phản tư lúc {{time}} | Reflection submitted at {{time}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.reflectionSubmittedNotice` | Bạn đã hoàn tất nộp bài phản tư cho tình huống này. Bài làm đã hoàn tất chu trình học tập. | You have completed your post-feedback reflection. Your learning cycle for this case is complete. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.reflectionSuccess` | Đã nộp bài phản tư. Bài làm chuyển sang trạng thái Đã phản tư. | Reflection submitted. Your submission is now Reflected. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g5.feedback.reflectionTitle` | Bài phản tư tổng kết của bạn | Your summary reflection | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g5.feedback.reviewedBadge` | Đã nhận xét | Reviewed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g5.feedback.solutionTitle` | 2. Phương án giải pháp | 2. Proposed Solution | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g5.feedback.submissionDetailsTitle` | Nội dung bài làm của bạn | Your Submitted Work | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.submitReflection` | Nộp bài phản tư | Submit Reflection | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.submittedAt` | Nộp lúc {{time}} | Submitted at {{time}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.submittedBadge` | Đã nộp bài | Submitted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g5.feedback.submittingReflection` | Đang nộp bài phản tư | Submitting reflection... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.title` | Nhận xét của Giảng viên & Bài phản tư | Lecturer Feedback & Student Reflection | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.unauthorizedBody` | Bạn không có quyền xem bài làm hoặc nhận xét này. Chỉ sinh viên sở hữu bài nộp mới có thể truy cập. | You do not have permission to view this submission or its feedback. Only the author student can access this view. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g5.feedback.unauthorizedTitle` | Không có quyền truy cập | Access Denied | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-020 PR #69 |
| `g1.select.placeholder` | Chọn một mục | -- Select an item -- | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-71-FIX |
| `g1.select.searchPlaceholder` | Tìm nhanh khoa hoặc đơn vị | Search faculty or department... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-71-FIX |
| `g1.select.noResults` | Không tìm thấy khoa phù hợp. Bạn có thể chọn mục "Đơn vị hoặc Khoa khác" ở dưới cùng. | No matching faculty found. You can select "Other Faculty / Department..." at the bottom. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-71-FIX |
| `g1.select.otherCategory` | Khác | Other | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-71-FIX |
| `g1.register.departmentSelectPlaceholder` | Chọn Khoa hoặc Đơn vị công tác | -- Select Faculty / Department -- | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-71-FIX |
| `g1.register.customDepartmentLabel` | Tên Khoa / Đơn vị công tác cụ thể | Specific Faculty / Department name | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-71-FIX |
| `g1.register.customDepartmentPlaceholder` | Ví dụ: Viện Nghiên cứu & Phát triển Công nghệ cao | e.g. Institute of Advanced Technology Research | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-71-FIX |
| `g1.register.departmentOther` | Đơn vị hoặc Khoa khác | Other Faculty / Department... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | PR-71-FIX |
| `g5.reviewStudy.oneSubmissionNote` | Lưu ý quan trọng: Chế độ Review Study chỉ cho phép nộp bài một lần duy nhất và không thể chỉnh sửa sau khi gửi. | Review Study permits exactly one submission per case. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-025 spec 006 |
| `g2.academicYear` | Năm học | Academic year | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #135 |
| `g2.noYear` | Chưa chọn năm học | No academic year selected | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #135 |
| `g3.retention.empty` | Chưa có Case Study nào được lưu trữ | No archived case studies | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #135 |
| `g3.retention.active` | Case đang dùng | Active cases | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #135 |
| `g3.retention.archived` | Case đã lưu trữ | Archived cases | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #135 |
| `g3.retention.archive` | Lưu trữ Case Study | Archive case study | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #135 |
| `g3.retention.restore` | Khôi phục Case Study | Restore case study | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #135 |
| `g3.retention.delete` | Xóa Case Study | Delete case study | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #135 |
| `g3.retention.deleteHint` | Bạn sẽ xóa vĩnh viễn toàn bộ phiên bản ({{count}}) và nội dung liên quan. Thao tác này không thể hoàn tác. | This permanently deletes all versions ({{count}}) and related content. You cannot undo this action. | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #135 |
| `g3.retention.archiveHint` | Tất cả phiên bản ({{count}}) sẽ ngừng nhận lượt làm mới. Sinh viên vẫn có thể hoàn thành bài đang làm và xem lại bài cũ. | All versions ({{count}}) will stop accepting new attempts. Students can finish work in progress and revisit earlier submissions. | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #135 |
| `g3.retention.restoreHint` | Khôi phục tất cả phiên bản ({{count}}) về trạng thái trước khi lưu trữ. Sinh viên sẽ thấy lại bản đã xuất bản. | Restore all versions ({{count}}) to their previous state. Published content will be visible to students again. | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #135 |
| `g3.retention.failed` | Không thể thực hiện thao tác. Danh sách đã được tải lại. Case có lượt làm chỉ có thể lưu trữ. | Action failed. The list has been refreshed. Cases with student activity can only be archived. | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #135 |
| `g2.common.error` | Lỗi | Error | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-026 PR #72 |
| `g2.courses.details.retry` | Thử lại | Retry | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-026 PR #72 |
| `g2.courses.details.statAttempts` | Lượt làm bài | Attempts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-026 PR #72 |
| `g2.materials.retry` | Tải lại | Re-upload | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.statusFailedReason` | Không đọc được nội dung tệp | Could not read file content | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-026 PR #72 |
| `g4.stats.noData` | Chưa có dữ liệu thống kê | No statistics yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.kpi.completion` | Tỷ lệ hoàn thành | Completion rate | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.kpi.avgAttempts` | Số lần làm trung bình | Average attempts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.kpi.inProgress` | Đang trong hành trình | Currently in a journey | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.kpi.totalAttempts` | Tổng lượt làm | Total attempts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.kpi.singleVsRetry` | Sinh viên làm 1 lần / làm lại | Students: once / retried | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.stats.kpi.reflectionsSubmitted` | Bài phản tư đã nộp | Reflections submitted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.filters.course` | Lọc theo khóa học | Filter by course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.filters.allCourses` | Mọi khóa học | All courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.filters.case` | Lọc theo tình huống | Filter by case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.filters.allCases` | Tất cả tình huống | All cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.filters.selectCase` | Chọn Case Study | — Select a case study — | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.filters.branchingOnly` | Branching Study | Branching Study Cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.panels.choices` | Phân bổ nhánh quyết định sinh viên lựa chọn | Branch selection distribution | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.panels.attempts` | Sinh viên theo số lượt làm | Students with one or multiple attempts | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g4.stats.panels.outcomes` | Kết cục cuối cùng của hành trình | Terminal outcomes distribution | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.panels.timing` | Thời điểm làm bài | When students work | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.panels.progress` | Tiến độ của sinh viên đã mở case | Progress of students who opened a case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.panels.popular` | Lựa chọn phổ biến theo điểm quyết định | Popular choices per decision point | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.stats.branchChart.title` | Biểu đồ phân bổ nhánh quyết định sinh viên lựa chọn | Branch selection distribution chart | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.branchChart.subtitle` | Tần suất và tỷ lệ sinh viên lựa chọn từng phương án rẽ nhánh tại các điểm quyết định | Frequency and percentage of students choosing options at each decision point | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.branchChart.nodeTitle` | Điểm quyết định: {{title}} | Decision Point: {{title}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.branchChart.selections` | {{count}} lượt chọn | {{count}} selections | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.branchChart.percent` | {{percent}}% | {{percent}}% | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.branchChart.noBranches` | Tình huống này chưa có dữ liệu rẽ nhánh hoặc thuộc chế độ Review Study. | This case has no branch data or is in Review Study mode. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.branchChart.emptyCase` | Chưa có sinh viên nào tham gia rẽ nhánh cho tình huống này. | No students have traversed branches in this case yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.outcomes.title` | Kết cục cuối cùng của hành trình | Terminal outcomes distribution | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.outcomes.subtitle` | Tỷ lệ lượt đã hoàn thành dừng ở từng kết cục | Share of completed attempts ending at each outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.stats.outcomes.terminalNode` | Kết cục: {{title}} | Outcome: {{title}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.outcomes.reachCount` | {{count}} lượt kết thúc ({{percent}}%) | {{count}} completions ({{percent}}%) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.outcomes.emptyOutcomes` | Chưa có sinh viên nào đi đến kết cục cuối cùng. | No students have reached a terminal outcome yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.attempts.title` | Thống kê lượt làm | Attempt statistics | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.stats.attempts.subtitle` | Tỷ lệ sinh viên chỉ làm một lần so với sinh viên làm lại để khám phá nhánh khác | Share of students who made one attempt versus students who retried to explore other branches | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.stats.attempts.singleLabel` | Làm một lượt | Attempted once | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g4.stats.attempts.retryLabel` | Đã làm lại | Retried | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g4.stats.attempts.singleVsRetry` | Sinh viên làm 1 lần / làm lại: {{single}} / {{retry}} | Students once / retried: {{single}} / {{retry}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.stats.attempts.totalLabel` | Tổng {{total}} lượt làm của {{participants}} sinh viên | {{total}} attempts by {{participants}} students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.stats.attempts.emptyAttempts` | Chưa có dữ liệu lượt làm. | No attempts data available yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.openCases` | Case đang mở | Open cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.openCasesEmpty` | Chưa có case nào được xuất bản. | No case has been published yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.openCasesError` | Không tải được danh sách case | Could not load cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.published` | Xuất bản | Published | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.updatedOn` | Cập nhật ngày {{date}} | Updated on {{date}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.recent` | Bài nộp gần đây | Recent submissions | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.prompt.title` | Chọn tình huống để xem thống kê luồng học tập | Select a case study to view learning analytics | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.prompt.description` | Chọn một khóa học và tình huống từ thanh bộ lọc phía trên để theo dõi dữ liệu rẽ nhánh và hành vi của người học. | Select a course and a case study from the filters above to track branching data and student cohort behavior. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.emptyCase.title` | Chưa có lượt làm nào | No attempts yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.emptyCase.description` | Tình huống này chưa có sinh viên nào tham gia làm bài hoặc gửi kết quả. | No students have participated in or submitted work for this case yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.reviewStudy.title` | Tiến độ bài nộp Review Study | Review Study analytical progress | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.reviewStudy.subtitle` | Thống kê bài nộp theo các giai đoạn: Đã nộp bài, Giảng viên đã nhận xét và Sinh viên đã hoàn tất phản tư | Submission statistics across stages: Submitted, Lecturer reviewed, and Student reflected | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.reviewStudy.submitted` | Đã nộp bài (chờ nhận xét) | Submitted (awaiting review) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.reviewStudy.reviewed` | Giảng viên đã nhận xét | Lecturer reviewed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.reviewStudy.reflected` | Sinh viên đã phản tư | Student reflected | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.reviewStudy.totalSubmissions` | Tổng số bài nộp | Total submissions | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.flow.title` | Trạng thái luồng học tập | Learning flow status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.flow.subtitle` | Phân bổ sinh viên qua các giai đoạn của hành trình học tập | Student distribution across learning journey stages | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.flow.inProgress` | Đang trong hành trình | In progress | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.flow.completed` | Đã hoàn thành hành trình | Journey completed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.flow.reflected` | Đã hoàn tất phản tư | Reflection completed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.flow.participants` | Sinh viên tham gia | Participating students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.errors.notFound` | Không tìm thấy dữ liệu thống kê cho tình huống này. | Statistics data for this case was not found. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.errors.forbidden` | Bạn không có quyền xem thống kê của tình huống này. | You do not have permission to view statistics for this case. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.errors.serverError` | Lỗi máy chủ khi tải thống kê. Vui lòng thử lại sau. | Server error loading statistics. Please try again later. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g4.stats.errors.network` | Không thể kết nối đến máy chủ. Kiểm tra mạng rồi thử lại. | Cannot connect to server. Check your connection and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-022 PR #70 |
| `g6.noData.apiUnavailable` | Dịch vụ quản trị chưa sẵn sàng trên máy chủ. | The administration service is not available on the server yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.noData.forbidden` | Bạn không có quyền quản trị để thực hiện thao tác này. | You do not have administrator permissions for this action. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.noData.serverError` | Máy chủ gặp sự cố khi xử lý dữ liệu quản trị. Vui lòng thử lại sau. | The server encountered an error processing admin data. Please try again later. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.noData.networkError` | Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại. | Cannot connect to server. Please check your network and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.loadErrorTitle` | Lỗi tải dữ liệu người dùng | Failed to load user data | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.emptyFilteredTitle` | Không tìm thấy người dùng | No users found | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.emptyFilteredDescription` | Không có tài khoản người dùng nào khớp với bộ lọc hiện tại. | No user accounts match the current filters. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.loading` | Đang tải danh sách người dùng | Loading users... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.kpi.totalUsers` | Tổng người dùng | Total users | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.kpi.lecturers` | Giảng viên | Lecturers | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.kpi.students` | Sinh viên | Students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.kpi.lockedUsers` | Tài khoản bị khóa | Locked accounts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.searchPlaceholder` | Tìm theo tên hoặc email | Search by name or email... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.users.filterRoleAria` | Lọc theo vai trò | Filter by role | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.filterRole.all` | Mọi vai trò | All roles | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.filterRole.lecturer` | Giảng viên | Lecturers | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.filterRole.student` | Sinh viên | Students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.filterRole.admin` | Quản trị viên | Administrators | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.filterStatusAria` | Lọc theo trạng thái | Filter by status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.filterStatus.all` | Tất cả trạng thái | All statuses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.filterStatus.active` | Hoạt động | Active | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.filterStatus.locked` | Đã khóa | Locked | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.sortAria` | Sắp xếp | Sort | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.sort.newest` | Sắp xếp: Mới tạo | Sort: Newest | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.sort.name` | Sắp xếp: Tên A-Z | Sort: Name A-Z | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.columns.user` | Người dùng | User | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.columns.createdAt` | Ngày tạo | Created date | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.columns.role` | Vai trò & Khóa học | Role & Courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.columns.attempts` | Lượt làm | Attempts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.columns.action` | Hành động | Action | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.columns.status` | Trạng thái | Status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.role.lecturer` | Giảng viên | Lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.role.student` | Sinh viên | Student | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.role.admin` | Quản trị viên | Administrator | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.action.lock` | Khóa tài khoản | Lock account | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.action.unlock` | Mở khóa | Unlock account | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.status.active` | Hoạt động | Active | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.status.locked` | Đã khóa | Locked | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.pagination.showing` | Hiển thị {{shown}} trên {{total}} người dùng | Showing {{shown}} of {{total}} users | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.pagination.prev` | Trang trước | Previous page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.pagination.next` | Trang sau | Next page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.dialog.lockTitle` | Khóa tài khoản {{name}}? | Lock account {{name}}? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.dialog.unlockTitle` | Mở khóa tài khoản {{name}}? | Unlock account {{name}}? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.dialog.lockDescription` | Người dùng sẽ không đăng nhập được cho tới khi được mở khóa. Lượt làm, bài nộp và bài phản tư vẫn được giữ nguyên. | The user will not be able to sign in until unlocked. Attempts, submissions, and reflections are preserved. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g6.users.dialog.unlockDescription` | Người dùng sẽ có thể đăng nhập lại và tiếp tục truy cập các học phần bình thường. | The user will be able to sign in again and access courses normally. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.dialog.lockConfirm` | Khóa tài khoản | Lock account | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.dialog.unlockConfirm` | Mở khóa | Unlock | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.dialog.cancel` | Hủy bỏ | Cancel | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.toast.lockSuccess` | Đã khóa tài khoản {{name}} | Locked account {{name}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.toast.unlockSuccess` | Đã mở khóa tài khoản {{name}} | Unlocked account {{name}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.users.toast.actionError` | Có lỗi xảy ra khi thay đổi trạng thái tài khoản. | An error occurred while changing user account status. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.header` | Khóa học toàn hệ thống | System-wide courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.loadErrorTitle` | Lỗi tải danh sách khóa học | Failed to load courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.emptyFilteredTitle` | Không có khóa học nào | No courses found | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.emptyFilteredDescription` | Không tìm thấy khóa học nào phù hợp với điều kiện tìm kiếm. | No courses matched the search criteria. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.loading` | Đang tải danh sách khóa học | Loading courses... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.searchPlaceholder` | Tìm khóa học | Search courses... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.filterStatusAria` | Lọc theo trạng thái | Filter by status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.filterStatus.all` | Tất cả trạng thái | All statuses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.filterStatus.active` | Đang mở | Open | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.filterStatus.archived` | Đã lưu trữ | Archived | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.status.teaching` | Đang dạy | Active | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.status.archived` | Đã lưu trữ | Archived | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.stats.materials` | {{ready}}/{{total}} tài liệu sẵn sàng | {{ready}}/{{total}} materials ready | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.stats.cases` | {{count}} case | {{count}} cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.stats.indexingError` | {{count}} tệp lỗi xử lý | {{count}} indexing errors | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.pagination.showing` | Hiển thị {{shown}} trên {{total}} khóa học | Showing {{shown}} of {{total}} courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.pagination.prev` | Trang trước | Previous page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.pagination.next` | Trang sau | Next page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.title` | Chi tiết khóa học | Course details | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.viewDetail` | Xem chi tiết | View details | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.close` | Đóng chi tiết | Close details | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.attempts` | Lượt làm bài | Study attempts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.materials` | Tài liệu | Materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.cases` | Case Study | Case Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.about` | Về khóa học | About this course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.infoTitle` | Thông tin khóa học | Course information | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.courseCode` | Mã học phần: | Course code: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.statusLabel` | Trạng thái: | Status: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.statusOpen` | Đang mở cho sinh viên | Open for students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.statusArchived` | Đã lưu trữ | Archived | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.lecturerLabel` | Giảng viên phụ trách: | Lead lecturer: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.navTitle` | Đi tới | Go to | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.navMaterials` | Tài liệu môn học | Course materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.navMaterialsSub` | {{count}} tệp ({{ready}} sẵn sàng{{errorPart}}) | {{count}} files - {{ready}} ready{{errorPart}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.navMaterialsError` | , {{count}} lỗi | , {{count}} errors | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.navCases` | Case Study | Case Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.courses.detail.navCasesSub` | {{count}} case | {{count}} cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.header` | Case Study toàn hệ thống | System-wide Case Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.loadErrorTitle` | Lỗi tải Case Study | Failed to load Case Study list | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.emptyFilteredTitle` | Không tìm thấy Case Study | No Case Study found | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.emptyFilteredDescription` | Không có tình huống nào khớp với bộ lọc hiện tại. | No cases matched the current filters. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.loading` | Đang tải danh sách Case Study | Loading Case Study list... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.totalSuffix` | Case Study | cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.status.draft` | Bản nháp | Draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.status.reviewed` | Đã rà soát | Reviewed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.status.approved` | Đã phê duyệt | Approved | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.status.published` | Đã xuất bản | Published | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.analytics.modeBranching` | Branching | Branching | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.analytics.modeReview` | Review | Review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.analytics.recentTitle` | Case cập nhật gần đây | Recently updated cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.searchPlaceholder` | Tìm Case Study | Search cases... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.tabs.all` | Tất cả {{total}} | All {{total}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.tabs.draft` | Bản nháp {{count}} | Draft {{count}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.tabs.reviewed` | Đã rà soát {{count}} | Reviewed {{count}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.tabs.published` | Đã xuất bản {{count}} | Published {{count}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.card.aiDraft` | AI Draft | AI Draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.card.branchingMode` | Branching Study | Branching Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.card.reviewMode` | Review Study | Review Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.card.nodesCount` | {{count}} nút | {{count}} nodes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.card.noTree` | Không dùng cây | No decision tree | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.card.updatedAt` | Cập nhật {{date}} | Updated {{date}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.card.viewAction` | Xem | View | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.pagination.showing` | Hiển thị {{shown}} trên {{total}} Case Study | Showing {{shown}} of {{total}} cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.cases.pagination.prev` | Trang trước | Previous page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g6.cases.pagination.next` | Trang sau | Next page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g6.aiService.config.lastUpdatedLabel` | Cập nhật lần cuối | Last updated | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.loadErrorTitle` | Lỗi dịch vụ AI | AI service error | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.loading` | Đang tải thông tin dịch vụ AI | Loading AI service information... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.kpi.totalGenerated` | Lượt sinh case | Case generations | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.kpi.totalGeneratedDesc` | Tổng số bản nháp AI đã sinh | Total AI drafts generated | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.kpi.avgDuration` | Thời gian sinh TB | Avg duration | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.kpi.avgDurationValue` | {{seconds}} giây | {{seconds}} seconds | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.kpi.avgDurationDesc` | Từ lúc gửi yêu cầu đến khi có bản nháp | From request to draft generation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.kpi.readyMaterials` | Tài liệu sẵn sàng | Ready materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.kpi.readyMaterialsDesc` | Tài liệu sẵn sàng làm nguồn trích dẫn | Indexed and ready for AI citations | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.gen.duration` | Hoàn tất sau {{seconds}} giây | Completed in {{seconds}} seconds | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.gen.decisions` |  · {{count}} điểm quyết định |  · {{count}} decision points | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.gen.materialsCited` |  · trích từ {{count}} tài liệu |  · cited from {{count}} materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.status.completed` | Hoàn tất | Completed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.status.pending` | Đang chờ | Pending | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.status.processing` | Đang xử lý | Processing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.status.failed` | Thất bại | Failed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.status.timeout` | Hết thời gian chờ | Timed out | APPROVED | Nguyễn Hoàng Nam | 2026-12-11 | PO-BATCH-2026-12-11 (PR #125; Admin error category label only) |
| `g6.aiService.status.active` | Hoạt động | Active | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.idx.completed` | {{count}} đoạn nội dung nguồn, sẵn sàng trích dẫn | {{count}} excerpts, ready for AI citations | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.idx.pending` | Đang chờ trong hàng đợi xử lý | Queued for processing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.idx.processing` | Đang đọc và tách đoạn nội dung ({{percent}}%) | Chunking and embedding ({{percent}}%) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.aiService.idx.failedFallback` | Không đọc được nội dung tệp | Unable to read file content | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.loadErrorTitle` | Lỗi tải nhật ký hệ thống | Failed to load system logs | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.emptyFilteredTitle` | Không tìm thấy sự kiện nhật ký | No log events found | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.emptyFilteredDescription` | Không có bản ghi nhật ký nào khớp với điều kiện lọc. | No log records match the filter criteria. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.loading` | Đang tải nhật ký | Loading logs... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.kpi.eventsToday` | Sự kiện hôm nay | Events today | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.kpi.loginCount` | Lượt đăng nhập | Sign-ins | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.kpi.aiGenerationsCount` | Lượt sinh case AI | AI case generations | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.kpi.errorsCount` | Lỗi cần xem | Errors to review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.searchPlaceholder` | Tìm trong nhật ký | Search logs... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.filterEventAria` | Lọc theo loại sự kiện | Filter by event type | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.filterEvent.all` | Mọi loại sự kiện | All event types | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.filterEvent.login` | Đăng nhập | Sign-in | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.filterEvent.aiGen` | Sinh case | AI case generation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.filterEvent.material` | Tài liệu | Materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.filterTimeAria` | Lọc theo thời gian | Filter by time | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.filterTime.today` | Hôm nay | Today | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.filterTime.sevenDays` | 7 ngày qua | Past 7 days | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.filterTime.thirtyDays` | 30 ngày qua | Past 30 days | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.filterTime.all` | Tất cả thời gian | All time | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.sortAria` | Sắp xếp | Sort | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.sort.newest` | Sắp xếp: Mới nhất | Sort: Newest | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.sort.oldest` | Sắp xếp: Cũ nhất | Sort: Oldest | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.columns.actor` | Người thực hiện | Actor | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.columns.time` | Thời gian | Time | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.columns.event` | Sự kiện | Event | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.columns.code` | Mã | Code | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.columns.detail` | Chi tiết | Details | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.columns.result` | Kết quả | Result | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.action.viewDetail` | Xem chi tiết | View details | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.status.success` | Thành công | Success | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.status.warning` | Cảnh báo | Warning | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.status.error` | Lỗi | Error | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.pagination.showing` | Hiển thị {{shown}} trên {{total}} sự kiện | Showing {{shown}} of {{total}} events | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.pagination.prev` | Trang trước | Previous page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.pagination.next` | Trang sau | Next page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.dialog.title` | Chi tiết sự kiện {{code}} | Event details {{code}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.dialog.close` | Đóng | Close | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.dialog.actor` | Người thực hiện: | Actor: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.dialog.time` | Thời gian: | Time: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.dialog.action` | Hành động: | Action: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.dialog.target` | Đối tượng liên quan: | Related target: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.dialog.technicalDetails` | Chi tiết kỹ thuật: | Technical details: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.logs.dialog.noDetails` | Không có chi tiết bổ sung. | No additional details. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.breadcrumb` | Quản trị hệ thống > Cài đặt | Administration > Settings | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.header` | Cài đặt hệ thống | System settings | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.loadErrorTitle` | Lỗi cài đặt hệ thống | Failed to load system settings | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.loading` | Đang tải cài đặt hệ thống | Loading system settings... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.toast.saveSuccess` | Đã lưu và áp dụng cài đặt hệ thống thành công. | System settings saved and applied successfully. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.toast.saveError` | Lỗi khi lưu cài đặt hệ thống. | Failed to save system settings. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.form.platformName` | Tên nền tảng * | Platform name * | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.form.operatorUnit` | Đơn vị vận hành | Operating unit | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.form.loginNoticeTitle` | Thông báo trên trang đăng nhập | Sign-in page notice | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.form.loginNoticeLabel` | Nội dung thông báo (hiển thị công khai) | Notice content (publicly visible) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.form.loginNoticeHelper` | Thông báo sẽ hiển thị nổi bật tại trang đăng nhập cho mọi người dùng. | The notice will be prominently displayed on the sign-in page for all users. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.form.supportEmailTitle` | Email hỗ trợ * | Support email * | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.form.supportEmailLabel` | Địa chỉ email liên hệ hỗ trợ kỹ thuật | Technical support contact email | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.limitLabels.fileFormats` | Định dạng tài liệu: | Document formats: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.limitLabels.maxFileSize` | Dung lượng tối đa: | Max file size: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.limitLabels.registration` | Đăng ký tài khoản: | Account registration: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.limitLabels.version` | Bản phát hành: | Version: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.limitLabels.timezone` | Múi giờ: | Timezone: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.actions.cancel` | Hủy thay đổi | Discard changes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.actions.note` | Thay đổi áp dụng cho toàn hệ thống sau khi lưu. | Changes apply system-wide upon saving. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.actions.save` | Lưu cài đặt | Save settings | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.actions.publish` | Xuất bản | Publish | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.dialog.title` | Lưu thay đổi cài đặt hệ thống? | Save system settings changes? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.dialog.description` | Các thông tin cập nhật sẽ được lưu và áp dụng cho toàn bộ người dùng trong nền tảng EduBranch AI. | Updated details will be saved and applied to all users across the EduBranch AI platform. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.dialog.confirm` | Lưu & Áp dụng | Save & Apply | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `g6.settings.dialog.cancel` | Hủy bỏ | Cancel | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 PR #75 |
| `common.loading` | Đang tải | Loading... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.collapseHistory` | Tất cả sinh viên | All students | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.queue.expandHistory` | Xem {{count}} lần nộp | Show all {{count}} submissions | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #134 |
| `g4.queue.errors.validation` | Dữ liệu yêu cầu chưa hợp lệ. Vui lòng kiểm tra lại. | Invalid request data. Please check and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.errors.forbidden` | Bạn không có quyền thực hiện thao tác này. | You do not have permission to perform this action. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.errors.notFound` | Không tìm thấy dữ liệu bài nộp hoặc hàng đợi phản hồi. | Submission or feedback queue data not found. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.errors.conflict` | Dữ liệu bị xung đột hoặc đã được cập nhật bởi phiên khác. | Data conflict occurred or submission was updated elsewhere. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.errors.network` | Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng. | Cannot connect to server. Please check your network connection. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.errors.generic` | Đã có lỗi xảy ra. Vui lòng thử lại. | Something went wrong. Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.errors.loadTitle` | Không thể tải hàng đợi bài nộp | Unable to load submissions queue | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.actions.review` | Nhận xét | Review & comment | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.queue.actions.viewDetail` | Chi tiết | Details | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.allCourses` | Mọi khóa học | All courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.badges.completed` | Hoàn thành | Completed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.badges.pending` | Chờ phản hồi | Awaiting feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.queue.badges.reflected` | Đã phản tư | Reflected | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.queue.badges.reviewed` | Đã phản hồi | Reviewed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.columns.action` | Hành động | Action | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.queue.columns.attempt` | Lần làm | Attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.columns.case` | Case Study & Khóa học | Case Study & course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.columns.mode` | Chế độ học | Mode | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.columns.status` | Trạng thái | Status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.queue.columns.student` | Sinh viên | Student | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.columns.submittedAt` | Thời gian nộp | Submitted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.courseFilter` | Lọc theo khóa học | Filter by course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.emptyDescription` | Hiện chưa có sinh viên nào nộp bài hoặc không có bài nộp nào khớp với bộ lọc hiện tại. | No student submissions exist yet or no submissions match the current filter criteria. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.emptyTitle` | Chưa có bài nộp nào | No submissions found | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.analysisTitle` | 1. Phân tích tình huống | 1. Situation Analysis | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.queue.inspector.attemptNumber` | Lần làm thứ {{n}} | Attempt #{{n}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.close` | Về danh sách | Close details | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.queue.inspector.composerNotice` | Nhận xét 100% mang tính định tính sư phạm. Không có AI chấm điểm và không gán điểm số/thang điểm. | 100% human qualitative academic feedback. No AI grading and no numerical scoring. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.composerTitle` | Nhận xét của giảng viên | Instructor feedback | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.queue.inspector.emptyAnalysis` | Không có phần phân tích tình huống | No situation analysis provided | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.queue.inspector.emptyReflection` | Sinh viên chưa nộp bài phản tư tổng kết | Reflection not yet submitted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.feedbackFailed` | Không thể lưu nhận xét: {{error}} | Failed to save feedback: {{error}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.feedbackLabel` | Nhận xét · ít nhất 11 chữ cái | Feedback · at least 11 letters | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.queue.inspector.feedbackMin` | Nhập ít nhất 11 chữ cái. | Enter at least 11 letters. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.queue.inspector.feedbackPlaceholder` | Nêu điểm tốt và điều cần cải thiện… | Write qualitative feedback regarding student reasoning, solution, or journey decisions... | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.queue.inspector.feedbackSuccess` | Đã lưu nhận xét. Bài nộp chuyển sang trạng thái Đã phản hồi. | Feedback saved. The submission is now Reviewed. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.queue.inspector.journeyTitle` | Các bước đã chọn | Journey Path | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.queue.inspector.outcome` | Kết cục hành trình | Terminal Outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.previousFeedback` | Nhận xét đã gửi trước đó: | Previously sent feedback: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.reasoningTitle` | 3. Lập luận căn cứ & đánh đổi | 3. Supporting Reasoning & Trade-offs | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.queue.inspector.reflectionTitle` | Tự đánh giá | Student Reflection Summary | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.queue.inspector.selectPromptDesc` | Nhấp vào bất kỳ bài nộp nào ở danh sách bên trái để kiểm tra chi tiết bài làm và soạn nhận xét định tính. | Click any submission in the list on the left to inspect student work and compose qualitative feedback. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.selectPromptTitle` | Chọn bài nộp để xét duyệt | Select a submission to review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.sentAt` | Gửi ngày {{time}} | Sent on {{time}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.solutionTitle` | 2. Phương án giải pháp | 2. Proposed Solution | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.queue.inspector.stepsCount` | {{count}} bước quyết định | {{count}} decision steps | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.studentInfo` | Thông tin sinh viên | Student information | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.submissionDetails` | Nội dung bài làm | Submission work | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.submitFeedback` | Gửi nhận xét | Send feedback | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.queue.inspector.submittingFeedback` | Đang lưu nhận xét | Saving feedback... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.title` | Chi tiết bài nộp & Nhận xét | Submission Inspection & Feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.listLabel` | Danh sách bài nộp | Submissions | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.metrics.cases` | Case Study có bài nộp | Cases with submissions | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.metrics.pending` | Chờ phản hồi | Awaiting feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.metrics.reviewed` | Đã phản hồi | Feedback given | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.metrics.total` | Tổng bài làm đã nộp | Submitted attempts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.modeFilter` | Lọc theo chế độ học | Filter by learning mode | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.modes.all` | Mọi chế độ học | All learning modes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.modes.branching` | Branching Study | Branching Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.modes.review` | Review Study | Review Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.searchLabel` | Tìm bài nộp | Search submissions | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.searchPlaceholder` | Tên sinh viên hoặc case | Student name or case title | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.queue.sort.newest` | Mới nhất | Newest | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.sort.oldest` | Cũ nhất | Oldest | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.sortLabel` | Sắp xếp | Sort | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.status.all` | Mọi trạng thái | All statuses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.status.completed` | Hành trình hoàn thành | Completed journey | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.queue.status.pending` | Chờ phản hồi | Awaiting feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.status.pendingReview` | Chờ phản hồi | Awaiting feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.queue.status.reflected` | Đã phản tư | Reflected | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.queue.status.reflectionPending` | Chưa nộp bài phản tư | Reflection pending | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.queue.status.reflectionSubmitted` | Đã nộp bài phản tư | Reflection submitted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.queue.status.reviewed` | Đã phản hồi | Reviewed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.statusFilter` | Lọc theo trạng thái | Filter by status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.alreadyReviewedNotice` | Bài làm này đã có nhận xét định tính (chỉ xem, không thể sửa đổi). | This submission already has qualitative feedback (read-only, cannot be modified). | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.emptyStepReasoning` | Chưa có lập luận hồi cứu | No retrospective reasoning provided | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.emptySteps` | Chưa có bước quyết định nào được ghi nhận | No decision steps recorded | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.selectedOption` | Lựa chọn đã chọn: | Selected option: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.situation` | Tình huống | Situation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.stepNumber` | Bước {{n}} | Step {{n}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.inspector.stepReasoningTitle` | Lý do lựa chọn | Student retrospective reasoning | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.queue.actions.viewFeedback` | Xem phản hồi | View feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.pagination.showing` | Hiển thị | Showing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.pagination.ofTotal` | trên {{count}} sinh viên | of {{count}} students | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #134 |
| `g4.queue.pagination.pageSize` | Sinh viên mỗi trang | Students per page | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #134 |
| `g4.queue.pagination.nav` | Phân trang bài làm | Submissions pagination | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.pagination.previous` | Trang trước | Previous page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.pagination.next` | Trang sau | Next page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.pagination.pageN` | Trang {{page}} | Page {{page}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 PR #68 |
| `g4.queue.allModes` | Mọi chế độ học | All learning modes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-019 screen quality |
| `g6.dashboard.alerts.indexing_failure_one` | {{count}} tài liệu xử lý chưa thành công | {{count}} material failed indexing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.dashboard.alerts.indexing_failure_other` | {{count}} tài liệu xử lý chưa thành công | {{count}} materials failed indexing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.dashboard.alerts.login_failure_one` | {{count}} lần đăng nhập thất bại | {{count}} failed sign-in | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.dashboard.alerts.login_failure_other` | {{count}} lần đăng nhập thất bại | {{count}} failed sign-ins | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.dashboard.alerts.locked_account_one` | {{count}} tài khoản đang bị khóa | {{count}} locked account | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.dashboard.alerts.locked_account_other` | {{count}} tài khoản đang bị khóa | {{count}} locked accounts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.stats.prompt.coursesError` | Không tải được danh sách khóa học | Could not load your courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.stats.prompt.noCoursesTitle` | Chưa có khóa học nào | No courses yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.stats.prompt.noCoursesDescription` | Tạo khóa học và xuất bản case để xem thống kê luồng học tập. | Create a course and publish a case to see learning-flow statistics. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.users.attemptsCount_one` | {{count}} lượt làm | {{count}} attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.users.attemptsCount_other` | {{count}} lượt làm | {{count}} attempts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g2.materials.filterStatus` | Lọc theo trạng thái xử lý | Filter by processing status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g2.materials.filterAllStatuses` | Mọi trạng thái | All statuses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g2.materials.filterType` | Lọc theo loại tệp | Filter by file type | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g2.materials.filterAllTypes` | Mọi loại tệp | All file types | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g2.materials.noFilterMatch` | Không có tài liệu khớp bộ lọc. | No materials match the filters. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g2.materials.reuploadNotice` | Bạn đang tải lại «{{name}}». Tệp mới sẽ được lưu thành một tài liệu mới; tài liệu lỗi cũ vẫn được giữ cho đến khi bạn xóa. | You are re-uploading “{{name}}”. The new file is saved as a new material; the failed material is kept until you delete it. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g2.materials.toast.deleted` | Đã xóa tài liệu. | Material deleted. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g2.materials.toast.uploaded_one` | Đã tải lên {{count}} tài liệu. | {{count}} material uploaded. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g2.materials.toast.uploaded_other` | Đã tải lên {{count}} tài liệu. | {{count}} materials uploaded. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g2.materials.toast.uploadFailed_one` | {{count}} tệp tải lên không thành công. | {{count}} file could not be uploaded. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g2.materials.toast.uploadFailed_other` | {{count}} tệp tải lên không thành công. | {{count}} files could not be uploaded. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.dashboard.activity.unavailable` | Hệ thống chưa cung cấp dữ liệu hoạt động học tập theo tuần. | Weekly learning activity data is not available from the system yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.dashboard.usersByRole.empty` | Chưa có người dùng nào. | No users yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.dashboard.casesByCourse.empty` | Chưa có khóa học nào có case. | No course has cases yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.dashboard.recentLog.empty` | Chưa có hoạt động nào được ghi nhận. | No activity has been recorded yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.dashboard.kpi.growthThisMonth` | +{{count}} trong tháng này | +{{count}} this month | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.stats.outcomes.reachCount_one` | {{count}} lượt kết thúc ({{percent}}%) | {{count}} completion ({{percent}}%) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.stats.outcomes.reachCount_other` | {{count}} lượt kết thúc ({{percent}}%) | {{count}} completions ({{percent}}%) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.stats.branchChart.selections_one` | {{count}} lượt chọn | {{count}} selection | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.stats.branchChart.selections_other` | {{count}} lượt chọn | {{count}} selections | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.stats.recentPickCase` | Chọn một case để xem các bài nộp gần đây. | Select a case to see its latest submissions. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.stats.recentEmpty` | Case này chưa có bài nộp nào. | This case has no submissions yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g4.stats.recentError` | Không tải được danh sách bài nộp. | Could not load the submissions. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g5.reviewStudy.submittedStatus` | Đã nộp bài | Submitted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.aiService.change.body` | Nhà cung cấp và mô hình AI được cố định trong tệp môi trường của máy chủ. Màn này chỉ để theo dõi, không có thao tác thay đổi cấu hình. | The AI provider and model are fixed in the server environment file. This screen is for monitoring only; it has no action to change the configuration. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.settings.ai.note` | Cấu hình AI không chỉnh trên giao diện. | The AI configuration is not edited in the interface. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.settings.registrationModes.OPEN_LECTURER_STUDENT` | Mở cho giảng viên và sinh viên | Open to lecturers and students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.users.coursesTaught` | {{count}} khóa học phụ trách | {{count}} courses taught | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.users.coursesTaught_one` | {{count}} khóa học phụ trách | {{count}} course taught | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.users.coursesTaught_other` | {{count}} khóa học phụ trách | {{count}} courses taught | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.users.coursesJoined` | {{count}} khóa học đã tham gia | {{count}} courses joined | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.users.coursesJoined_one` | {{count}} khóa học đã tham gia | {{count}} course joined | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.users.coursesJoined_other` | {{count}} khóa học đã tham gia | {{count}} courses joined | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.aiService.recent.empty` | Chưa có lần sinh case nào được ghi nhận. | No case generation has been recorded yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `g6.aiService.indexing.empty` | Chưa có tài liệu nào được tải lên hệ thống. | No material has been uploaded for indexing yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE screen quality 2026-11-28 |
| `caseReview.openRubric` | Rubric nghiên cứu | Research rubric | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.case.regionLabel` | Tình huống được đánh giá | Case being evaluated | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.case.loading` | Đang tải thông tin Case Study | Loading case information… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.case.errorTitle` | Không tải được case | Could not load the case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.case.errorDescription` | Kiểm tra kết nối mạng rồi thử lại. | Check your network connection and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.case.notFoundTitle` | Không tìm thấy Case Study | Case Study not found | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.case.notFoundDescription` | Case này không tồn tại hoặc đã bị xóa. | This case does not exist or has been removed. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.case.forbiddenTitle` | Không có quyền truy cập case này | Access denied for this case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.case.forbiddenDescription` | Bạn chỉ có thể đánh giá các case thuộc khóa học do mình phụ trách. | You can only evaluate cases belonging to your own courses. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.case.noneTitle` | Chưa chọn case | No case selected | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.case.noneDescriptionLecturer` | Chọn một Case Study từ danh sách để chấm điểm Rubric nghiên cứu. | Open a case from the Case Study list to complete the research quality rubric. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.case.noneDescriptionAdmin` | Chọn một Case Study từ danh sách toàn hệ thống để chấm điểm Rubric nghiên cứu. | Open a case from the system-wide Case Study list to complete the research quality rubric. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.case.goToCases` | Mở danh sách Case Study | Open Case Study list | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.case.mode.BRANCHING_STUDY` | Branching Study | Branching Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.case.mode.REVIEW_STUDY` | Review Study | Review Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.average.label` | Điểm trung bình | Average score | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.average.fromCount` | từ {{count}} tiêu chí | from {{count}} criteria | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.average.unavailable` | Chưa có điểm | No score yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.criteria.realism.name` | Tính thực tế | Realism | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.criteria.realism.description` | Mức độ sát với các tình huống khủng hoảng thực tế tại doanh nghiệp | How closely it matches real business crisis situations | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.criteria.difficulty.name` | Độ khó | Difficulty | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.criteria.difficulty.description` | Mức độ phức tạp của bài toán và đòi hỏi tư duy phân tích cao | How complex the problem is and how much analytical thinking it demands | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.criteria.curriculumFit.name` | Phù hợp môn | Course fit | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.criteria.curriculumFit.description` | Độ gắn kết với mục tiêu chuẩn đầu ra (CLO) của học phần | How well it aligns with the course learning outcomes (CLO) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.title` | Đánh giá chất lượng tình huống | Case quality evaluation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.description` | Thang 1–5 cho mỗi tiêu chí. Đây là đánh giá chất lượng case phục vụ nghiên cứu, không phải điểm của sinh viên. | Scale 1–5 for each criterion. This rates case quality for research, not student scores. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.noScore` | Chưa có điểm | No score yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.scoreOptionLabel` | {{criterion}}: {{value}} trên 5 | {{criterion}}: {{value}} out of 5 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.save` | Lưu phiếu đánh giá | Save evaluation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `shell.back` | Quay lại | Back | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `shell.breadcrumb` | Đường dẫn trang | Breadcrumb | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.breadcrumb.current` | Rubric nghiên cứu | Research rubric | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.update` | Cập nhật phiếu đánh giá | Update evaluation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.cancelEdit` | Hủy chỉnh sửa | Cancel edit | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.saving` | Đang lưu | Saving… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.saveSuccess` | Đã lưu phiếu đánh giá | Evaluation saved | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.updateSuccess` | Đã cập nhật phiếu đánh giá | Evaluation updated | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.deleteSuccess` | Đã xóa phiếu đánh giá | Evaluation deleted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.duplicateError` | Bạn đã có phiếu đánh giá cho case này. Hệ thống đã chuyển sang chế độ sửa phiếu đã lưu. | You already evaluated this case. Switched to editing your saved evaluation. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.forbiddenError` | Bạn không có quyền thực hiện đánh giá cho case này. | You do not have permission to evaluate this case. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.validationError` | Dữ liệu đánh giá chưa hợp lệ. Vui lòng kiểm tra điểm và ghi chú. | Invalid evaluation data. Please check your scores and note. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.networkError` | Không thể kết nối máy chủ. Kiểm tra mạng rồi thử lại. | Could not reach the server. Check your connection and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.saveError` | Chưa lưu được phiếu đánh giá. Vui lòng thử lại. | Could not save the evaluation. Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.incompleteHint` | Chọn đủ 3 tiêu chí (1–5) để tính điểm trung bình và lưu phiếu. | Select all 3 criteria (1–5) to compute the average and save. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.scoring.closeAlert` | Đóng thông báo lỗi | Dismiss error | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.note.label` | Ghi chú (không bắt buộc) | Note (optional) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.note.placeholder` | Ghi chú điểm cần hoàn thiện thêm cho tình huống | What to adjust in the next version… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.note.counter` | {{count}}/{{max}} ký tự | {{count}}/{{max}} characters | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.saved.title` | Phiếu đánh giá đã lưu | Saved evaluations | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.saved.titleWithCount` | Phiếu đánh giá đã lưu ({{count}}) | Saved evaluations ({{count}}) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.saved.loading` | Đang tải danh sách phiếu đánh giá | Loading saved evaluations… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.saved.errorTitle` | Không tải được danh sách phiếu đánh giá | Could not load saved evaluations | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.saved.errorDescription` | Kiểm tra kết nối mạng rồi thử lại. | Check your network connection and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.saved.emptyTitle` | Chưa có phiếu đánh giá nào | No evaluations yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.saved.emptyDescription` | Các phiếu đánh giá chất lượng case sau khi lưu sẽ hiển thị tại đây. | Saved case quality evaluations will appear here. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.saved.evaluator` | Người đánh giá: {{name}} | Evaluator: {{name}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.saved.averageBadge` | TB {{score}}/5 | Avg {{score}}/5 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.saved.noteLabel` | Ghi chú: | Note: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.saved.edit` | Sửa | Edit | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.saved.editAria` | Sửa phiếu đánh giá cho {{title}} | Edit evaluation for {{title}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.saved.delete` | Xóa | Delete | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.saved.deleteAria` | Xóa phiếu đánh giá cho {{title}} | Delete evaluation for {{title}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.saved.fallbackTitle` | Phiếu đánh giá {{index}} | Evaluation #{{index}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.deleteDialog.title` | Xóa phiếu đánh giá? | Delete evaluation? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.deleteDialog.description` | Phiếu đánh giá cho “{{title}}” sẽ bị xóa vĩnh viễn và không thể khôi phục. | The evaluation for “{{title}}” will be permanently deleted and cannot be undone. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.deleteDialog.fallbackCase` | tình huống này | this case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.deleteDialog.cancel` | Hủy bỏ | Cancel | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.deleteDialog.confirm` | Xóa phiếu | Delete | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.deleteDialog.deleting` | Đang xóa | Deleting… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `rubric.deleteDialog.error` | Chưa xóa được phiếu đánh giá. Vui lòng thử lại. | Could not delete the evaluation. Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 |
| `nav.lecturer.cases` | Case Study | Case Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `nav.admin.cases` | Case Study | Case Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `shell.titles.adminCases` | Case Study toàn hệ thống | System-wide Case Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g1.showcase.subtitle` | Giảng viên xây dựng Case Study từ tài liệu môn học; sinh viên ra quyết định, lập luận và phản tư trên từng nhánh tình huống. | Lecturers build each Case Study from course materials; students make decisions, reason and reflect on every branch of the case. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g1.register.subtitleLecturer` | Cổng đăng ký dành cho Giảng viên & Cán bộ tham gia biên soạn Case Study | Registration for lecturers and staff who author Case Study content | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g2.courses.archiveDialog.message` | Khóa học sẽ ẩn khỏi danh sách đang hoạt động. Tài liệu và case study được giữ nguyên. | The course will be hidden from the active list. Its materials and every Case Study are kept. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g2.courses.archiveDialog.successMessage` | {{code}} · {{name}} đã ẩn khỏi danh sách đang hoạt động. Tài liệu và case study được giữ nguyên. | {{code}} · {{name}} is hidden from the active list. Its materials and every Case Study are kept. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g2.materials.noCases` | Khóa học chưa có case study. | This course has no Case Study yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g3.list.statusPanel` | Case Study theo trạng thái | Case Study by status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g3.list.caseUnit` | Case Study | cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g3.list.ofTotal` | trên {{count}} Case Study | of {{count}} cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g3.list.emptyTitle` | Chưa có Case Study nào | No Case Study yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g3.editor.back` | Quay lại Case Study | Back to Case Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g3.studio.back` | Quay lại Case Study | Back to Case Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g3.rubric.pickAction` | Đến Case Study | Go to Case Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g5.desk.emptyBody` | Tham gia lớp học phần bằng mã mời để bắt đầu giải quyết các tình huống thực tế. | Join a class using an invite code to start solving real-world situations. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g5.courses.emptyBody` | Nhập mã lớp do giảng viên cung cấp để bắt đầu trải nghiệm các case study. | Enter the class code provided by your lecturer to start working on each Case Study. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g5.courses.joinDescription` | Nhập mã lớp do giảng viên cung cấp để truy cập các case study của môn. | Enter the class code from your lecturer to access each Case Study of the course. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g6.cases.byStatus` | Case Study theo trạng thái | Case Study by status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g6.cases.emptyDescription` | Case Study toàn hệ thống hiển thị khi máy chủ cung cấp dữ liệu quản trị Case Study. | System-wide Case Study items appear once the server provides Case Study administration data. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `states.empty.courses.description` | Tạo khóa học để tải tài liệu môn học và xây dựng case study. | Create a course to upload course materials and build each Case Study. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-029 R3 |
| `g6.logs.events.LOGIN_SUCCEEDED` | Đăng nhập thành công | Sign-in succeeded | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 R5 |
| `g6.logs.events.LOGIN_FAILED` | Đăng nhập thất bại | Sign-in failed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 R5 |
| `g6.logs.events.USER_LOCKED` | Khóa tài khoản | Account locked | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 R5 |
| `g6.logs.events.USER_UNLOCKED` | Mở khóa tài khoản | Account unlocked | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 R5 |
| `g6.logs.events.USER_ROLE_CHANGED` | Đổi vai trò người dùng | User role changed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 R5 |
| `g6.logs.events.CASE_GENERATED` | Sinh case bằng AI | AI case generated | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 R5 |
| `g6.logs.events.CASE_GENERATION_FAILED` | Sinh case bằng AI thất bại | AI case generation failed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 R5 |
| `g6.logs.events.CASE_STATUS_CHANGED` | Đổi trạng thái case | Case status changed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 R5 |
| `g6.logs.events.MATERIAL_UPLOADED` | Tải lên tài liệu | Material uploaded | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 R5 |
| `g6.logs.events.SETTINGS_UPDATED` | Cập nhật cài đặt hệ thống | System settings updated | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 R5 |
| `g6.logs.reasons.UNKNOWN_ACCOUNT` | Tài khoản không tồn tại | Unknown account | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 R5 |
| `g6.logs.reasons.BAD_PASSWORD` | Sai mật khẩu | Wrong password | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 R5 |
| `g6.logs.reasons.ACCOUNT_LOCKED` | Tài khoản đang bị khóa | Account is locked | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 R5 |
| `g3.list.nodes_one` | {{count}} nút | {{count}} node | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 R5 |
| `g3.list.nodes_other` | {{count}} nút | {{count}} nodes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-032 R5 |
| `g4.dashboard.pendingEmpty` | Không có bài nộp nào đang chờ bạn phản hồi. | No submissions are waiting for your feedback. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-027 |
| `g4.dashboard.metrics.drafts` | Bản nháp · chờ duyệt | Drafts · to approve | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-027 (EN shortened to fit one line) |
| `g4.dashboard.pendingTitle` | Bài nộp chờ bạn phản hồi | Submissions awaiting your feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | FE-027 |
| `common.logout` | Đăng xuất | Sign out | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `common.reload` | Tải lại trang | Reload page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.lecturer.courses` | Khóa học | Courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.lecturer.feedback` | Phản hồi sinh viên | Student feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.lecturer.statistics` | Thống kê học tập | Learning statistics | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.student.desk` | Bàn học | My desk | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.student.courses` | Khóa học của tôi | My courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.student.joinClass` | Tham gia lớp học | Join a class | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.admin.dashboard` | Dashboard | Dashboard | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.admin.users` | Người dùng | Users | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.admin.courses` | Khóa học | Courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.admin.rubric` | Nghiên cứu & Rubric | Research & Rubric | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.admin.logs` | Nhật ký hệ thống | System logs | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.admin.aiService` | Dịch vụ AI | AI service | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.admin.settings` | Cài đặt hệ thống | System settings | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.studentCase.case` | Case Study | Case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.studentCase.history` | Lịch sử lần làm | Attempt history | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.studentCase.journey` | Journey Review | Journey Review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.studentCase.journeyUnavailable` | Mở Journey Review từ một lần làm đã hoàn thành | Open Journey Review from a completed attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.studentReview.work` | Bài làm | My work | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.studentReview.feedback` | Phản hồi | Feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `nav.studentReview.feedbackUnavailable` | Phản hồi xuất hiện sau khi bạn nộp bài và giảng viên nhận xét | Feedback appears after you submit and the lecturer reviews it | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `errors.notFound.code` | 404 | 404 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `errors.notFound.title` | Không tìm thấy trang yêu cầu | Page not found | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `errors.notFound.description` | Đường dẫn bạn đang truy cập không tồn tại hoặc đã bị di chuyển. Vui lòng kiểm tra lại liên kết hoặc quay về giao diện chính của hệ thống. | The link you opened does not exist or has moved. Check the link or go back to the main workspace. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `errors.route.titleNotFound` | Không tìm thấy nội dung | Content not found | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `errors.route.titleGeneric` | Đã xảy ra lỗi hệ thống | Something went wrong | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `errors.route.defaultMessage` | Đã xảy ra sự cố không mong muốn trong quá trình xử lý yêu cầu. | An unexpected problem occurred while handling your request. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `errors.portal.login` | Quay lại trang Đăng nhập | Back to sign in | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `errors.portal.lecturer` | Quay về Portal Giảng viên | Back to the lecturer portal | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `errors.portal.student` | Quay về Portal Sinh viên | Back to the student portal | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `errors.portal.admin` | Quay về Portal Quản trị | Back to the admin portal | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.sidebar` | Thanh điều hướng | Sidebar | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.mainNav` | Điều hướng chính | Main navigation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.skipToContent` | Bỏ qua tới nội dung chính | Skip to main content | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.collapse` | Thu gọn | Collapse | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.expand` | Mở rộng thanh điều hướng | Expand sidebar | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.closeNav` | Đóng thanh điều hướng | Close navigation | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `shell.workspace.lecturer` | Không gian giảng viên | Lecturer workspace | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.workspace.student` | Không gian sinh viên | Student workspace | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.workspace.admin` | Quản trị hệ thống | System administration | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.roles.lecturer` | Giảng viên | Lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.roles.student` | Sinh viên | Student | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.roles.admin` | Admin | Admin | APPROVED | Nguyễn Hoàng Nam | 2026-12-08 | PO direct decision 2026-12-08 (keep short Admin role badge across VI/EN) |
| `shell.search.lecturer` | Tìm khóa học, Case Study, sinh viên | Search courses, cases, students… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.search.student` | Tìm Case Study, khóa học | Search cases, courses… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.search.admin` | Tìm người dùng, khóa học, Case Study | Search users, courses, cases… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.searchLabel` | Tìm kiếm | Search | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.language` | Ngôn ngữ giao diện | Interface language | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.notifications` | Thông báo | Notifications | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.notificationsUnread` | Thông báo, {{count}} chưa đọc | Notifications, {{count}} unread | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.settings` | Cài đặt | Settings | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.account` | Tài khoản của tôi | My account | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.lecturerDashboard` | Dashboard | Overview · Due dates | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.courses` | Quản lý khóa học | Course management | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.courseDetail` | Chi tiết khóa học | Course details | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.materialSources` | Nội dung | Document excerpts | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `shell.titles.cases` | Quản lý Case Study | Case Study management | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.aiStudio` | AI Studio | AI Studio | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.caseEditor` | Trình chỉnh sửa Case Study | Case Study editor | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.rubric` | Rubric đánh giá chất lượng Case Study | Case quality research rubric | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.feedbackQueue` | Phản hồi sinh viên | Review queue and reasoning feedback | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `shell.titles.feedbackDetail` | Chi tiết phản hồi lập luận sinh viên | Student reasoning feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.statistics` | Thống kê luồng học tập | Learning flow statistics | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.profile` | Hồ sơ tài khoản | Account profile | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.desk` | Bàn học | My desk | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.myCourses` | Khóa học của tôi | My courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.joinClass` | Tham gia lớp học | Join a class | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.attemptHistory` | Lịch sử lần làm bài | Attempt history | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.case` | Case Study | Case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.journeyReview` | Journey Review | Journey Review — Revisit your decisions | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.reflection` | Phản tư & đúc kết | Reflection & key lessons | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `shell.titles.reviewStudy` | Review Study | Review Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.adminDashboard` | Dashboard | Dashboard | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.adminUsers` | Quản lý người dùng | User management | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.adminCourses` | Khóa học toàn hệ thống | All courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.adminRubric` | Nghiên cứu & Rubric | Research & Rubric | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.adminLogs` | Nhật ký hệ thống | System logs | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.adminAiService` | Dịch vụ AI | AI service | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.titles.adminSettings` | Cài đặt hệ thống | System settings | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.footer.copyright` | © 2026 EduBranch AI | © 2026 EduBranch AI | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.footer.privacy` | Chính sách bảo mật | Privacy policy | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.footer.terms` | Điều khoản sử dụng | Terms of use | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.footer.supportEmail` | support@edubranch.ai | support@edubranch.ai | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `shell.footer.project` | Đồ án C1SE.65 · Trường Đại học Duy Tân | Capstone C1SE.65 · Duy Tan University | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `authRecovery.backToLogin` | Quay lại đăng nhập | Back to sign in | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `authRecovery.unavailable` | Chức năng khôi phục mật khẩu chưa khả dụng. Vui lòng liên hệ quản trị viên. | Password recovery is not available yet. Please contact an administrator. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `authRecovery.forgot.title` | Đặt lại mật khẩu | Reset your password | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `authRecovery.forgot.subtitle` | Nhập email đăng ký để nhận liên kết khôi phục. | Enter your registered email to receive a recovery link. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `authRecovery.forgot.emailLabel` | Email của bạn | Your email | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `authRecovery.forgot.emailPlaceholder` | name@duytan.edu.vn | name@duytan.edu.vn | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `authRecovery.forgot.submit` | Gửi liên kết đặt lại mật khẩu | Send password reset link | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `authRecovery.reset.title` | Thiết lập mật khẩu mới | Set a new password | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `authRecovery.reset.subtitle` | Mật khẩu tối thiểu 8 ký tự. | Passwords must be at least 8 characters. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `authRecovery.reset.passwordLabel` | Mật khẩu mới | New password | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `authRecovery.reset.passwordPlaceholder` | Tối thiểu 8 ký tự | At least 8 characters | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `authRecovery.reset.confirmLabel` | Xác nhận mật khẩu mới | Confirm new password | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `authRecovery.reset.confirmPlaceholder` | Nhập lại mật khẩu mới | Re-enter your new password | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `authRecovery.reset.submit` | Lưu mật khẩu mới | Save new password | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.back` | Quay lại danh sách case | Back to cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.breadcrumb` | Case Study | Case Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.editor` | Trình chỉnh sửa | Editor | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.editorReview` | Trình chỉnh sửa Review Study | Review Study editor | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.mode.BRANCHING_STUDY` | Branching Study | Branching Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.mode.REVIEW_STUDY` | Review Study | Review Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.mode.lockedHint` | Chế độ học được chọn khi tạo case và không đổi được tại đây. | The learning mode is set when the case is created and cannot be changed here. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.status.DRAFT` | Bản nháp | Draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.status.REVIEWED` | Đã rà soát | Reviewed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.status.APPROVED` | Đã phê duyệt | Approved | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.status.PUBLISHED` | Đã xuất bản | Published | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.load.loading` | Đang tải Case Study | Loading case… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.load.notFoundTitle` | Không tìm thấy case | Case not found | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.load.notFoundDescription` | Case này không tồn tại hoặc đã bị xóa. | This case does not exist or has been deleted. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.load.forbiddenTitle` | Bạn không có quyền xem case này | You cannot view this case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.load.forbiddenDescription` | Tài khoản hiện tại không được phép mở case này. | Your current account is not allowed to open this case. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.load.errorTitle` | Không tải được case | Couldn't load the case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.load.errorDescription` | Kiểm tra kết nối mạng rồi thử lại. | Check your connection and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.readOnlyNotice` | Case đã phê duyệt hoặc đã xuất bản không chỉnh sửa trực tiếp được. Trả về bản nháp để chỉnh sửa. | Approved or published cases cannot be edited directly. Return the case to draft to edit it. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.unsupportedHint` | Hệ thống chưa hỗ trợ lưu trường này. | Saving this field is not supported yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.required` | Bắt buộc | Required | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.situationCard` | Tình huống | Situation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.outcomeCard` | Kết cục | Outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.aiDraft` | AI Draft | AI Draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.situationTitle` | Tiêu đề tình huống | Situation title | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.promptQuestion` | Câu hỏi gợi ý lựa chọn | Choice prompt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.keyDecision` | Đánh dấu là quyết định then chốt | Mark as a key decision | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.keyDecisionHelp` | Quyết định này được làm nổi bật trong Journey Review. Sinh viên được khuyến khích viết lập luận cho bước này; phản biện cùng AI là tùy chọn. | This decision is highlighted in Journey Review. Students are encouraged to explain their reasoning for this step; challenging it with AI is optional. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.situationContent` | Nội dung tình huống chi tiết | Situation details | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.outcomeContent` | Nội dung kết cục | Outcome details | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.optionsTitle` | Các phương án lựa chọn ({{count}}) | Options ({{count}}) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.optionsHelp` | Mỗi phương án dẫn tới một tình huống tiếp theo và chứa hệ quả tương ứng | Each option leads to a next situation and carries its consequence | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.noOptions` | Nút kết cục kết thúc hành trình nên không có phương án lựa chọn. | An outcome node ends the journey, so it has no options. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.optionLabel` | Phương án {{n}} | Option {{n}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.deleteOption` | Xóa phương án | Delete option | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.optionText` | Tiêu đề nhãn lựa chọn | Option label | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.optionDescription` | Mô tả hành động của phương án | Option action description | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.nextNode` | Tình huống tiếp theo khi chọn phương án này | Next situation for this option | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.endsJourney` | Kết thúc hành trình | Ends the journey | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.consequence` | Hệ quả (do giảng viên xác định) | Consequence (set by the lecturer) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.consequenceHelp` | Chỉ hiển thị cho sinh viên trong Journey Review, không hiển thị khi đang làm bài | Shown to students only in Journey Review, not while they play | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.addOption` | Thêm phương án | Add option | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `caseReview.branching.nodeList` | Danh sách tình huống ({{count}}) | Situations ({{count}}) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.editingNode` | Đang chỉnh sửa · Bước {{step}} | Editing · Step {{step}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.rootTag` | Nút gốc | Root | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.branches` | Nhánh đi tiếp: | Branches: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.branchItem` | {{option}} → {{target}} | {{option}} → {{target}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.nodeSituation` | Tình huống {{n}} | Situation {{n}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.nodeOutcome` | Kết cục {{n}} | Outcome {{n}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.nodeLabel` | {{label}}: {{text}} | {{label}}: {{text}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.deleteNode` | Xóa tình huống | Delete situation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.addNode` | + Thêm tình huống | + Add situation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.noNodes` | Case chưa có nút nào trong cây quyết định. | This case has no nodes in its decision tree yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.treeCheck` | Kiểm tra cây quyết định | Decision tree check | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.treeOk` | Kiểm tra cây: 0 lỗi cấu trúc | Tree check: 0 structural errors | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.treeIssues` | Kiểm tra cây: {{count}} lỗi cấu trúc | Tree check: {{count}} structural errors | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.issue.noRoot` | Case chưa có nút gốc. | The case has no root node. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.issue.danglingNext` | Có phương án trỏ tới nút không tồn tại. | An option points to a node that does not exist. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.issue.cycle` | Cây có vòng lặp. | The tree contains a loop. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.issue.orphan` | Có nút không đi tới được từ nút gốc. | Some nodes cannot be reached from the root. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.issue.optionCount` | Mỗi tình huống cần 2–4 phương án. | Each situation needs 2–4 options. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.issue.noTerminal` | Cây chưa có nút kết cục. | The tree has no outcome node. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `caseReview.review.contentCard` | Nội dung Review Study | Review Study content | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.title` | Tiêu đề case | Case title | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.shortDesc` | Mô tả ngắn | Short description | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.context` | Bối cảnh & số liệu | Context & data | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.problem` | Vấn đề cần phân tích | Problem to analyse | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.infoCard` | Thông tin case | Case details | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.modeLabel` | Chế độ: | Mode: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.courseLabel` | Khóa học: | Course: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.statusLabel` | Trạng thái: | Status: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.versionLabel` | Bản lưu: | Version: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.version` | Bản {{version}} | v{{version}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.structureLabel` | Cấu trúc: | Structure: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.noTree` | Không dùng cây quyết định | No decision tree | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.unknown` | — | — | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.studentAnswers` | Sinh viên sẽ trả lời | Students will answer | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.answerSolution` | 1. Đề xuất phương án / kế hoạch giải quyết | 1. Proposed solution / action plan | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.review.answerReasoning` | 2. Lập luận căn cứ (dựa trên số liệu và kiến thức học phần) | 2. Supporting reasoning (based on the data and course knowledge) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.validation.title` | Chưa lưu được | Not saved | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.validation.titleRequired` | Tiêu đề case không được để trống. | The case title cannot be empty. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.validation.situationRequired` | Nội dung tình huống không được để trống. | The situation details cannot be empty. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.validation.optionRequired` | Mỗi phương án cần tiêu đề nhãn và hệ quả. | Each option needs a label and a consequence. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `caseReview.toast.close` | Đóng thông báo | Close notification | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.toast.savedTitle` | Đã lưu thay đổi | Changes saved | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.toast.saveFailedTitle` | Không lưu được thay đổi | Couldn't save changes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.toast.statusChangedTitle` | Đã chuyển trạng thái | Status updated | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.toast.statusChangedMessage` | Case hiện ở trạng thái “{{status}}”. | The case is now “{{status}}”. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.toast.statusFailedTitle` | Không chuyển được trạng thái | Couldn't change the status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.toast.genericError` | Đã có lỗi xảy ra. Vui lòng thử lại. | Something went wrong. Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.saving` | Đang lưu | Saving... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.saveAndReview` | Lưu & đánh dấu đã rà soát | Save & mark as reviewed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.saveChanges` | Lưu thay đổi | Save changes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.revertToDraft` | Trả về bản nháp | Return to draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.openForStudents` | Đang mở cho sinh viên tham gia | Open to students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.approve` | Phê duyệt | Approve | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.approveNeedsSave` | Lưu thay đổi trước khi phê duyệt. | Save your changes before approving. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.publish` | Xuất bản | Publish | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.publishForStudents` | Xuất bản cho sinh viên | Publish to students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.copyLink` | Sao chép đường dẫn | Copy link | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.copied` | Đã sao chép đường dẫn bài làm của sinh viên! | Student link copied! | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.copyFailed` | Không sao chép được đường dẫn. Hãy chọn và sao chép thủ công. | Couldn't copy the link. Select it and copy it manually. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.subtitle.DRAFT` | {{mode}} · Bản nháp · Chưa rà soát | {{mode}} · Version {{version}} · Not reviewed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.subtitle.REVIEWED` | {{mode}} · Đã rà soát · Chờ phê duyệt | {{mode}} · Version {{version}} · Awaiting approval | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.subtitle.APPROVED` | {{mode}} · Đã phê duyệt · Sẵn sàng xuất bản | {{mode}} · Version {{version}} · Ready to publish | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.bar.subtitle.PUBLISHED` | {{mode}} · Đang sử dụng · Sinh viên đã truy cập được | {{mode}} · Version {{version}} · Available to students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.publishModal.title` | Xuất bản Case Study | Publish case study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.publishModal.close` | Đóng | Close | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.publishModal.linkLabel` | Đường dẫn cho sinh viên | Student link | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.publishModal.copy` | Sao chép | Copy | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.publishModal.deadline` | Hạn hoàn thành (không bắt buộc) | Due date (optional) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.publishModal.notify` | Gửi thông báo in-app và email cho sinh viên trong lớp | Send in-app and email notifications to students in the class | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.publishModal.cancel` | Hủy bỏ | Cancel | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.publishModal.confirm` | Xác nhận xuất bản | Confirm publishing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.publishModal.publishing` | Đang xuất bản | Publishing... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.brand` | EduBranch AI | EduBranch AI | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.showcase.title` | Nền tảng học tập tình huống thực nghiệm | An experiential case-based learning platform | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.form.email` | Địa chỉ email | Email address | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.form.password` | Mật khẩu | Password | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.form.fullName` | Họ và tên | Full name | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.form.rememberMe` | Ghi nhớ đăng nhập | Remember me | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.form.showPassword` | Hiện mật khẩu | Show password | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.form.hidePassword` | Ẩn mật khẩu | Hide password | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.social.divider` | Hoặc | Or | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.social.google` | Tiếp tục với Google | Continue with Google | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.social.microsoft` | Tiếp tục với Microsoft | Continue with Microsoft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.login.title` | Đăng nhập vào hệ thống | Sign in to EduBranch | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.login.subtitle` | Dành cho Giảng viên và Sinh viên | For lecturers and students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.login.emailPlaceholder` | an.nguyen@duytan.edu.vn | an.nguyen@duytan.edu.vn | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.login.submit` | Đăng nhập | Sign in | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.login.submitting` | Đang xác thực | Signing in... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.login.noAccount` | Chưa có tài khoản? | Don't have an account? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.login.registerLink` | Đăng ký ngay | Sign up now | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.login.forgotPassword` | Quên mật khẩu? | Forgot password? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.title` | Đăng ký tài khoản mới | Create a new account | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.subtitleStudent` | Cổng đăng ký dành cho Sinh viên tham gia học tập Case Study | Registration for students taking part in case-study learning | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.roleLabel` | Vai trò | Role | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.roleStudent` | Sinh viên | Student | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.roleLecturer` | Giảng viên | Lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.fullNamePlaceholder` | Nguyễn Văn A | Nguyen Van A | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.emailPlaceholder` | name@duytan.edu.vn | name@duytan.edu.vn | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.studentId` | Mã số sinh viên | Student ID | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.studentIdPlaceholder` | Ví dụ: 21020451 | e.g. 21020451 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.department` | Khoa / Đơn vị công tác | Faculty / Department | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.departmentPlaceholder` | Ví dụ: Khoa Công nghệ Thông tin | e.g. Faculty of Information Technology | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.passwordPlaceholder` | Tối thiểu 8 ký tự | At least 8 characters | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.confirmPassword` | Xác nhận mật khẩu | Confirm password | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.confirmPasswordPlaceholder` | Nhập lại mật khẩu | Re-enter your password | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.lecturerNote` | Tài khoản Giảng viên sẽ được mở quyền tạo học phần và biên soạn Case Study ngay sau khi Quản trị viên xác minh thông tin công tác. | To protect academic standards and material copyright, lecturer accounts get full authoring rights once the faculty or department confirms your employment details. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.submit` | Hoàn tất đăng ký | Complete sign-up | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.submitting` | Đang tạo tài khoản | Creating account... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.haveAccount` | Đã có tài khoản? | Already have an account? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.register.loginLink` | Đăng nhập ngay | Sign in now | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.admin.title` | Đăng nhập quản trị | Administrator sign-in | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.admin.subtitle` | Chỉ dành cho tài khoản quản trị viên | For administrator accounts only | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.admin.notAdmin` | Không phải quản trị viên? | Not an administrator? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.admin.backToLogin` | Về trang đăng nhập chung | Go to the main sign-in page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.errors.emailRequired` | Địa chỉ email không được để trống. | Email address is required. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.errors.passwordRequired` | Mật khẩu không được để trống. | Password is required. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.errors.fullNameRequired` | Vui lòng nhập họ và tên của bạn. | Please enter your full name. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.errors.universityEmailRequired` | Vui lòng nhập địa chỉ email đại học. | Please enter your university email address. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.errors.studentIdRequired` | Vui lòng nhập Mã số sinh viên (MSSV). | Please enter your student ID. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.errors.departmentRequired` | Vui lòng nhập Khoa / Đơn vị công tác. | Please enter your faculty / department. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.errors.passwordMin` | Mật khẩu phải có ít nhất 8 ký tự. | Password must be at least 8 characters. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.errors.passwordMismatch` | Mật khẩu xác nhận không khớp. | Passwords do not match. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.errors.network` | Không kết nối được máy chủ. Kiểm tra kết nối mạng rồi thử lại. | Can't reach the server. Check your network connection and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.errors.invalidCredentials` | Email hoặc mật khẩu không đúng. | Incorrect email or password. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.errors.emailTaken` | Email này đã được dùng cho một tài khoản khác. | This email is already used by another account. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.errors.invalidData` | Thông tin chưa hợp lệ. Kiểm tra lại các trường rồi thử lại. | Some details are not valid. Check the fields and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.errors.generic` | Đã có lỗi xảy ra. Vui lòng thử lại sau. | Something went wrong. Please try again later. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.errors.tooManyAttempts` | Bạn đã thử quá nhiều lần. Vui lòng đợi một lát rồi thử lại. | Too many attempts. Please wait a moment and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.errors.notAdmin` | Tài khoản này không có quyền quản trị. Vui lòng dùng trang đăng nhập dành cho giảng viên và sinh viên. | This account has no administrator access. Please use the sign-in page for lecturers and students. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.info.ssoPending` | Cổng xác thực Google Workspace Đại học Duy Tân (SSO) đang được đồng bộ cho kỳ học mới. | Duy Tan University Google Workspace sign-in (SSO) is being set up for the new semester. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.dev.lecturer` | Giảng viên Demo | Demo lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.dev.student` | Sinh viên Demo | Demo student | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.nav.ariaLabel` | Điều hướng trang giới thiệu | Landing page navigation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.nav.how` | Cách hoạt động | How it works | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.nav.modes` | Hai chế độ học | Two learning modes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.nav.faq` | Câu hỏi thường gặp | FAQ | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.nav.login` | Đăng nhập | Sign in | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.nav.register` | Đăng ký | Sign up | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.title` | Mỗi quyết định mở ra một nhánh mới | Every decision opens a new branch | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.lead` | EduBranch AI biến tài liệu môn học thành tình huống có nhiều lối đi. Sinh viên chọn hướng xử lý, thấy hệ quả của từng lựa chọn, rồi nhận phản hồi từ giảng viên. | EduBranch AI turns course materials into cases with many paths. Students choose how to respond, see the consequences of each choice, then get feedback from their lecturer. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.register` | Đăng ký tài khoản | Create an account | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.howItWorks` | Xem cách hoạt động | See how it works | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.note` | Dành cho giảng viên và sinh viên Trường Đại học Duy Tân. | For lecturers and students of Duy Tan University. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.diagram.ariaLabel` | Ví dụ một điểm quyết định trong case phân nhánh | Example of one decision point in a branching case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.diagram.situationLabel` | Tình huống | Situation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.diagram.situation` | 20:00 Black Friday, cổng thanh toán quá tải và giao dịch bắt đầu treo | 8 PM Black Friday: the payment gateway is overloaded and transactions start hanging | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.diagram.optionA` | Lựa chọn A | Option A | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.diagram.optionAText` | Mở rộng máy chủ ngay, giữ nguyên luồng thanh toán | Scale up the servers now and keep the checkout flow as is | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.older` | Hiện thêm {{count}} bản lỗi trùng tên | Show {{count}} more failures with the same filename | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.previewOnly` | Chỉ xem nội dung | Preview only | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.shortText` | Ít nội dung · {{count}} ký tự | Short text · {{count}} characters | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.toast.processingFailed` | Đã lưu {{count}} tệp nhưng xử lý thất bại. Kiểm tra lỗi trong danh sách. | Saved {{count}} file(s), but processing failed. Check the file list. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.toast.ready` | {{name}} đã sẵn sàng. | {{name}} is ready. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.toast.saved` | Đã tải lên {{count}} tệp. Hệ thống đang xử lý, bạn có thể tiếp tục làm việc. | Uploaded {{count}} file(s). Processing continues in the background. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.toast.savedError` | Đã lưu {{name}} nhưng chưa xử lý được. Kiểm tra lỗi trong danh sách. | Saved {{name}}, but processing failed. Check the file list. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.uploadDialog.details` | Chi tiết | Details | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.uploadDialog.minimize` | Thu gọn | Minimize | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.uploadDialog.waiting` | Đã gửi tệp. Đang chờ máy chủ xử lý. | Transfer complete. Waiting for the server to process the file. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.dashboard.less` | Thu gọn | Show less | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.dashboard.more` | Còn {{count}} nhóm việc | Show {{count}} more groups | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.queue.inspector.lettersLeft` | Cần thêm {{count}} chữ cái. Không tính số, dấu câu và khoảng trắng. | Add {{count}} more letters. Numbers, punctuation and spaces do not count. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g1.landing.hero.diagram.chosen` | Đã chọn | You chose | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.diagram.optionBText` | Bật hàng đợi đơn hàng và báo thời gian chờ cho khách | Turn on an order queue and tell customers the waiting time | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.diagram.optionC` | Lựa chọn C | Option C | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.diagram.optionCText` | Tạm dừng khuyến mãi để giảm tải hệ thống | Pause promotions to reduce system load | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.diagram.consequenceLabel` | Hệ quả | Consequence | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.diagram.consequenceA` | Thanh toán dần ổn định khi hệ thống có thêm công suất. Các đơn đang kẹt vẫn cần được kiểm tra trước khi khách thử lại. | Checkout recovers as more capacity comes online. Orders already stuck in payment still need to be checked before customers retry. | APPROVED | Nguyễn Hoàng Nam | 2026-12-11 | PO-BATCH-2026-12-11 (PR #125) |
| `g1.landing.hero.diagram.consequence` | Không đơn hàng nào bị mất, nhưng cứ 8 khách thì có 1 người rời đi vì phải chờ. Bạn xử lý phần khách rời đi thế nào? | No orders are lost, but 1 in 8 customers leaves because of the wait. How do you handle the customers who leave? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.hero.diagram.consequenceC` | Lượng truy cập giảm khi chương trình khuyến mãi tạm dừng. Thanh toán ổn định trở lại, nhưng khách chưa đặt hàng lỡ ưu đãi. | Traffic eases after the promotions pause. Checkout stabilizes, but customers who had not placed an order miss the promotion. | APPROVED | Nguyễn Hoàng Nam | 2026-12-11 | PO-BATCH-2026-12-11 (PR #125) |
| `g1.landing.hero.diagram.caption` | Điểm quyết định 2 trên lượt làm thứ hai | Decision point 2 on the second attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.title` | Một case đi từ tài liệu môn học đến lớp học | One case, from course materials to the classroom | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.stepsLabel` | Năm bước của một case | The five steps of a case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.0.title` | Tải tài liệu | Upload materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.0.actor` | Giảng viên | Lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.0.desc` | Tải giáo trình, tài liệu; hệ thống tự động đọc nội dung. | Upload syllabi and slides; the system indexes them. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.0.chip` | Tải tài liệu | Upload | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.0.status` | Bước 1 trên 5: giảng viên tải giáo trình, học liệu để hệ thống đọc và chuẩn bị nguồn. | Step 1 of 5: the lecturer uploads syllabi and slides; the system indexes them. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.1.title` | AI soạn bản nháp | AI drafts the case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.1.actor` | Giảng viên | Lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.1.desc` | AI phác thảo bối cảnh và các điểm quyết định. | AI sketches the context and the decision points. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.1.chip` | AI soạn nháp | AI draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.1.status` | Bước 2 trên 5: AI phác thảo bối cảnh và các điểm quyết định. | Step 2 of 5: AI sketches the context and the decision points. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.2.title` | Duyệt & xuất bản | Review & publish | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.2.actor` | Giảng viên | Lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.2.desc` | Rà soát từng nhánh, phê duyệt, mở cho lớp. | Review every branch, approve, open it to the class. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.2.chip` | Duyệt & xuất bản | Review & publish | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.2.status` | Bước 3 trên 5: giảng viên rà soát từng nhánh, phê duyệt rồi mở case cho lớp. | Step 3 of 5: the lecturer reviews every branch, approves it and opens the case to the class. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.3.title` | Sinh viên làm bài | Students take the case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.3.actor` | Sinh viên | Student | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.3.desc` | Chọn hướng xử lý hoặc viết bài nộp. | Choose a course of action or write a submission. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.3.chip` | Sinh viên làm bài | Students work | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.3.status` | Bước 4 trên 5: sinh viên chọn hướng xử lý hoặc viết bài nộp. | Step 4 of 5: students choose a course of action or write a submission. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.4.title` | Phản hồi & phản tư | Feedback & reflection | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.4.actor` | Cả hai | Both | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.4.desc` | Giảng viên nhận xét, sinh viên phản tư. | Lecturers comment, students reflect. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.4.chip` | Phản hồi | Feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.steps.4.status` | Bước 5 trên 5: giảng viên nhận xét, sinh viên phản tư. | Step 5 of 5: lecturers comment, students reflect. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.allDone` | Đủ năm bước: từ tài liệu môn học đến phản hồi cho sinh viên. | All five steps: from course materials to feedback for students. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.goToStep` | Xem bước {{n}}: {{title}} | Show step {{n}}: {{title}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.files.0` | Giao_trinh.pdf | Giao_trinh.pdf | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.files.1` | Slide_Tuan_7.pdf | Slide_Tuan_7.pdf | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.files.2` | Bao_cao.docx | Bao_cao.docx | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.generating` | Đang sinh bản nháp | Generating draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.nodes.0` | Điểm 1 | Point 1 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.nodes.1` | Điểm 2 | Point 2 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.nodes.2` | Điểm 3 | Point 3 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.nodes.3` | Kết cục | Outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.draft` | Bản nháp | Draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.reviewed` | Đã rà soát | Reviewed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.approve` | Phê duyệt | Approve | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.running` | Đang chạy | In progress | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.publish` | Xuất bản | Publish | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.options.0` | Mở rộng máy chủ | Scale up servers | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.options.1` | Bật hàng đợi | Turn on a queue | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.options.2` | Tạm dừng khuyến mãi | Pause promotions | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.lecturer` | TS. Nguyễn Văn An | Dr. Nguyen Van An | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.feedback` | “Lập luận tốt, cần nêu rõ giả định chi phí.” | “Good reasoning; state your cost assumptions.” | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.how.demo.reflection` | Viết bài phản tư | Write a reflection… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g1.landing.modes.title` | Hai cách học trên cùng một tình huống | Two ways to learn from the same case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.modes.subtitle` | Giảng viên chọn chế độ phù hợp với mục tiêu buổi học. Cả hai đều bắt đầu từ bối cảnh thật trong tài liệu môn học. | Lecturers pick the mode that fits the lesson goal. Both start from a real context in the course materials. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.modes.branching.title` | Branching Study | Branching Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.modes.branching.desc` | Đi qua chuỗi điểm quyết định. Mỗi lựa chọn dẫn tới một diễn biến khác, và bạn có thể làm lại để thử hướng khác. | Walk through a chain of decision points. Each choice leads to a different outcome, and you can retake the case to try another path. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.modes.branching.points.0` | Tập trung vào lập luận, không chấm điểm tự động | Focus on reasoning, no automatic grading | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.modes.branching.points.1` | Xem lại toàn bộ hành trình ở Journey Review | Review the whole journey in Journey Review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.modes.branching.points.2` | Viết bài phản tư sau mỗi lượt làm | Write a reflection after each attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g1.landing.modes.review.title` | Review Study | Review Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.modes.review.desc` | Đọc bối cảnh và số liệu đính kèm, đề xuất phương án và lập luận vì sao nó hợp lý. Giảng viên đọc bài và phản hồi trực tiếp. | Read the context and attached data, propose a solution and argue why it makes sense. The lecturer reads it and replies directly. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.modes.review.points.0` | Một bài nộp gồm phương án và lập luận | One submission with a solution and its reasoning | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.modes.review.points.1` | Nhận xét bằng văn bản từ giảng viên | Written feedback from the lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g1.landing.modes.review.points.2` | Bài nộp là bản cuối, không sửa sau khi nộp | Submissions are final and cannot be edited | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.modes.review.answerLabel` | Phương án giải pháp | Proposed solution | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.modes.review.sent` | Đã gửi giảng viên lúc 21:40 | Sent to the lecturer at 21:40 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.lifecycle.title` | AI chỉ soạn bản nháp. Giảng viên quyết định điều gì đến tay sinh viên. | AI only writes drafts. Lecturers decide what reaches students. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.lifecycle.subtitle` | Mỗi case đi qua bốn trạng thái theo đúng thứ tự. Sinh viên chỉ thấy case khi giảng viên đã phê duyệt và xuất bản, kể cả khi AI đã viết xong toàn bộ cây quyết định. | Every case goes through four states in order. Students only see a case once the lecturer has approved and published it, even if AI has already written the whole decision tree. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.lifecycle.states.0.name` | Bản nháp | Draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.lifecycle.states.0.desc` | AI hoặc giảng viên tạo nội dung, chưa ai khác thấy. | AI or the lecturer creates content; nobody else sees it yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.lifecycle.states.0.actor` | AI hoặc giảng viên | AI or lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.lifecycle.states.1.name` | Đã rà soát | Reviewed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.lifecycle.states.1.desc` | Giảng viên đọc từng nhánh, sửa và đối chiếu nguồn. | The lecturer reads every branch, edits it and checks the sources. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.lifecycle.states.1.actor` | Giảng viên | Lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.lifecycle.states.2.name` | Đã phê duyệt | Approved | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.lifecycle.states.2.desc` | Nội dung đã chốt, sẵn sàng mở cho lớp. | Content is final and ready to open to the class. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.lifecycle.states.2.actor` | Giảng viên | Lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.lifecycle.states.3.name` | Đã xuất bản | Published | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.lifecycle.states.3.desc` | Case xuất hiện trong khóa học của sinh viên. | The case appears in the students' course. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.lifecycle.states.3.actor` | Sinh viên thấy từ đây | Students see it from here | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.lifecycle.gate` | Mở cho lớp | Open to class | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.roles.lecturer.title` | Cho giảng viên | For lecturers | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.roles.lecturer.desc` | Soạn case từ tài liệu của chính môn học, giữ toàn quyền nội dung. | Build cases from your own course materials and keep full control of the content. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.roles.lecturer.points.0` | Quản lý khóa học và tài liệu môn học | Manage courses and course materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.roles.lecturer.points.1` | Tạo case bằng AI hoặc tự soạn từ đầu | Create cases with AI or write them from scratch | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.roles.lecturer.points.2` | Đọc bài nộp và gửi nhận xét | Read submissions and send feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.roles.lecturer.points.3` | Xem thống kê học tập theo từng case | See learning statistics for each case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.roles.lecturer.action` | Đăng ký giảng viên | Sign up as a lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.roles.student.title` | Cho sinh viên | For students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.roles.student.desc` | Luyện ra quyết định trong bối cảnh gần với thực tế nghề nghiệp. | Practise decision-making in contexts close to real professional practice. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.roles.student.points.0` | Mở các case giảng viên đã xuất bản | Open the cases your lecturers have published | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.roles.student.points.1` | Làm lại để thử một hướng xử lý khác | Retake a case to try another course of action | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.roles.student.points.2` | Xem lại hành trình và viết bài phản tư | Review your journey and write a reflection | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g1.landing.roles.student.points.3` | Đọc nhận xét của giảng viên | Read your lecturer's feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.roles.student.action` | Đăng ký sinh viên | Sign up as a student | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.title` | Câu hỏi thường gặp | Frequently asked questions | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.subtitle` | Câu trả lời ngắn về cách dùng EduBranch AI cho giảng viên và sinh viên. | Short answers about using EduBranch AI as a lecturer or a student. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.searchLabel` | Tìm câu hỏi | Search questions | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.searchPlaceholder` | Tìm câu hỏi, ví dụ: tài liệu, làm lại, nhận xét | Search questions, e.g. materials, retake, feedback | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.popular` | Chủ đề phổ biến: | Popular topics: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.topics.0` | Chấm điểm | Grading | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.topics.1` | Tài liệu môn học | Course materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.topics.2` | Làm lại case | Retake case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.topics.3` | Mô hình AI | AI model | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.count` | {{count}} câu hỏi | {{count}} questions | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.0.title` | Chung | General | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.0.questions.0.q` | EduBranch AI là gì? | What is EduBranch AI? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.0.questions.0.a` | Nền tảng học qua tình huống cho giảng viên và sinh viên đại học. Giảng viên soạn case từ tài liệu môn học; sinh viên luyện ra quyết định và đọc nhận xét của giảng viên. | A case-based learning platform for university lecturers and students. Lecturers build cases from course materials; students practise making decisions and read their lecturer's feedback. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.0.questions.1.q` | Branching Study và Review Study khác nhau thế nào? | How do Branching Study and Review Study differ? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.0.questions.1.a` | Branching Study đi qua chuỗi điểm quyết định, mỗi lựa chọn dẫn tới một diễn biến khác và có thể làm lại. Review Study là một bài nộp gồm phương án và lập luận, giảng viên đọc và phản hồi trực tiếp. | Branching Study walks through a chain of decision points, each choice leading to a different outcome, and it can be retaken. Review Study is one submission with a solution and its reasoning, which the lecturer reads and answers directly. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.0.questions.2.q` | Hệ thống có chấm điểm sinh viên không? | Does the system grade students? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.0.questions.2.a` | Không có chấm điểm tự động. AI chỉ đặt câu hỏi gợi mở để sinh viên lập luận kỹ hơn; nhận xét và đánh giá thuộc về giảng viên. | There is no automatic grading. AI only asks open questions so students reason more carefully; feedback and assessment belong to the lecturer. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.1.title` | Giảng viên | Lecturers | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.1.questions.0.q` | Tôi tải được những loại tài liệu nào? | Which kinds of materials can I upload? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.1.questions.0.a` | Hỗ trợ tệp PDF và DOCX, tối đa 50 MB mỗi tệp. Hệ thống tự động tách tài liệu thành các đoạn nội dung nguồn để đối chiếu khi soạn tình huống. | PDF and DOCX files, up to 50 MB each. The system splits them into excerpts and indexes them so AI can cite them. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.1.questions.1.q` | Bản nháp do AI tạo có tự xuất bản không? | Are AI-generated drafts published automatically? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.1.questions.1.a` | Không. Mỗi case đi qua Bản nháp, Đã rà soát, Đã phê duyệt rồi mới Đã xuất bản; sinh viên chỉ thấy case khi giảng viên đã phê duyệt và xuất bản. | No. Every case goes through Draft, Reviewed and Approved before Published; students only see a case once the lecturer has approved and published it. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.1.questions.2.q` | Tôi có thể tự soạn case mà không dùng AI không? | Can I write a case without using AI? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.1.questions.2.a` | Có. Giảng viên có thể tạo case bằng AI hoặc tự soạn từ đầu; cả hai đều qua cùng quy trình rà soát trước khi mở cho lớp. | Yes. Lecturers can create cases with AI or write them from scratch; both go through the same review process before opening to the class. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.2.title` | Sinh viên | Students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.2.questions.0.q` | Tôi có thể làm lại một case không? | Can I retake a case? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.2.questions.0.a` | Với Branching Study, bạn có thể làm lại để thử một hướng xử lý khác và xem lại từng lượt làm. Bài nộp Review Study là bản cuối, không sửa sau khi nộp. | In Branching Study you can retake a case to try another course of action and review each attempt. A Review Study submission is final and cannot be edited. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.2.questions.1.q` | Khi nào tôi thấy nhận xét của giảng viên? | When will I see my lecturer's feedback? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.2.questions.1.a` | Ngay sau khi giảng viên đọc bài và gửi nhận xét; nhận xét hiện trong trang kết quả của lượt làm hoặc bài nộp. | As soon as the lecturer has read your work and sent feedback; it appears on the result page of the attempt or submission. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.3.title` | AI và tài liệu | AI and materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.3.questions.0.q` | AI có dùng tài liệu của khóa học khác không? | Does AI use materials from other courses? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.3.questions.0.a` | Không. AI soạn bản nháp và gợi mở dựa trên tài liệu giảng viên đã tải lên cho chính khóa học đó. | No. AI drafts and asks questions based on the materials the lecturer uploaded for that course. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.3.questions.1.q` | Ai chọn mô hình AI mà hệ thống sử dụng? | Who chooses the AI model the system uses? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.groups.3.questions.1.a` | Mô hình AI do nhà trường cấu hình trên máy chủ; quản trị viên theo dõi trạng thái dịch vụ AI. Giảng viên và sinh viên không cần chọn. | The AI model is configured by the university on the server; administrators monitor the AI service. Lecturers and students do not need to choose. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.contact.title` | Chưa thấy câu trả lời? | Can't find an answer? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.contact.before` | Gửi câu hỏi tới | Send your question to | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.contact.after` | , kèm vai trò và khóa học của bạn. | , with your role and course. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.faq.contact.action` | Gửi email hỗ trợ | Email support | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.cta.title` | Bắt đầu với tình huống đầu tiên | Start with your first case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.cta.subtitle` | Giảng viên có thể tạo học phần và soạn Case Study sau khi quản trị viên xác minh tài khoản. | Lecturers can create courses and author Case Study content after an administrator verifies their account. | APPROVED | Nguyễn Hoàng Nam | 2026-12-11 | PO-BATCH-2026-12-11 (PR #125) |
| `g1.landing.cta.login` | Đăng nhập | Sign in | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.cta.register` | Đăng ký tài khoản | Create an account | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.footer.description` | Nền tảng học tập tình huống cho giảng viên và sinh viên đại học. Đồ án C1SE.65, Trường Đại học Duy Tân. | A case-based learning platform for university lecturers and students. Capstone project C1SE.65, Duy Tan University. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.footer.product` | Sản phẩm | Product | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.footer.account` | Tài khoản | Account | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.footer.legal` | Pháp lý | Legal | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.footer.privacy` | Chính sách bảo mật | Privacy policy | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.footer.terms` | Điều khoản sử dụng | Terms of use | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g1.landing.footer.copyright` | © 2026 EduBranch AI | © 2026 EduBranch AI | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.common.cancel` | Hủy bỏ | Cancel | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.common.close` | Đóng | Close | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.common.retry` | Thử lại | Retry | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.common.fileSize.b` | {{value}} B | {{value}} B | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.common.fileSize.kb` | {{value}} KB | {{value}} KB | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.common.fileSize.mb` | {{value}} MB | {{value}} MB | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.listTitle` | Tất cả khóa học | All courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.searchLabel` | Tìm khóa học | Search courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.searchPlaceholder` | Tìm khóa học | Search courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.statusFilterLabel` | Lọc theo trạng thái | Filter by status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.statusAll` | Tất cả trạng thái | All statuses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.statusActive` | Đang dạy | Teaching | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.statusInactive` | Đã đóng | Closed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.create` | Tạo khóa học mới | Create course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.documentsReady` | {{ready}}/{{total}} tài liệu sẵn sàng | {{ready}}/{{total}} documents ready | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.cases_one` | {{count}} case | {{count}} case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.cases_other` | {{count}} case | {{count}} cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.noCases` | Chưa có case | No cases yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.note.failedFiles` | {{count}} tệp lỗi xử lý | {{count}} file failed indexing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.note.processingFiles` | {{count}} tệp đang xử lý | {{count}} file processing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.note.reviewedCases` | {{count}} case chờ phê duyệt | {{count}} case awaiting approval | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.note.draftCases` | {{count}} bản nháp chờ rà soát | {{count}} draft awaiting review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.archiveAction` | Lưu trữ khóa học {{name}} | Archive course {{name}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.resultLeading` | Hiển thị | Showing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.resultTrailing` | trên {{count}} khóa học | of {{count}} courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.pageSizeLabel` | Số khóa học mỗi trang | Courses per page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.paginationNav` | Phân trang danh sách khóa học | Course list pagination | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.previousPage` | Trang trước | Previous page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.nextPage` | Trang sau | Next page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.pageN` | Trang {{page}} | Page {{page}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.title` | Chi tiết khóa học | Course details | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.open` | Mở khóa học | Open course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.close` | Đóng chi tiết khóa học | Close course details | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.statDocuments` | Tài liệu | Documents | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.statCases` | Case Study | Case Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.attention` | Cần xử lý | Needs attention | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.failedFile` | Xử lý tệp chưa thành công | Indexing failed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.pendingFile` | Đang chờ đọc tài liệu | Waiting for indexing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.processingFile` | Đang đọc tài liệu | Indexing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.draftCase` | Bản nháp AI chờ rà soát | AI draft awaiting review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.reviewedCase` | Đã rà soát, chờ phê duyệt | Reviewed, awaiting approval | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.view` | Xem | View | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.openMaterials` | Mở tài liệu môn học | Open course materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.about` | Về khóa học | About the course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.noDescription` | Khóa học chưa có mô tả. | This course has no description yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.info` | Thông tin khóa học | Course information | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.infoCode` | Mã học phần: {{code}} | Course code: {{code}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.infoStatusActive` | Trạng thái: Đang mở cho sinh viên | Status: open to students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.infoStatusInactive` | Trạng thái: Đã đóng với sinh viên | Status: closed to students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.infoLecturer` | Giảng viên phụ trách: {{name}} | Lecturer in charge: {{name}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.goTo` | Đi tới | Go to | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.materials` | Tài liệu môn học | Course materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.materialsSummary` | {{total}} tệp · {{ready}} sẵn sàng, {{failed}} lỗi | {{total}} files · {{ready}} ready, {{failed}} failed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.cases` | Case Study | Case Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.details.casesSummary` | {{total}} case · {{published}} xuất bản, {{drafts}} nháp | {{total}} cases · {{published}} published, {{drafts}} drafts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.createDialog.title` | Khởi tạo khóa học mới | Create a new course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.createDialog.description` | Nhập thông tin cơ bản. Bạn có thể tải tài liệu môn học sau khi tạo. | Enter the basic information. You can upload course materials after creating it. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.createDialog.name` | Tên khóa học / Học phần * | Course / module name * | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.createDialog.namePlaceholder` | Ví dụ: CS301 - Kỹ thuật phần mềm & Kiến trúc hệ thống | e.g. CS301 - Software Engineering & System Architecture | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.createDialog.code` | Mã môn học * | Course code * | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.createDialog.codePlaceholder` | CS301 | CS301 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.createDialog.about` | Mô tả khóa học | Course description | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.createDialog.aboutPlaceholder` | Mục tiêu môn học, yêu cầu kiến thức nền tảng | Learning goals, prerequisite knowledge... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.createDialog.submit` | Tạo khóa học | Create course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.createDialog.nameRequired` | Tên khóa học cần ít nhất 2 ký tự. | The course name needs at least 2 characters. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.createDialog.codeRequired` | Nhập mã môn học. | Enter the course code. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.createDialog.failed` | Không tạo được khóa học. Vui lòng thử lại. | The course could not be created. Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.archiveDialog.title` | Lưu trữ khóa học này? | Archive this course? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.archiveDialog.summary` | {{code}} · {{name}} | {{code}} · {{name}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.archiveDialog.summaryCounts` | {{code}} · {{name}} · {{documents}} tài liệu · {{cases}} case | {{code}} · {{name}} · {{documents}} documents · {{cases}} cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.archiveDialog.confirm` | Lưu trữ khóa học | Archive course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.archiveDialog.pending` | Đang lưu trữ | Archiving… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.archiveDialog.failed` | Không lưu trữ được khóa học. Vui lòng thử lại. | The course could not be archived. Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.archiveDialog.successTitle` | Đã lưu trữ khóa học | Course archived | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.courses.archiveDialog.closeToast` | Đóng thông báo | Close notification | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.back` | Quay lại danh sách khóa học | Back to courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.breadcrumbLabel` | Đường dẫn | Breadcrumb | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.breadcrumbCourses` | Khóa học | Courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.statDocuments` | Tài liệu môn học | Course materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.statDocumentsValue` | {{count}} tệp | {{count}} files | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.statCases` | Case Study | Case Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.statCasesValue` | {{count}} case | {{count}} cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.about` | Giới thiệu khóa học | About the course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.indexing` | Xử lý tài liệu học phần | Material indexing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.formats` | Định dạng hỗ trợ | Supported formats | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.maxSize` | Dung lượng tối đa | Maximum size | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.maxSizeValue` | 50 MB mỗi tệp | 50 MB per file | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.indexStatus` | Trạng thái xử lý tài liệu | Indexing status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.indexStatusValue` | {{ready}} / {{total}} tài liệu đã sẵn sàng cho AI | {{ready}} / {{total}} documents ready for AI | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.sectionTitle` | Tài liệu môn học ({{count}}) | Course materials ({{count}}) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.uploadSection` | Tải lên giáo trình và tài liệu môn học | Upload materials for AI indexing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.formatsChip` | PDF · DOCX | PDF · DOCX | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.collapse` | Thu gọn | Collapse | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.expand` | Mở rộng | Expand | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.pipeline` | Quy trình xử lý | Processing pipeline | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.step1` | Tải tệp lên | Upload file | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.step1Hint` | PDF/DOCX | PDF/DOCX | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.step2` | Tách đoạn nội dung nguồn | Split into chunks | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.step3` | Chuẩn bị nguồn trích dẫn | Embed & index | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.stepAuto` | Tự động | Automatic | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.step4` | Sẵn sàng cho AI trích dẫn | Ready for AI citation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.step4Hint` | Khi sinh case | On case generation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.newUpload` | Tải tài liệu mới | Upload new material | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.dropTitle` | Kéo thả tài liệu vào đây hoặc nhấn để chọn tệp | Drag materials here or click to choose files | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.dropHint` | Thả PDF hoặc DOCX tại đây. Không thể gửi tệp trên 50 MB. | Drop a PDF or DOCX here. Files over 50 MB cannot be uploaded. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.choose` | Chọn tài liệu | Choose files | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.casesSection` | Case Study ({{count}}) | Case Study ({{count}}) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.casesChip` | {{count}} case | {{count}} cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.uploadedTitle` | Tài liệu đã tải lên ({{count}}) | Uploaded materials ({{count}}) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.indexedSummary` | {{ready}}/{{total}} tài liệu sẵn sàng | {{ready}}/{{total}} indexed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.chunks` | {{count}} đoạn nội dung nguồn | {{count}} chunks | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.statusDone` | Sẵn sàng | Ready | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.statusPending` | Đang chờ | Pending | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.statusProcessing` | Đang xử lý | Processing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.statusFailed` | Xử lý lỗi | Processing failed | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.openSources` | Xem đoạn trích từ {{name}} | View source excerpts from {{name}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-11 | PO-BATCH-2026-12-11 (PR #125) |
| `g2.materials.delete` | Xóa {{name}} | Delete {{name}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.noMaterials` | Chưa có tài liệu nào. Tải tài liệu lên để AI có nguồn khi sinh case. | No materials yet. Upload materials so the AI has sources when generating cases. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.loadError` | Không tải được thông tin khóa học | Could not load the course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.uploadDialog.title` | Tải tài liệu môn học | Upload course materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.uploadDialog.description` | Tài liệu được đọc và tách thành các đoạn nội dung nguồn để đối chiếu khi tạo tình huống học tập. | Materials are split into chunks and indexed so the AI can use them as sources when generating cases. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.uploadDialog.dropTitle` | Kéo thả tệp vào đây hoặc chọn tệp từ máy | Drag files here or choose files from your computer | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.uploadDialog.dropHint` | PDF hoặc DOCX · Tệp trên 50 MB sẽ không được gửi. | PDF or DOCX · Files over 50 MB will not be sent. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.uploadDialog.ready` | {{size}} · Sẵn sàng tải lên | {{size}} · Ready to upload | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.uploadDialog.uploading` | {{size}} · Đang tải lên {{percent}}% | {{size}} · Uploading {{percent}}% | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.uploadDialog.uploaded` | {{size}} · Đã tải lên | {{size}} · Uploaded | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.uploadDialog.invalidType` | Chỉ hỗ trợ tệp PDF và DOCX | Only PDF and DOCX files are supported | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.uploadDialog.tooLarge` | Không thể gửi tệp trên 50 MB. Hãy giảm dung lượng hoặc chia nhỏ tệp. | Files over 50 MB cannot be sent. Compress or split this file. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.uploadDialog.failed` | Tải lên thất bại do lỗi kết nối | Upload failed due to connection error | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.uploadDialog.remove` | Bỏ {{name}} khỏi danh sách | Remove {{name}} from the list | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.uploadDialog.submit_one` | Tải lên {{count}} tệp | Upload {{count}} file | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.uploadDialog.submit_other` | Tải lên {{count}} tệp | Upload {{count}} files | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.deleteDialog.title` | Xóa tài liệu này? | Delete this material? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.deleteDialog.message` | Lưu ý quan trọng: Tệp và toàn bộ đoạn nội dung nguồn đã trích xuất sẽ bị xóa vĩnh viễn và không dùng cho các Case Study mới. Thao tác này không thể hoàn tác. | The file and its indexed chunks will be deleted permanently. The AI will not use this material for new cases. This cannot be undone. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.deleteDialog.summary` | {{name}} · {{count}} đoạn nội dung nguồn | {{name}} · {{count}} chunks | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.deleteDialog.confirm` | Xóa vĩnh viễn | Delete permanently | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.deleteDialog.failed` | Không xóa được tài liệu. Vui lòng thử lại. | The material could not be deleted. Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.caseStatus.DRAFT` | Bản nháp | Draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.caseStatus.REVIEWED` | Đã rà soát | Reviewed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.caseStatus.APPROVED` | Đã phê duyệt | Approved | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.materials.caseStatus.PUBLISHED` | Đã xuất bản | Published | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.chunksCard` | Đoạn nội dung nguồn | Chunks | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.chunksHint` | Sẵn sàng để AI trích dẫn | Ready for AI citation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.chunksHintNotReady` | Chưa sẵn sàng để AI trích dẫn | Not ready for AI citation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.sizeCard` | Dung lượng | Size | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.sizeHint` | {{type}} · giới hạn 50 MB mỗi tệp | {{type}} · 50 MB limit per file | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.chunksTitle` | Nội dung đã trích xuất từ tài liệu | Indexed chunks | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.chunksSubtitle` | Nguồn AI dùng để trích dẫn khi sinh case | Sources the AI cites when generating cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.chunksUnavailable` | Chưa có đoạn nội dung nguồn | Chunk contents are not available yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.chunksUnavailableHint` | Chưa thể hiển thị danh sách đoạn nội dung nguồn của tài liệu này. | The system does not provide the chunk list of a material yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.notIndexed` | Tài liệu chưa xử lý xong | This material is not indexed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.notIndexedHint` | Quá trình đọc tài liệu chưa hoàn tất nên chưa có đoạn nội dung nguồn. | Indexing has not completed, so the AI has no chunks from it. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.otherTitle` | Tài liệu khác trong khóa ({{count}}) | Other materials in the course ({{count}}) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.noOther` | Khóa học chưa có tài liệu khác. | The course has no other materials. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.info` | Thông tin tài liệu | Material information | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.file` | Tệp | File | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.course` | Khóa học | Course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.uploadedAt` | Tải lên | Uploaded | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.statusDone` | Hoàn tất | Completed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.statusPending` | Đang chờ | Pending | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.statusProcessing` | Đang xử lý | Processing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.statusFailed` | Thất bại | Failed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.howAi` | Cách AI dùng nguồn | How the AI uses sources | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.howAiText` | Mỗi tình huống AI sinh ra phải trích dẫn đoạn nguồn tương ứng. Giảng viên kiểm tra trích dẫn trước khi phê duyệt case. | Every AI-generated case must cite its source chunks. Lecturers check the citations before approving a case. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.aiDraft` | AI Draft | AI Draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g2.sources.loadError` | Không tải được thông tin tài liệu | Could not load the material | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.status.DRAFT` | Bản nháp | Draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.status.REVIEWED` | Đã rà soát | Reviewed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.status.APPROVED` | Đã phê duyệt | Approved | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.status.PUBLISHED` | Đã xuất bản | Published | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.mode.BRANCHING_STUDY` | Branching Study | Branching Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.mode.REVIEW_STUDY` | Review Study | Review Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.mode.shortBranching` | Branching | Branching | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.mode.shortReview` | Review | Review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.aiDraft` | AI Draft | AI Draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.modePanel` | Chế độ học theo case | Learning mode by case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.recent` | Case cập nhật gần đây | Recently updated cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.recentEmpty` | Chưa có case nào được cập nhật. | No case has been updated yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.recentMeta` | {{date}} · {{mode}} | {{date}} · {{mode}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.openCase` | Mở {{title}} | Open {{title}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.allCourses` | Mọi khóa học | All courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.courseFilter` | Lọc theo khóa học | Filter by course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.chartLabel` | Số case theo chế độ học | Number of cases by learning mode | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.library` | Kho Case Study | Case Study library | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.search` | Tìm case | Search cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.statusTabs` | Lọc theo trạng thái | Filter by status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.tabAll` | Tất cả · {{count}} | All · {{count}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.tabStatus` | {{label}} · {{count}} | {{label}} · {{count}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.create` | Tạo Case mới bằng AI | Create a new case with AI | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.notice` | AI chỉ sử dụng các tài liệu học phần đã xử lý hoàn tất. | The AI only uses materials that have finished indexing. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.noticeCourse` | {{code}} hiện có {{ready}}/{{total}} tài liệu sẵn sàng làm nguồn biên soạn. | The AI only uses materials that have finished indexing. {{code}} has {{ready}}/{{total}} materials ready. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.noticeCourseFailed` | {{code}} hiện có {{ready}}/{{total}} tài liệu sẵn sàng; {{failed}} tệp lỗi cần tải lại. | The AI only uses materials that have finished indexing. {{code}} has {{ready}}/{{total}} materials ready; {{failed}} failed files need to be uploaded again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.manageMaterials` | Quản lý tài liệu | Manage materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.noTree` | Không dùng cây | No tree | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.updated` | Cập nhật {{date}} | Updated {{date}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.edit` | Chỉnh sửa | Edit | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.view` | Xem | View | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.showing` | Hiển thị | Showing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.pageSize` | Số case mỗi trang | Cases per page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.pagination` | Phân trang | Pagination | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.previous` | Trang trước | Previous page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.next` | Trang sau | Next page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.page` | Trang {{page}} | Page {{page}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.loading` | Đang tải danh sách case | Loading the case list | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.loadError` | Không tải được danh sách case | Could not load the case list | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.emptyDescription` | Tạo case đầu tiên bằng AI Studio từ tài liệu môn học đã lập chỉ mục. | Create your first case in AI Studio from indexed course materials. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.noCoursesTitle` | Chưa có khóa học nào | No courses yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.noCoursesDescription` | Tạo khóa học và tải tài liệu trước khi sinh case. | Create a course and upload materials before generating cases. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.list.goToCourses` | Đến Khóa học | Go to Courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.generation.title` | Đang sinh case nháp | Generating a draft case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.generation.description` | AI đang dựng tình huống từ tài liệu bạn chọn. Quá trình này có thể mất từ vài giây đến vài phút. | The AI is building the situation from the materials you selected. This can take a few seconds to several minutes. | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #134 |
| `g3.generation.stepRetrieve` | Đang truy xuất đoạn liên quan từ {{count}} tài liệu đã chọn | Retrieving relevant excerpts from the selection ({{count}}) | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g3.generation.stepRetrieveNone` | Truy xuất đoạn trích liên quan từ tài liệu nguồn hợp lệ của khóa học | Retrieving relevant excerpts from the course’s valid source materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g3.generation.stepCompose` | Tổng hợp tình huống và các điểm quyết định | Composing the situation and its decision points | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.generation.stepValidate` | Kiểm tra tính hợp lệ của mạch nhánh quyết định và kết cục hành trình | Checking the decision tree structure (no loops, no orphan situations) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.generation.running` | Đang thực hiện | In progress | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.generation.failedTitle` | Sinh case thất bại | Case generation failed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.generation.failedDescription` | AI chưa tạo được cây quyết định hợp lệ. Hãy thử lại hoặc nêu chủ đề cụ thể hơn. | The AI could not produce a valid decision tree. Try again or give a more specific topic. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.generation.failedInsufficientContext` | Tài liệu đã chọn chưa có đủ nội dung liên quan để sinh Case Study. Hãy kiểm tra tài liệu nguồn hoặc nêu chủ đề cụ thể hơn. | Insufficient relevant content was found in the selected materials to generate a Case Study. Check the source materials or refine the topic. | APPROVED | Nguyễn Hoàng Nam | 2026-12-01 | RCV-01-L10N-A (FE-007 DEC-01 A) |
| `g3.generation.failedMaterialNotReady` | Tài liệu nguồn chưa xử lý xong hoặc khóa học đã lưu trữ. Hãy kiểm tra lại tài liệu của khóa học. | Selected source materials are not ready yet or the course is archived. Check the course materials and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-12-01 | RCV-01-L10N-A (FE-007 DEC-01 A) |
| `g3.generation.failedInvalidRequest` | Yêu cầu sinh case không hợp lệ hoặc tài liệu nguồn không thuộc khóa học đã chọn. | The generation request is invalid or the selected materials do not belong to this course. | APPROVED | Nguyễn Hoàng Nam | 2026-12-01 | RCV-01-L10N-A (FE-007 DEC-01 A) |
| `g3.generation.failedTimeout` | Dịch vụ AI phản hồi quá thời gian chờ. Vui lòng thử lại sau. | The AI service timed out while generating the draft. Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-12-01 | RCV-01-L10N-A (FE-007 DEC-01 A) |
| `g3.generation.close` | Đóng thông báo | Dismiss message | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.breadcrumb` | Đường dẫn | Breadcrumb | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.branchingCrumb` | Trình chỉnh sửa | Editor | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.reviewCrumb` | Trình chỉnh sửa Review Study | Review Study editor | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.situation` | Tình huống | Situation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.situationLabel` | Tình huống {{index}} | Situation {{index}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.situationContent` | Nội dung tình huống chi tiết | Detailed situation content | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.options` | Các phương án lựa chọn ({{count}}) | Choices ({{count}}) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.optionsHint` | Mỗi phương án dẫn tới một tình huống tiếp theo và chứa hệ quả tương ứng | Each choice leads to a next situation and carries its own consequence | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g3.editor.option` | Phương án {{index}} | Choice {{index}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.optionLabel` | Tiêu đề nhãn lựa chọn | Choice label | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.nextNode` | Tình huống tiếp theo khi chọn phương án này | Next situation when this choice is picked | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.endsJourney` | Kết thúc hành trình | Ends the journey | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.consequence` | Hệ quả (do giảng viên xác định) | Consequence (set by the lecturer) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.consequenceHint` | Chỉ hiển thị cho sinh viên trong Journey Review, không hiển thị khi đang làm bài. | Shown to students only in Journey Review, never while they are playing the case. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.terminalNode` | Nút kết cục: không có phương án tiếp theo. | Outcome node: no further choices. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.collapsedOption` | Phương án {{index}} · {{text}} → {{next}} | Choice {{index}} · {{text}} → {{next}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.expandOption` | Mở phương án {{index}} | Open choice {{index}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.tree` | Cây quyết định | Decision tree | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.treeNodes` | {{count}} nút | {{count}} nodes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.treeValid` | Hợp lệ · mọi nhánh dẫn tới kết cục | Valid · every branch reaches an outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.treeInvalid` | Cây có {{count}} lỗi cấu trúc | The tree has {{count}} structural errors | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.treeHint` | Chọn một nút để sửa nội dung ở cột trái. | Select a node to edit its content in the left column. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.treeStart` | Bắt đầu | Start | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.treePoint` | Điểm {{index}} | Point {{index}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.treeEnd` | Kết cục | Outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.treeEmpty` | Case chưa có nút nào. | This case has no nodes yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.check` | Kiểm tra cây quyết định | Check decision tree | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.topology` | Cấu trúc: | Topology: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.topologyValue` | {{nodes}} nút · {{situations}} tình huống · {{outcomes}} kết cục | {{nodes}} nodes · {{situations}} situations · {{outcomes}} outcomes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g3.editor.checkResult` | Kiểm tra cây: | Tree check: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.checkErrors` | {{count}} lỗi cấu trúc | {{count}} structural errors | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.issues.noRoot` | Chưa có nút bắt đầu | There is no start node | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.issues.danglingNext` | Phương án trỏ tới nút không tồn tại | A choice points to a node that does not exist | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.issues.cycle` | Cây có vòng lặp | The tree contains a loop | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.issues.orphan` | Có nút không đi tới được từ nút bắt đầu | Some nodes cannot be reached from the start node | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.issues.optionCount` | Nút không phải kết cục cần 2–4 phương án | A non-outcome node needs 2–4 choices | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.issues.noTerminal` | Cây chưa có nút kết cục | The tree has no outcome node | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.reviewContent` | Nội dung Review Study | Review Study content | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.caseTitle` | Tiêu đề case | Case title | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.shortDescription` | Mô tả ngắn | Short description | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.context` | Bối cảnh & số liệu | Context & data | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.problem` | Vấn đề cần phân tích | Problem to analyse | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.info` | Thông tin case | Case information | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.infoMode` | Chế độ: | Mode: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.infoCourse` | Khóa học: | Course: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.infoStatus` | Trạng thái: | Status: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.infoVersion` | Bản lưu: | Version: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.infoVersionValue` | Bản {{version}} | v{{version}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.infoStructure` | Cấu trúc: | Structure: | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.noTreeStructure` | Không dùng cây quyết định | No decision tree | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.studentSubmits` | Sinh viên sẽ nộp | Students will submit | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.submitAnalysis` | 1. Phân tích tình huống (không bắt buộc) | 1. Situation analysis (optional) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.submitSolution` | 2. Phương án giải pháp (bắt buộc) | 2. Proposed solution (required) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.submitReasoning` | 3. Lập luận căn cứ trên số liệu (bắt buộc) | 3. Reasoning based on the data (required) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.submitNote` | Mỗi sinh viên nộp một lần. Bạn phản hồi bằng nhận xét, không chấm điểm. | Each student submits once. You respond with feedback, not a grade. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.readOnly` | Case đã phê duyệt hoặc đã xuất bản không chỉnh sửa trực tiếp được. | An approved or published case cannot be edited directly. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.loading` | Đang tải case | Loading the case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.loadError` | Không tải được case | Could not load the case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.saveError` | Không lưu được thay đổi | Could not save the changes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.editor.statusError` | Không đổi được trạng thái case | Could not change the case status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.governance.label` | Tiến trình duyệt case | Case review progress | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.governance.markReviewed` | Lưu & đánh dấu đã rà soát | Save & mark as reviewed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.governance.saveChanges` | Lưu thay đổi | Save changes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.governance.revertDraft` | Trả về bản nháp | Return to draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.governance.approve` | Phê duyệt | Approve | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.governance.publish` | Xuất bản | Publish | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.governance.publishToStudents` | Xuất bản cho sinh viên | Publish to students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.governance.copyLink` | Sao chép đường dẫn | Copy link | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.governance.copied` | Đã sao chép đường dẫn cho sinh viên | Student link copied | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.governance.copyFailed` | Không sao chép được đường dẫn | Could not copy the link | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.governance.saving` | Đang lưu | Saving… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.publish.title` | Xuất bản Case Study | Publish Case Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.publish.description` | Sau khi xuất bản, sinh viên trong khóa {{course}} có thể mở và làm case này. | Once published, students in {{course}} can open and play this case. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.publish.meta` | {{course}} · {{mode}} · {{points}} điểm quyết định · {{outcomes}} kết cục | {{course}} · {{mode}} · {{points}} decision points · {{outcomes}} outcomes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.publish.metaReview` | {{course}} · {{mode}} | {{course}} · {{mode}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.publish.checkTree` | Cây quyết định hợp lệ, mọi nhánh đều dẫn tới kết cục | The decision tree is valid and every branch reaches an outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.publish.checkConsequences` | Mọi phương án đều có hệ quả | Every choice has a consequence | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g3.publish.checkReviewText` | Đã có bối cảnh và vấn đề cần phân tích | Context and the problem to analyse are filled in | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.publish.checkApproved` | Đã rà soát và phê duyệt | Reviewed and approved | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.publish.warning` | Sau khi xuất bản, nội dung case không chỉnh sửa được. | After publishing, the case content can no longer be edited. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.publish.cancel` | Hủy bỏ | Cancel | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.publish.confirm` | Xác nhận xuất bản | Confirm publishing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.publish.close` | Đóng | Close | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.title` | AI Studio | AI Studio | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.crumbStep` | Bước {{step}}/3 · {{label}} | Step {{step}}/3 · {{label}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.step1` | Khóa học & chế độ học | Course & learning mode | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.step2` | Chủ đề & tài liệu nguồn | Topic & source materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.step3` | Xem lại & sinh bản nháp | Review & generate draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.intro` | Khởi tạo kịch bản tình huống học thuật đa nhánh từ tài liệu môn học chỉ qua 3 bước. | Create a branching academic scenario from course materials in just 3 steps. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.course` | Khóa học | Course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.coursePlaceholder` | Chọn khóa học | Select a course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.modeLabel` | Chọn chế độ học tập | Choose a learning mode | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.modeBranching` | Branching Study: Sinh viên đưa ra lựa chọn qua chuỗi điểm quyết định, hệ quả chỉ được mở khi xem lại tại Journey Review. | Branching Study · Decision tree — Students keep making choices and consequences stay hidden until the outcome. Recommended for incident scenarios. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g3.studio.modeReview` | Review Study: Sinh viên phân tích bối cảnh, số liệu và đề xuất giải pháp kèm lập luận trong một bài nộp hoàn chỉnh. | Review Study · In-depth analysis — A simpler format: context, data and a problem to analyse. No decision tree needed. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.modeManual` | Tạo thủ công từ đầu: Giảng viên trực tiếp biên soạn toàn bộ bối cảnh và câu hỏi phân tích cho Review Study. | Create manually from scratch — No AI; the lecturer writes the whole situation. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.modeUnavailable` | Hệ thống hiện chỉ sinh được case Branching Study. | The system can currently only generate Branching Study cases. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.topic` | Chủ đề tình huống | Situation topic | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.topicPlaceholder` | Nhập chủ đề hoặc bối cảnh tình huống muốn AI sinh | Enter the topic or context you want the AI to generate… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.materials` | Chọn tài liệu nguồn để AI trích xuất bối cảnh | Select source materials for the AI to draw context from | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.materialsSelected` | {{count}} tài liệu đã chọn | {{count}} materials selected | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.materialNotReady` | Đang xử lý · chưa thể chọn | Processing · cannot be selected yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.materialFailed` | Lỗi đọc tệp · chưa thể chọn | Indexing failed · cannot be selected | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.materialNoChunks` | Chưa có nội dung nguồn · chưa thể chọn | No chunks indexed · cannot be selected | APPROVED | Nguyễn Hoàng Nam | 2026-12-01 | RCV-01-L10N-A (FE-007 DEC-01 A) |
| `g3.studio.materialsNeedReady` | Cần chọn ít nhất 1 tài liệu đã xử lý xong và có đoạn nội dung nguồn để sinh tình huống. | Select at least 1 processed material with indexed chunks before generating a Case Study. | APPROVED | Nguyễn Hoàng Nam | 2026-12-01 | RCV-01-L10N-A (FE-007 DEC-01 A) |
| `g3.studio.materialsEmpty` | Khóa học này chưa có tài liệu nào. | This course has no materials yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.materialsError` | Không tải được tài liệu của khóa học | Could not load the course materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.note` | Hướng dẫn: Không cố định số điểm quyết định, AI sẽ phác thảo tự nhiên theo diễn biến tình huống từ học liệu. | Note: The number of decision points is not fixed; the AI outlines them naturally as the situation unfolds. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.steps` | Các bước khởi tạo | Setup steps | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.config` | Cấu hình sinh case | Generation settings | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.configCourse` | Khóa học | Course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.configMode` | Chế độ học | Learning mode | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.configTopic` | Chủ đề | Topic | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.configMaterials` | Tài liệu nguồn | Source materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.notEntered` | Chưa nhập | Not entered | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.notSelected` | Chưa chọn | Not selected | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.aiDraftNote` | Bản nháp AI luôn ở trạng thái Bản nháp và cần giảng viên rà soát, phê duyệt trước khi xuất bản. | An AI draft always starts as a Draft and must be reviewed and approved by a lecturer before publishing. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.confirmTitle` | Xác nhận thông số khởi tạo kịch bản | Confirm the scenario settings | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.materialsSummary` | {{count}} tài liệu · {{names}} | {{count}} materials · {{names}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.noMaterials` | Không chọn | None selected | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.after` | Sau khi bấm tạo | After you generate | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.after1` | AI đối chiếu các đoạn nội dung nguồn liên quan từ tài liệu học phần đã chọn | The AI retrieves relevant excerpts from your selected, indexed source materials (required) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g3.studio.after2` | Tổng hợp tình huống và các điểm quyết định | It composes the situation and its decision points | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.after3` | Kiểm tra mạch nhánh quyết định hợp lệ và đầy đủ kết cục | It checks the tree structure: no loops, no orphan situations | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.after4` | Mở trình chỉnh sửa ở trạng thái Bản nháp để rà soát | The editor opens as a Draft for you to review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.footer1` | Bước 1 trên 3: Khóa học và chế độ | Step 1 of 3: Course and mode | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.footer2` | Bước 2 trên 3: Chủ đề và tài liệu | Step 2 of 3: Topic and materials | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.footer3` | Bước 3 trên 3: Xác nhận cấu hình | Step 3 of 3: Confirm settings | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.cancel` | Hủy | Cancel | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.previous` | Quay lại | Back | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.next` | Tiếp tục | Continue | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.generate` | Sinh bản nháp | Generate draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.loading` | Đang tải khóa học | Loading courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.studio.loadError` | Không tải được danh sách khóa học | Could not load the course list | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.title` | Rubric đánh giá chất lượng Case Study | Case quality research rubric | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.crumb` | Rubric nghiên cứu | Research rubric | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.average` | Điểm trung bình | Average score | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.averageValue` | / 5 | / 5 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.averageFrom` | từ 3 tiêu chí | from 3 criteria | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.averageNone` | Chưa chấm | Not rated | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.form` | Đánh giá chất lượng tình huống | Case quality evaluation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.formHint` | Thang 1–5 cho mỗi tiêu chí. Đây là đánh giá chất lượng case phục vụ nghiên cứu, không phải điểm của sinh viên. | A 1–5 scale for each criterion. This rates the quality of the case for research, not a student's grade. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.realism` | 1. Tính thực tế | 1. Realism | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.realismHint` | Mức độ sát với các tình huống khủng hoảng thực tế tại doanh nghiệp | How closely it matches real crisis situations in businesses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.difficulty` | 2. Độ khó | 2. Difficulty | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.difficultyHint` | Mức độ phức tạp của bài toán và đòi hỏi tư duy phân tích cao | How complex the problem is and how much analytical thinking it demands | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.fit` | 3. Phù hợp môn | 3. Course fit | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.fitHint` | Độ gắn kết với mục tiêu chuẩn đầu ra (CLO) của học phần | How well it matches the course learning outcomes (CLOs) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.score` | {{score}}/5 | {{score}}/5 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.scoreNone` | –/5 | –/5 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.scoreLabel` | {{criterion}}: {{value}} điểm | {{criterion}}: {{value}} points | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.note` | Ghi chú (không bắt buộc) | Note (optional) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.notePlaceholder` | Ghi chú điểm cần hoàn thiện thêm cho tình huống | What to adjust in the next version… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.noteCount` | {{count}}/1000 ký tự | {{count}}/1000 characters | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.save` | Lưu phiếu đánh giá | Save evaluation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.saveUnavailable` | Chưa thể lưu phiếu đánh giá lúc này. Vui lòng thử lại sau. | The system has no API to save rubric evaluations yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.saved` | Phiếu đánh giá đã lưu ({{count}}) | Saved evaluations ({{count}}) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.savedEmpty` | Chưa có phiếu đánh giá nào được lưu. | No evaluation has been saved yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.pickTitle` | Chọn case để đánh giá | Choose a case to evaluate | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.pickDescription` | Mở Rubric từ một Case Study trong danh sách. | Open the rubric from a case in the Case Study library. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g3.rubric.meta` | {{code}} · {{course}} | {{code}} · {{course}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.common.unknownValue` | — | — | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.common.all` | Tất cả | All | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.common.branching` | Branching | Branching | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.common.review` | Review | Review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.calendar.previousMonth` | Tháng trước | Previous month | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.calendar.nextMonth` | Tháng sau | Next month | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.calendar.weekdays.0` | CN | Sun | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.calendar.weekdays.1` | T2 | Mon | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.calendar.weekdays.2` | T3 | Tue | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.calendar.weekdays.3` | T4 | Wed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.calendar.weekdays.4` | T5 | Thu | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.calendar.weekdays.5` | T6 | Fri | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.calendar.weekdays.6` | T7 | Sat | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.calendar.monthTitle` | Tháng {{month}}, {{year}} | {{month}}/{{year}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.calendar.monthShort` | Th{{month}} | M{{month}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.todo.drafts_one` | {{count}} bản nháp chờ rà soát | {{count}} draft to review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.todo.drafts_other` | {{count}} bản nháp chờ rà soát | {{count}} drafts to review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.todo.reviewDrafts_one` | Rà soát {{count}} case bản nháp | Review {{count}} draft case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.todo.reviewDrafts_other` | Rà soát {{count}} case bản nháp | Review {{count}} draft cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.todo.reviewed_one` | {{count}} case chờ phê duyệt | {{count}} case awaiting approval | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.todo.reviewed_other` | {{count}} case chờ phê duyệt | {{count}} cases awaiting approval | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.todo.meta` | Case Study · {{code}} | Case Study · {{code}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.todo.materialFailed` | Tệp tài liệu lỗi · {{code}} | Indexing failed · {{code}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.todo.metaCode` | {{code}} · Case Study | {{code}} · Case Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.loadError` | Không tải được dữ liệu Dashboard | Could not load the dashboard | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.calendarLabel` | Lịch hạn nộp | Deadline calendar | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.metrics.courses` | Khóa học phụ trách | Courses you teach | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.metrics.published` | Case đã xuất bản | Published cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.metrics.pending` | Bài nộp chờ bạn phản hồi | Submissions to review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.modeFilter` | Lọc theo chế độ học | Filter by learning mode | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.view` | Chế độ xem lịch | Calendar view | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.viewMonth` | Tháng | Month | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.courseFilter` | Lọc theo khóa học | Filter by course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.filter` | Lọc | Filter | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.createCase` | Tạo Case mới | New case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.todoTitle` | Việc cần làm | To do | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.dashboard.todoEmpty` | Không có case nào đang chờ bạn rà soát. | No case is waiting for your review. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.detail.unavailableTitle` | Chưa thể hiển thị bài nộp | This submission cannot be shown | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.detail.unavailableDescription` | Kiểm tra đường dẫn hoặc quay lại hàng đợi để chọn bài nộp bạn có quyền xem. | Check the link or return to the queue to select a submission you can access. | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g4.detail.backToQueue` | Về hàng đợi phản hồi | Back to the feedback queue | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.loadError` | Không tải được hồ sơ tài khoản | Could not load your profile | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.accountLabel` | Thông tin tài khoản | Account information | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.roles.lecturer` | Giảng viên | Lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.roles.student` | Sinh viên | Student | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.roles.admin` | Quản trị viên | Administrator | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.joinedOn` | Tham gia {{date}} | Joined {{date}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.studentMeta` | {{role}}, tham gia {{date}} | {{role}} • Joined {{date}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.teaching` | Khóa học phụ trách | Courses you teach | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.teachingCount_one` | {{count}} khóa đang dạy | {{count}} active course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.teachingCount_other` | {{count}} khóa đang dạy | {{count}} active courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.teachingTitle` | Khóa học phụ trách | Courses you teach | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.coursesError` | Không tải được khóa học | Could not load courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.noCourses` | Bạn chưa phụ trách khóa học nào. | You do not teach any course yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.email` | Email | Email | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.role` | Vai trò | Role | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.joined` | Ngày tham gia | Joined on | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.courseActive` | Đang dạy | Active | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.courseInactive` | Ngừng dạy | Inactive | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.caseCount_one` | {{count}} case | {{count}} case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.caseCount_other` | {{count}} case | {{count}} cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.noCases` | Chưa có case | No cases yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.materialsReady` | {{percent}}% tài liệu sẵn sàng | {{percent}}% of materials ready | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.noMaterials` | Chưa có tài liệu | No materials yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.completionTitle` | Tỷ lệ hoàn thành case | Case completion rate | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.activityTitle` | Hoạt động | Activity | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.courseProgressTitle` | Tiến độ theo khóa học | Progress by course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.chartNoData` | Chưa có dữ liệu | No data yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.todoTitle` | Việc cần làm | To do | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.recentTitle` | Bài nộp gần đây | Recent submissions | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.recentUnavailable` | Chưa có dữ liệu bài nộp: hệ thống chưa cung cấp danh sách bài làm cho giảng viên. | No submission data: the system does not provide student work to lecturers yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.progressTitle` | Tiến độ học tập | Learning progress | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.progressUnavailable` | Chưa có dữ liệu tiến độ học tập. | No learning progress data yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.studentTodoUnavailable` | Chưa có việc cần làm. | Nothing to do yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.myCoursesTitle` | Khóa học của tôi | My courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.myCoursesUnavailable` | Hệ thống chưa cung cấp danh sách khóa học của sinh viên. | The system does not provide the student's course list yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.editProfile` | Chỉnh sửa hồ sơ | Edit Profile | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.editProfileTitle` | Cập nhật hồ sơ tài khoản | Update Account Profile | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.editProfileDesc` | Xem và cập nhật thông tin cá nhân cùng tùy chọn ngôn ngữ giao diện. | View and update personal details and UI language preference. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.fullName` | Họ và tên | Full name | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.fullNamePlaceholder` | Nhập họ và tên | Enter your full name... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.fullNameRequired` | Họ và tên không được để trống. | Full name cannot be empty. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.emailImmutable` | Email tài khoản cố định, không thể thay đổi. | Account email is fixed and cannot be changed. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.language` | Ngôn ngữ giao diện | Interface language | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.languageDesc` | Lựa chọn ngôn ngữ hiển thị trên toàn bộ hệ thống. | Select system-wide display language. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.languageVi` | Tiếng Việt | Tiếng Việt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.languageEn` | English | English | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.saveChanges` | Lưu thay đổi | Save changes | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.saving` | Đang lưu | Saving... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.saveSuccess` | Cập nhật hồ sơ thành công. | Profile updated successfully. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.saveError` | Không thể cập nhật hồ sơ, vui lòng thử lại. | Failed to update profile, please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g4.profile.cancel` | Hủy | Cancel | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.loading` | Đang tải dữ liệu | Loading data | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.cancel` | Hủy bỏ | Cancel | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.close` | Đóng | Close | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.expand` | Mở rộng: {{title}} | Expand: {{title}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.collapse` | Thu gọn: {{title}} | Collapse: {{title}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.showMore` | Xem thêm | Show more | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.showLess` | Thu gọn | Show less | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.course` | Học phần | Course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.grading` | Chấm điểm | Grading | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.notGraded` | Không chấm điểm | Not graded | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.modeBranching` | Branching Study | Branching Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.modeReview` | Review Study | Review Study | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.aiAssisted` | AI hỗ trợ | AI-assisted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.attemptN` | Lần làm thứ {{n}} | Attempt #{{n}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.attemptRun` | Lần làm thứ {{n}} | Attempt #{{n}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.decisionPoint` | Điểm quyết định {{n}} | Decision point {{n}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.stepsCount` | {{count}} bước | {{count}} steps | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.charCount` | {{count}} / {{max}} ký tự | {{count}} / {{max}} characters | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.inProgress` | Đang thực hiện | In progress | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.completed` | Đã hoàn thành | Completed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.submitted` | Đã nộp | Submitted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.newAttempt` | Bắt đầu lượt làm mới | Start a new attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.caseCard` | Tình huống | Situation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.consequenceInReview` | Hệ quả chi tiết xem trong Journey Review | Detailed consequences are shown in Journey Review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.common.phase.experience` | Trải nghiệm kịch bản | Play the scenario | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.phase.review` | Xem lại & giải trình lập luận | Review & explain your reasoning | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.phase.reflection` | Phản tư tổng kết | Final reflection | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.phaseStatus.done` | Hoàn thành | Done | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.phaseStatus.waiting` | Đang chờ | Waiting | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.phaseStatus.locked` | Chưa mở | Locked | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.caseForbiddenTitle` | Tình huống chưa được mở | This situation is not open yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.caseForbiddenDescription` | Tình huống này chưa được giảng viên xuất bản nên bạn chưa thể truy cập. | The lecturer has not published this situation, so you cannot access it yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.caseNotFoundTitle` | Không tìm thấy tình huống | Situation not found | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.common.caseNotFoundDescription` | Tình huống hoặc lượt làm không tồn tại, hoặc không thuộc về bạn. | The situation or attempt does not exist, or it does not belong to you. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.open` | Đang mở | Open | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.attemptsDone` | Đã thực hiện | Attempted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.attemptsCount` | {{count}} lần | {{count}} times | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.contextTitle` | Mô tả bối cảnh tình huống | Situation context | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.courseInfo` | Thông tin học phần | Course information | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.learningMode` | Chế độ học | Learning mode | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.learningModeValue` | Branching Study: Đi liên tục qua các điểm quyết định, hệ quả được mở tại Journey Review. | Branching Study — move through the decision points in one run; consequences are revealed in Journey Review. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.historyTitle` | Lịch sử các lần làm bài của bạn ({{count}}) | Your attempt history ({{count}}) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.firstTitle` | Bạn chưa bắt đầu lượt làm nào | You have not started an attempt yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.firstDescription` | Mỗi lần thử là một cơ hội khám phá. Lượt cũ luôn được giữ nguyên. | Every try is a chance to explore. Earlier attempts are always kept as they are. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.startFirst` | Bắt đầu lượt làm | Start an attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.startFailed` | Không thể bắt đầu lượt làm (mã lỗi {{code}}). Vui lòng thử lại. | Could not start the attempt (error code {{code}}). Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.attemptTitle` | Lần làm thứ {{n}} · {{status}} | Attempt #{{n}} · {{status}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.progressTitle` | Tiến độ lượt làm | Attempt progress | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.passed` | Đã đi qua | Passed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.nextPoint` | Điểm quyết định tiếp theo | Next decision point | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.waiting` | Đang chờ | Waiting | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.outcomeReached` | Kết cục hành trình | Journey outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.completedAt` | Hoàn tất {{time}} | Completed {{time}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.startedAt` | Bắt đầu {{time}} | Started {{time}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.viewReview` | Xem Journey Review | View Journey Review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.continueTitle` | Tiếp tục lượt đang làm | Continue your attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.midAttempt` | Bạn đang thực hiện dở lần làm thứ {{n}} | You are in the middle of attempt #{{n}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.midAttemptNote` | Mỗi lần thử là một cơ hội khám phá. Lượt cũ được giữ nguyên. | Every try is a chance to explore. Earlier attempts are kept as they are. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.restart` | Làm lại | Start over | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.continue` | Tiếp tục làm dở | Continue attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.howTitle` | Cách làm case này | How to play this case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.how.decide.title` | Ra quyết định | Make decisions | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.how.decide.body` | Chọn hướng xử lý tại mỗi điểm quyết định. Hệ quả chưa hiện ở bước này. | Choose how to respond at each decision point. Consequences are not shown at this step. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.player.how.review.title` | Journey Review | Journey Review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.how.review.body` | Xem hệ quả của từng lựa chọn và viết lập luận cho quyết định then chốt. | See the consequences of each choice and write your reasoning for the key decisions. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.player.how.reflect.title` | Phản tư | Reflect | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.player.how.reflect.body` | Viết điều bạn rút ra sau hành trình. | Write what you took away from the journey. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.howNote` | Không chấm điểm. Mỗi lượt làm được lưu lại để bạn xem lại hướng đi của mình. | No grading. Every attempt is saved so you can look back at your path. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.noNodeTitle` | Không tải được điểm quyết định | Could not load the decision point | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.noNodeDescription` | Lượt làm không có điểm quyết định hiện tại. Hãy quay lại trang tình huống và thử lại. | This attempt has no current decision point. Go back to the case page and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.situation` | Bối cảnh | Context | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.chooseTitle` | Chọn phương án hành động | Choose a course of action | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.chooseSubtitle` | Lựa chọn của bạn sẽ kích hoạt chuỗi phản ứng tiếp theo | Your choice will set off the next chain of events | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.optionCount` | {{count}} phương án | {{count}} choices | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.optionsHeading` | Phương án | Choices | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.optionN` | Phương án {{key}} | Choice {{key}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.selected` | Đã chọn | Selected | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.commitNote` | Sau khi xác nhận, hành trình sẽ chuyển sang diễn biến tiếp theo. | This decision is final and moves the scenario on to what happens next immediately. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.chooseOption` | Chọn phương án {{key}} | Choose option {{key}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.chooseFailed` | Không ghi nhận được lựa chọn (mã lỗi {{code}}). Vui lòng thử lại. | Could not record your choice (error code {{code}}). Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.pickPrompt` | Chọn một phương án ở danh sách bên trái để xem chi tiết. | Select a choice from the list on the left to see its details. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.outcomeTitle` | Kết thúc hành trình | End of the journey | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.outcomeLabel` | Kết cục hành trình | Journey outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.decisionCount` | Số điểm quyết định | Decision points | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.attemptLabel` | Lượt làm bài | Attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.pathTitle` | Hướng đi bạn đã chọn | The path you chose | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.outcomeChip` | Kết cục hành trình | Journey outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.ended` | Đã kết thúc | Ended | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.progressCard` | Tiến trình lượt làm | Attempt progress | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.nextStep` | Bước tiếp theo | Next step | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.nextStepBody` | Xem lại hệ quả của từng lựa chọn và viết lập luận cho lần làm thứ {{n}} trước khi chuyển sang bước phản tư. | Required before moving on to reflection and wrapping up attempt #{{n}}: review the consequences of each decision and explain your reasoning. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.toReview` | Chuyển sang Journey Review | Go to Journey Review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.noteTitle` | Ghi chú | Note | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.player.noteBody` | Hệ quả chi tiết của từng lựa chọn chỉ được mở ở bước Journey Review. Lượt làm cũ được giữ nguyên. | The detailed consequences of each choice are only revealed in Journey Review. Earlier attempts are kept as they are. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.newAttempt.title` | Bắt đầu lượt làm mới? | Start a new attempt? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.newAttempt.message` | Lượt làm mới bắt đầu lại từ tình huống đầu tiên để bạn thử một hướng đi khác. Lượt trước được giữ nguyên trong lịch sử, kèm lập luận và bài phản tư của bạn. | A new attempt starts again from the first situation so you can try a different path. The previous attempt stays in your history, with your reasoning and reflection. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.newAttempt.previous` | Lượt {{n}} · {{state}} · {{count}} bước quyết định · {{reflection}} | Attempt {{n}} · {{state}} · {{count}} decision steps · {{reflection}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.newAttempt.stateCompleted` | Đã hoàn thành | Completed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.newAttempt.stateInProgress` | Đang thực hiện | In progress | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.newAttempt.reflected` | Đã nộp bài phản tư | Reflection submitted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.newAttempt.notReflected` | Chưa nộp bài phản tư | No reflection submitted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.newAttempt.confirm` | Bắt đầu lượt {{n}} | Start attempt {{n}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.pageTitle` | Journey Review | Journey Review — Look back at your journey | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.notCompletedTitle` | Lượt làm chưa kết thúc | This attempt has not ended | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.notCompletedDescription` | Journey Review chỉ mở sau khi bạn đi đến kết cục của lượt làm. | Journey Review opens only after you reach the outcome of an attempt. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.backToCase` | Quay lại tình huống | Back to the situation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.mapTitle` | Sơ đồ hành trình quyết định | Decision journey map | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.stepsPassed` | Bước đã đi qua | Steps passed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.reasoningWritten` | Lập luận đã viết | Reasoning written | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.finishedAt` | Hoàn tất | Completed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.outcomeTitle` | Kết cục hành trình | Journey outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.outcomeNote` | Hành trình đã hoàn tất: hệ quả của từng lựa chọn được mở để bạn đối chiếu và viết lập luận. | Pedagogical secrecy is lifted: the real consequences of each decision are now revealed. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.review.toReflection` | Chuyển sang bước phản tư | Go to reflection | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.review.stepsTitle` | Các bước đã đi qua | Steps you passed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.stepLabel` | Bước {{n}} · {{situation}} | Step {{n}} · {{situation}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.chose` | Đã chọn: {{option}} | Chosen: {{option}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.detailsTitle` | Chi tiết các quyết định & hệ quả thực tế | Decision details & real consequences | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.review.hasReasoning` | Đã có lập luận | Reasoning added | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.noReasoning` | Chưa có lập luận | No reasoning yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.outcomePill` | Kết cục | Outcome | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.chosenOption` | Phương án bạn đã chọn | The choice you made | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.otherOptions` | Phương án chưa chọn | Options you did not choose | APPROVED | PO | 2026-12-13 | EBA-58 |
| `g5.review.consequence` | Hệ quả thực tế | Real consequence | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.review.yourReasoning` | Bản lập luận của bạn | Your reasoning | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.reasoningLabel` | Lập luận hồi cứu (căn cứ số liệu & lý thuyết học phần) | Retrospective reasoning (based on data & course theory) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.reasoningPlaceholder` | Vì sao bạn chọn phương án này? Nếu làm lại, bạn sẽ thay đổi điều gì? | Why did you choose this option? If you did it again, what would you change? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.reasoningLength` | Lập luận cần từ {{min}} đến {{max}} ký tự. | Reasoning must be {{min}} to {{max}} characters. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.saveReasoning` | Lưu lập luận | Save reasoning | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.editReasoning` | Chỉnh sửa lập luận | Edit reasoning | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.saveFailed` | Không lưu được lập luận (mã lỗi {{code}}). Vui lòng thử lại. | Could not save your reasoning (error code {{code}}). Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.challengeNote` | Socratic Challenge là tùy chọn. AI đặt câu hỏi về lập luận của bạn và không chấm điểm bài làm. | Socratic Challenge is optional. AI asks questions about your reasoning and does not grade your work. | APPROVED | Nguyễn Hoàng Nam | 2026-12-11 | PO-BATCH-2026-12-11 (PR #125) |
| `g5.review.openChallenge` | Mở Socratic Challenge | Open challenge | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.review.challengeNeedsReasoning` | Lưu lập luận trước khi mở Socratic Challenge. | Save your reasoning before opening the challenge. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.challenge.title` | Socratic Challenge | AI Challenge Support | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 · RCV-05 cập nhật VI |
| `g5.challenge.description` | Vòng 1/2: Trả lời câu hỏi gợi mở để làm rõ lập luận của bạn. Tối đa 2 vòng, không chấm điểm. | Round 1/2 · Answer the challenge questions to clarify your reasoning. Up to 2 rounds, not graded. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.challenge.roundIndicator` | Vòng {{round}}/2 | Round {{round}}/2 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.challenge.roundCompleted` | Đã hoàn thành 2 vòng | Completed 2 rounds | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.challenge.completedBanner` | Phiên Socratic Challenge đã hoàn tất. | The AI challenge session is complete. | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g5.challenge.decisionAt` | Quyết định của bạn tại bước {{n}} | Your decision at step {{n}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.challenge.unavailableTitle` | Socratic Challenge chưa khả dụng | AI challenge is not available | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.challenge.replyLabel` | Luận điểm phản hồi của bạn | Your response | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.challenge.replyPlaceholder` | Trình bày luận điểm bảo vệ quyết định hoặc cơ chế dự phòng bổ sung | Defend your decision or describe an extra fallback mechanism... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.challenge.skip` | Bỏ qua | Skip | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.challenge.send` | Gửi phản hồi vòng {{round}} | Send round {{round}} response | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.challenge.close` | Đóng | Close | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.finish` | Kết thúc bài làm | Finish and exit | APPROVED | Nguyễn Hoàng Nam | 2026-12-14 | PR #134 |
| `g5.reflection.pageTitle` | Phản tư & đúc kết bài học | Reflect & capture the lessons | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.reflection.notCompletedTitle` | Chưa thể viết bài phản tư | You cannot reflect yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.reflection.notCompletedDescription` | Bài phản tư chỉ mở sau khi lượt làm đi đến kết cục. | Reflection opens only after the attempt reaches its outcome. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.reflection.yourReflection` | Bài phản tư của bạn * | Your reflection * | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.reflection.yourReflectionPlain` | Bài phản tư của bạn | Your reflection | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.reflection.hint` | Gợi ý: quyết định nào quan trọng nhất và vì sao? Nếu làm lại bạn sẽ thay đổi điều gì? Kiến thức nào trong học phần giúp bạn? | Hint: which decision mattered most and why? What would you change if you did it again? Which course knowledge helped you? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.placeholder` | Viết bài phản tư của bạn về lượt làm này | Write your reflection on this attempt... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.reflection.required` | Vui lòng viết bài phản tư trước khi nộp. | Please write your reflection before submitting. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.reflection.submitFailed` | Không nộp được bài phản tư (mã lỗi {{code}}). Vui lòng thử lại. | Could not submit your reflection (error code {{code}}). Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.reflection.attemptCard` | Lượt làm bài | Attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.attempt` | Lần làm | Attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.decisions` | Bước quyết định | Decision steps | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.status` | Trạng thái | Status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.awaiting` | Chờ phản tư | Awaiting reflection | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.reflection.progressCard` | Tiến trình | Progress | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.progress.experience` | Trải nghiệm kịch bản · Hoàn thành | Play the scenario · Done | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.progress.reviewDone` | Xem lại & giải trình lập luận · Hoàn thành | Review & explain your reasoning · Done | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.progress.reviewOpen` | Xem lại & giải trình lập luận · Chưa đủ lập luận | Review & explain your reasoning · Not enough reasoning yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.progress.reflecting` | Phản tư tổng kết · Đang thực hiện | Final reflection · In progress | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.backToReview` | Quay lại Journey Review | Back to Journey Review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.barNote` | Bài phản tư không chấm điểm. Sau khi nộp, giảng viên sẽ xem xét và phản hồi. | Reflection is not graded. After you submit, your lecturer will review it and respond. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.reflection.submit` | Nộp bài phản tư | Submit reflection | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.reflection.doneTitle` | Bạn đã hoàn thành trọn vẹn lần làm thứ {{n}}! | You have fully completed attempt #{{n}}! | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.doneBody` | Toàn bộ đường đi, bản lập luận và bài phản tư của bạn đã được ghi nhận. | Your whole path, your reasoning and your reflection have been recorded. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.reflection.viewReview` | Xem lại Journey Review | Review Journey Review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.newAttempt` | Bắt đầu lượt làm mới | Start a new attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.submittedTitle` | Bài phản tư đã nộp | Reflection submitted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.reflection.noScoreTitle` | Không xếp hạng điểm số | No scores or rankings | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reflection.noScoreBody` | Mỗi lần thử nghiệm là một cơ hội khám phá. Bài phản tư không chấm điểm; giảng viên phản hồi bằng nhận xét định tính. | Every try is a chance to explore. Reflection is not graded; your lecturer responds with qualitative feedback. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.history.allTitle` | Chọn một tình huống để xem lịch sử | Choose a situation to see its history | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.allDescription` | Lịch sử lần làm được xem theo từng tình huống. Mở tình huống từ khóa học của bạn. | Attempt history is shown per situation. Open a situation from your courses. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.toCourses` | Khóa học của tôi | My courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.metricAttempts` | Số lần làm | Attempts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.metricSubmitted` | Đã nộp | Submitted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.metricInProgress` | Đang làm | In progress | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.metricSteps` | Bước đã qua | Steps passed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.chartTitle` | Số bước đã đi qua theo lần làm | Steps passed per attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.pathsTitle` | Hướng đi của từng lượt | Path of each attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.atPoint` | Đang ở điểm quyết định {{n}} | At decision point {{n}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.noAttempts` | Bạn chưa có lượt làm nào cho tình huống này. | You have no attempts for this situation yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.listTitle` | Danh sách lần làm | Attempt list | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.search` | Tìm lần làm | Search attempts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.searchPlaceholder` | Tìm lần làm | Search attempts… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.colCompleted` | Hoàn thành | Completed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.colAttempt` | Lần làm | Attempt | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.colStarted` | Bắt đầu | Started | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.colCase` | Tình huống | Situation | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.colMode` | Chế độ | Mode | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.colSteps` | Số bước | Steps | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.colStatus` | Trạng thái | Status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.colActions` | Thao tác | Actions | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.reflectedSub` | Đã nộp bài phản tư | Reflection submitted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.history.awaitingReflection` | Chờ phản tư | Awaiting reflection | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.history.processing` | Đang thực hiện | Processing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.viewJourney` | Xem lại hành trình | Review journey | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.continue` | Tiếp tục làm | Continue | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.resultLeading` | Hiển thị | Showing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.resultTrailing` | trên {{count}} lần làm | of {{count}} attempts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.pageSizeLabel` | Số dòng mỗi trang | Rows per page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.paginationNav` | Phân trang | Pagination | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.previousPage` | Trang trước | Previous page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.nextPage` | Trang sau | Next page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.history.pageN` | Trang {{page}} | Page {{page}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.contextTitle` | Bối cảnh tình huống | Situation context | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.problem` | Vấn đề cần giải quyết | Problem to solve | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.analysis` | Phân tích tình huống (không bắt buộc) | Situation analysis (optional) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.analysisPlaceholder` | Bạn nhận thấy điều gì từ số liệu? | What do you notice in the data? | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.solution` | Phương án giải pháp * | Proposed solution * | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.solutionPlaceholder` | Trình bày phương án hoặc kế hoạch giải quyết vấn đề | Describe your solution or plan for solving the problem... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.reasoning` | Lập luận căn cứ dựa trên số liệu * | Reasoning based on the data * | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.reasoningPlaceholder` | Giải thích bằng số liệu đính kèm và kiến thức học phần | Explain using the attached data and course knowledge... | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.infoTitle` | Thông tin tình huống | Situation information | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.mode` | Chế độ | Mode | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.format` | Hình thức | Format | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.formatValue` | Bài nộp tự luận | Written submission | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.status` | Trạng thái | Status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.submittedBadge` | Đã nộp | Submitted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.submittedNotice` | Bài nộp của bạn đã được ghi nhận và đang chờ giảng viên nhận xét. Chế độ Review Study cho phép nộp một lần duy nhất. | Your submission has been recorded and is awaiting lecturer feedback. Review Study permits exactly one submission per case. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.submittedAt` | Thời gian nộp: {{time}} | Submitted at: {{time}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.submittedAnalysisTitle` | Bài phân tích đã nộp | Submitted analysis | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.submittedSolutionTitle` | Phương án giải pháp đã nộp | Submitted proposed solution | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.submittedReasoningTitle` | Lập luận căn cứ đã nộp | Submitted reasoning | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.emptyAnalysis` | Không có nội dung phân tích | No analysis provided | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.requirementsTitle` | Yêu cầu bài nộp | Submission requirements | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.requirement.solution` | 1. Đề xuất giải pháp cho vấn đề (ít nhất 10 ký tự) | 1. Propose a solution to the problem (at least 10 characters) | APPROVED | Nguyễn Hoàng Nam | 2026-12-11 | PO-BATCH-2026-12-11 (PR #125) |
| `g5.reviewStudy.requirement.reasoning` | 2. Giải thích lập luận dựa trên dữ liệu (ít nhất 10 ký tự) | 2. Explain your reasoning using the data (at least 10 characters) | APPROVED | Nguyễn Hoàng Nam | 2026-12-11 | PO-BATCH-2026-12-11 (PR #125) |
| `g5.reviewStudy.back` | Quay lại | Back | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.finalNote` | Bài nộp là bản cuối, không chỉnh sửa được sau khi nộp. | Your submission is final and cannot be edited after you submit. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.submit` | Nộp bài | Submit | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.submitting` | Đang gửi bài nộp | Submitting… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.submitSuccess` | Bài nộp đã được gửi thành công! | Submission submitted successfully! | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.submitFailed` | Không thể nộp bài: {{error}} | Failed to submit: {{error}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.submitFailedGeneric` | Gửi bài nộp thất bại. Vui lòng thử lại. | Failed to submit. Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.duplicateSubmission` | Bạn đã có bài nộp cho tình huống này. Hệ thống chỉ cho phép nộp 1 lần duy nhất. | You already have a submission for this case. Exactly one submission is allowed. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.submitUnavailable` | Chưa thể gửi bài nộp lúc này. Vui lòng thử lại sau. | Cannot submit yet: the server has no Review Study submission API. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.validation.solutionMin` | Phương án giải pháp phải có ít nhất 10 ký tự. | Proposed solution must contain at least 10 characters. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.reviewStudy.validation.reasoningMin` | Lập luận căn cứ phải có ít nhất 10 ký tự. | Reasoning must contain at least 10 characters. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.feedback.backToWork` | Quay lại bài làm | Back to Workspace | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.desk.emptyTitle` | Chưa có khóa học nào | No courses yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30; re-synced to shipped locale L10N-RECOVERY-2026-11-30 |
| `g5.desk.toCourses` | Khám phá khóa học của tôi | Explore my courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.desk.calendar` | Lịch | Calendar | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.desk.month` | Tháng {{month}}, {{year}} | {{month}}/{{year}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.desk.previousMonth` | Tháng trước | Previous month | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.desk.nextMonth` | Tháng sau | Next month | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.desk.weekdays.0` | CN | Sun | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.desk.weekdays.1` | T2 | Mon | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.desk.weekdays.2` | T3 | Tue | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.desk.weekdays.3` | T4 | Wed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.desk.weekdays.4` | T5 | Thu | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.desk.weekdays.5` | T6 | Fri | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.desk.weekdays.6` | T7 | Sat | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.desk.newCases` | Case mới mở | Newly opened cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.desk.newCasesEmpty` | Chưa có case mới. | No new cases yet. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.courses.listTitle` | Danh sách lớp học phần | Class list | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.courses.join` | Tham gia lớp học | Join a class | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.courses.emptyTitle` | Bạn chưa tham gia lớp học phần nào | You have not joined any class yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.courses.joinTitle` | Tham gia lớp học mới | Join a new class | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.courses.codeLabel` | Mã lớp * | Class code * | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.courses.codePlaceholder` | Ví dụ: SEC7A2 | e.g. SEC7A2 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g5.courses.joinSubmit` | Tham gia lớp | Join class | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.noData.title` | Chưa có dữ liệu | No data yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.noData.description` | Mục này hiển thị khi máy chủ cung cấp dữ liệu quản trị. | This section appears once the server provides admin data. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.attentionTitle` | {{count}} mục cần chú ý | {{count}} items need attention | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.viewDetails` | Xem chi tiết | View details | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.kpi.users` | Người dùng | Users | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.kpi.openCourses` | Khóa học đang mở | Active courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.kpi.publishedCases` | Case đã xuất bản | Published cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.kpi.aiGenerations` | Lượt sinh case AI | AI case generations | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.kpi.aiErrors` | {{count}} lần sinh lỗi | {{count}} failed generations | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.kpi.noAiErrors` | Không có lỗi | No errors | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.activity.title` | Hoạt động học tập theo tuần | Weekly learning activity | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.activity.subtitle` | Lượt làm Branching Study và bài nộp Review Study trên toàn hệ thống | Branching Study attempts and Review Study submissions across the system | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.activity.filter8Weeks` | 8 tuần | 8 weeks | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.activity.branchingAttempts` | Lượt làm bài | Study attempts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.activity.reviewSubmissions` | Bài nộp Review Study | Review submissions | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.usersByRole.title` | Người dùng theo vai trò | Users by role | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.usersByRole.subtitle` | Tài khoản đang hoạt động | Active accounts | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.usersByRole.students` | Sinh viên | Students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.usersByRole.lecturers` | Giảng viên | Lecturers | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.usersByRole.admins` | Quản trị viên | Administrators | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.usersByRole.totalUsers` | {{count}} người dùng | {{count}} users | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.health.title` | Tình trạng hệ thống | System status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.health.updatedAt` | Cập nhật lúc {{time}} | Updated at {{time}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.health.appServer` | Máy chủ ứng dụng | Application server | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.health.aiService` | Dịch vụ AI | AI service | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.health.indexing` | Xử lý tài liệu | Document indexing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.health.indexingProcessing` | {{count}} tệp đang xử lý | {{count}} files processing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.health.database` | Cơ sở dữ liệu | Database | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.health.up` | Ổn định | Stable | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.health.down` | Gián đoạn | Disrupted | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.health.loading` | Đang kiểm tra tình trạng hệ thống | Checking system status… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.health.errorTitle` | Không kiểm tra được | Status check failed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.casesByCourse.title` | Case theo khóa học | Cases by course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.casesByCourse.subtitle` | Số case đã xuất bản và bản nháp ở mỗi khóa | Published and draft cases in each course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.casesByCourse.filterAll` | Mọi khóa học | All courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.casesByCourse.published` | Đã xuất bản | Published | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.casesByCourse.draft` | Bản nháp | Draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.casesByCourse.noCases` | Chưa có case | No cases yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.recentLog.title` | Nhật ký gần đây | Recent log | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.recentLog.subtitle` | Hôm nay | Today | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.dashboard.loadError` | Không tải được dữ liệu Dashboard | Failed to load dashboard overview data | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.users.emptyTitle` | Chưa có dữ liệu người dùng | No user data yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.users.emptyDescription` | Danh sách tài khoản hiển thị khi máy chủ cung cấp dữ liệu quản trị người dùng. | Accounts appear once the server provides user administration data. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.courses.title` | Tất cả khóa học | All courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.courses.emptyTitle` | Chưa có dữ liệu khóa học | No course data yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.courses.emptyDescription` | Khóa học toàn hệ thống hiển thị khi máy chủ cung cấp dữ liệu quản trị khóa học. | System-wide courses appear once the server provides course administration data. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.cases.byMode` | Chế độ học theo case | Learning mode per case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.cases.library` | Kho Case Study | Case Study library | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.cases.emptyTitle` | Chưa có dữ liệu Case Study | No Case Study data yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.aiService.recent.title` | Lần sinh case gần đây | Recent case generations | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.aiService.recent.subtitle` | Mỗi lần sinh tạo một bản nháp chờ giảng viên rà soát | Each generation creates a draft for the lecturer to review | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.aiService.indexing.title` | Trạng thái đọc & chuẩn bị tài liệu | Document indexing status | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.aiService.indexing.subtitle` | Tài liệu được đọc và tách đoạn nội dung nguồn để đối chiếu khi sinh tình huống | Documents are chunked and indexed so the AI can cite them when generating cases | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.aiService.config.title` | Cấu hình hiện tại | Current configuration | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.aiService.config.providerLabel` | Nhà cung cấp AI | AI provider | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.aiService.config.providerValue` | Cố định trong cấu hình máy chủ | Fixed in the server configuration | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.aiService.config.modelLabel` | Mô hình | Model | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.aiService.config.modelValue` | Do nhóm kỹ thuật thiết lập | Set by the engineering team | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.aiService.change.title` | Thay đổi cấu hình | Changing the configuration | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.logs.emptyTitle` | Chưa có dữ liệu nhật ký | No log data yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.logs.emptyDescription` | Nhật ký hệ thống hiển thị khi máy chủ cung cấp dữ liệu nhật ký hoạt động. | The system log appears once the server provides activity log data. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.settings.platform` | Thông tin nền tảng | Platform information | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.settings.platformEmpty` | Tên nền tảng, đơn vị vận hành, thông báo đăng nhập và email hỗ trợ hiển thị khi máy chủ cung cấp dữ liệu cài đặt. | Platform name, operator, sign-in notice and support email appear once the server provides settings data. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.settings.limits` | Giới hạn & đăng ký | Limits & registration | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.settings.ai.title` | Dịch vụ AI | AI service | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.settings.ai.provider` | Nhà cung cấp: cố định trong cấu hình máy chủ | Provider: fixed in the server configuration | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `g6.settings.ai.monitor` | Theo dõi trạng thái tại mục Dịch vụ AI | Monitor its status under AI service | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.loading` | Đang tải thông tin tài liệu | Loading document details… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.retry` | Thử lại | Retry | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.error.title` | Không tải được thông tin tài liệu | Couldn't load the document details | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.error.description` | Kiểm tra kết nối mạng rồi thử lại. | Check your network connection and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.metrics.chunks` | Đoạn nội dung nguồn | Chunks | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.metrics.chunksHint.PENDING` | Đang chờ đọc tài liệu | Waiting to be indexed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.metrics.chunksHint.PROCESSING` | Đang đọc nội dung | Indexing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.metrics.chunksHint.COMPLETED` | Sẵn sàng đối chiếu & trích dẫn | Ready for AI citations | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.metrics.chunksHint.FAILED` | Đọc tài liệu chưa thành công | Indexing failed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.metrics.pages` | Số trang | Pages | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.metrics.pagesUnavailable` | Hệ thống chưa ghi nhận số trang | The system does not record a page count yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.metrics.size` | Dung lượng | Size | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.metrics.sizeHint` | {{type}} · giới hạn 50 MB mỗi tệp | {{type}} · 50 MB limit per file | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.chunks.title` | Đoạn nội dung nguồn đã trích xuất | Indexed chunks | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.chunks.subtitle` | Các đoạn văn bản hệ thống đã đọc từ học liệu để làm căn cứ biên soạn tình huống | Sources the AI cites when it generates a case | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.chunks.unavailableTitle` | Chưa xem được đoạn nội dung nguồn | Chunk contents can't be shown yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.chunks.unavailableDescription` | Danh sách đoạn nội dung nguồn hiện chưa khả dụng. | There is no API yet for viewing a document's chunks. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.others.title` | Tài liệu khác trong khóa ({{count}}) | Other documents in this course ({{count}}) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.others.titleNoCount` | Tài liệu khác trong khóa | Other documents in this course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.others.loading` | Đang tải tài liệu khác trong khóa | Loading the other documents of this course… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.others.errorTitle` | Không tải được tài liệu khác trong khóa | Couldn't load the other documents of this course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.others.empty` | Khóa học chưa có tài liệu nào khác | This course has no other documents | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.courseLoading` | Đang tải khóa học | Loading the course… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.courseError` | Không tải được khóa học | Couldn't load the course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.courseErrorWithCode` | Không tải được khóa học (mã {{code}}) | Couldn't load the course (code {{code}}) | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.info.title` | Thông tin tài liệu | Document details | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.info.file` | Tệp | File | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.info.course` | Khóa học | Course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.info.uploadedAt` | Tải lên | Uploaded | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.info.processingError` | Lỗi xử lý | Processing error | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.info.processingErrorUnknown` | Không thể xử lý tài liệu này. Mở trang tài liệu của học phần để kiểm tra tệp. | This material could not be processed. Open the course materials page to check the file. | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `ragInspector.status.PENDING` | Đang chờ | Pending | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.status.PROCESSING` | Đang xử lý | Processing | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.status.COMPLETED` | Hoàn tất | Completed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.status.FAILED` | Thất bại | Failed | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.howAiUses.title` | Cách AI dùng nguồn | How the AI uses sources | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.howAiUses.description` | Mỗi tình huống do AI đề xuất đều đối chiếu từ các đoạn nội dung nguồn này. Giảng viên kiểm tra và duyệt toàn bộ trước khi xuất bản cho lớp. | Every AI-generated situation must cite its matching source chunk. Lecturers check the citations before approving a case. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `ragInspector.howAiUses.badge` | AI Draft | AI Draft | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.loading.label` | Đang tải | Loading… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.loading.courseList` | Đang tải danh sách khóa học | Loading your courses… | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.empty.courses.title` | Chưa có khóa học nào | No courses yet | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.empty.courses.action` | Tạo khóa học mới | Create course | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.error.title` | Không tải được dữ liệu | Couldn't load the data | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.error.description` | Kiểm tra kết nối mạng rồi thử lại. | Check your network connection and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.error.retry` | Thử lại | Try again | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.error.codeLine` | Mã lỗi {{code}} lúc {{time}}. Nếu lỗi lặp lại, vui lòng gửi mã này tới | Error code {{code}} · {{time}} — if this keeps happening, send this code to | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.error.codeLineNoTime` | Mã lỗi {{code}}. Nếu lỗi lặp lại, vui lòng gửi mã này tới | Error code {{code}} — if this keeps happening, send this code to | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.error.courses.title` | Không tải được danh sách khóa học | Couldn't load your courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.error.courses.description` | Kiểm tra kết nối mạng rồi thử lại. Các khóa học hiện có không bị ảnh hưởng. | Check your network connection and try again. Your existing courses are not affected. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.noResults.title` | Không tìm thấy kết quả phù hợp | No matching results | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.noResults.description` | Không có kết quả nào khớp với “{{keyword}}”. Thử từ khóa khác hoặc xóa bộ lọc. | Nothing matches “{{keyword}}”. Try another keyword or clear the filters. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.noResults.clear` | Xóa tìm kiếm | Clear search | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.noResults.courses.title` | Không tìm thấy khóa học phù hợp | No matching courses | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.noResults.courses.description` | Không có khóa học nào khớp với “{{keyword}}”. Thử từ khóa khác hoặc xóa bộ lọc. | No courses match “{{keyword}}”. Try another keyword or clear the filters. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.forbidden.code` | 403 | 403 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.forbidden.title` | Bạn không có quyền truy cập trang này | You don't have access to this page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.forbidden.description` | Tài khoản bạn đang dùng không có quyền xem trang này. | The account you're signed in with can't view this page. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.forbidden.descriptionWithRole` | Trang {{page}} chỉ dành cho {{allowedRole}}. Bạn đang đăng nhập với vai trò {{currentRole}}. | The {{page}} page is only for {{allowedRole}}. You're signed in as {{currentRole}}. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.forbidden.switchAccount` | Đăng nhập tài khoản khác | Sign in with another account | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.forbidden.home` | Về trang của tôi | Go to my home page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.forbidden.helpBefore` | Nếu bạn cho rằng đây là nhầm lẫn, liên hệ giảng viên phụ trách hoặc | If you think this is a mistake, contact your lecturer or | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.forbidden.helpAfter` | . | . | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.forbidden.roleFor.lecturer` | giảng viên | lecturers | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.forbidden.roleFor.student` | sinh viên | students | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.forbidden.roleFor.admin` | quản trị viên | administrators | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.notFound.code` | 404 | 404 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.notFound.title` | Không tìm thấy trang | Page not found | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.notFound.description` | Đường dẫn có thể đã sai hoặc trang đã bị xóa. Kiểm tra lại địa chỉ hoặc quay về trang chính. | The link may be wrong or the page may have been removed. Check the address or go back to the home page. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.notFound.path` | Đường dẫn: {{path}} | Path: {{path}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.notFound.back` | Quay lại trang trước | Go back | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.notFound.home` | Về trang chính | Go to home page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.notFound.helpBefore` | Cần hỗ trợ? Liên hệ | Need help? Contact | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.serverError.code` | 500 | 500 | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.serverError.title` | Hệ thống đang gặp sự cố | Something went wrong on our side | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.serverError.description` | Yêu cầu của bạn chưa được xử lý. Dữ liệu đã lưu không bị ảnh hưởng. Vui lòng thử lại sau ít phút. | Your request wasn't processed. Your saved data is not affected. Please try again in a few minutes. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.serverError.incident` | Mã sự cố: {{id}} · {{time}} | Incident ID: {{id}} · {{time}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.serverError.incidentNoTime` | Mã sự cố: {{id}} | Incident ID: {{id}} | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.serverError.home` | Về trang chính | Go to home page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.serverError.reload` | Tải lại trang | Reload page | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.sessionExpired.title` | Phiên đăng nhập đã hết hạn | Your session has expired | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.sessionExpired.description` | Vì lý do bảo mật, bạn cần đăng nhập lại để tiếp tục. Nội dung chưa lưu trên trang này có thể bị mất. | For security reasons, please sign in again to continue. Unsaved changes on this page may be lost. | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `states.sessionExpired.signIn` | Đăng nhập lại | Sign in again | APPROVED | Nguyễn Hoàng Nam | 2026-11-30 | L10N-RECOVERY-2026-11-30 |
| `caseReview.branching.nodeCount_one` | {{count}} nút | {{count}} node | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `caseReview.branching.nodeCount_other` | {{count}} nút | {{count}} nodes | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `caseReview.branching.situationCount` | {{count}} tình huống | Situations ({{count}}) | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `caseReview.branching.situationCount_one` | {{count}} tình huống | {{count}} situation | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `caseReview.branching.situationCount_other` | {{count}} tình huống | {{count}} situations | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `caseReview.branching.outcomeCount` | {{count}} kết cục | Outcomes ({{count}}) | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `caseReview.branching.outcomeCount_one` | {{count}} kết cục | {{count}} outcome | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `caseReview.branching.outcomeCount_other` | {{count}} kết cục | {{count}} outcomes | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.select.required` | Bắt buộc | Required | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g3.studio.createDraft` | Tạo bản nháp | Create draft | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g3.studio.creatingDraft` | Đang tạo bản nháp | Creating draft… | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g3.studio.manualHelp` | Sau khi tạo, bạn có thể soạn bối cảnh và câu hỏi trong trình chỉnh sửa Case Study. | After creating the draft, write the context and prompt in the Case Study editor. | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g3.studio.manualProgress` | Bản nháp thủ công | Manual draft | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g3.generation.stepRetrieve_one` | Đang truy xuất đoạn liên quan từ {{count}} tài liệu đã chọn | Retrieving relevant excerpts from {{count}} selected material | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g3.generation.stepRetrieve_other` | Đang truy xuất đoạn liên quan từ {{count}} tài liệu đã chọn | Retrieving relevant excerpts from {{count}} selected materials | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g4.detail.loadError` | Không thể tải chi tiết bài nộp | Could not load the submission | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g4.detail.caseContext` | Bối cảnh Case Study | Case Study context | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g4.detail.caseProblem` | Câu hỏi tình huống | Case prompt | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g4.detail.oneSendNotice` | Chỉ gửi một lần. Sau khi gửi, bạn không thể sửa nhận xét. | You can send feedback only once. It cannot be edited later. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.detail.characterCount` | {{count}}/{{max}} ký tự | {{count}}/{{max}} characters | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g4.detail.feedbackLength` | Cần ít nhất {{min}} chữ cái và tối đa {{max}} ký tự. | Use at least {{min}} letters and at most {{max}} characters. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.detail.refreshNotice` | Chưa làm mới được trạng thái bài nộp. Tải lại để kiểm tra nhận xét đã được lưu hay chưa. | The submission status could not be refreshed. Reload to check whether the feedback was saved. | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g5.common.stepsCount_one` | {{count}} bước | {{count}} step | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g5.common.stepsCount_other` | {{count}} bước | {{count}} steps | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.facultyCategories.engineering` | Công nghệ & Kỹ thuật | Technology & Engineering | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.facultyCategories.business` | Kinh tế & Quản trị | Economics & Management | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.facultyCategories.law` | Luật & Quản lý Công | Law & Public Administration | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.facultyCategories.health` | Y - Dược & Sức khỏe | Medicine, Pharmacy & Health | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.facultyCategories.humanities` | Xã hội, Ngôn ngữ & Du lịch | Social Sciences, Languages & Tourism | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.facultyCategories.education` | Khoa học Cơ bản & Giáo dục | Basic Sciences & Education | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.facultyCategories.institutes` | Viện Quốc tế & Đơn vị khác | International Institutes & Other Units | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.computerScience` | Khoa Công nghệ Thông tin & Khoa học Máy tính | Faculty of Information Technology & Computer Science | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.softwareSecurity` | Khoa Kỹ thuật Phần mềm & An toàn Thông tin | Faculty of Software Engineering & Information Security | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.electronics` | Khoa Điện - Điện tử & Viễn thông | Faculty of Electrical, Electronic & Telecommunications Engineering | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.mechanical` | Khoa Cơ khí, Ô tô & Tự động hóa | Faculty of Mechanical, Automotive & Automation Engineering | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.construction` | Khoa Xây dựng & Kỹ thuật Công trình | Faculty of Construction & Civil Engineering | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.architecture` | Khoa Kiến trúc, Mỹ thuật & Thiết kế Số | Faculty of Architecture, Fine Arts & Digital Design | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.management` | Khoa Quản trị Kinh doanh | Faculty of Business Administration | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.economics` | Khoa Kinh tế & Thương mại Quốc tế | Faculty of Economics & International Trade | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.finance` | Khoa Tài chính - Ngân hàng | Faculty of Finance & Banking | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.accounting` | Khoa Kế toán & Kiểm toán | Faculty of Accounting & Auditing | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.marketing` | Khoa Marketing & Truyền thông số | Faculty of Marketing & Digital Communications | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.logistics` | Khoa Logistics & Quản lý Chuỗi Cung ứng | Faculty of Logistics & Supply Chain Management | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.law` | Khoa Luật (Kinh tế, Dân sự & Quốc tế) | Faculty of Law (Economic, Civil & International Law) | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.publicPolicy` | Khoa Quản trị Công & Chính sách Công | Faculty of Public Administration & Public Policy | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.medicine` | Khoa Y (Y Đa khoa, Răng Hàm Mặt) | Faculty of Medicine (General Medicine & Dentistry) | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.pharmacy` | Khoa Dược | Faculty of Pharmacy | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.nursing` | Khoa Điều dưỡng & Kỹ thuật Y học | Faculty of Nursing & Medical Technology | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.publicHealth` | Khoa Y tế Công cộng & Quản trị Bệnh viện | Faculty of Public Health & Hospital Management | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.languages` | Khoa Ngoại ngữ & Ngôn ngữ học Ứng dụng | Faculty of Foreign Languages & Applied Linguistics | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.tourism` | Khoa Du lịch, Khách sạn & Nhà hàng | Faculty of Tourism, Hospitality & Restaurant Management | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.communications` | Khoa Báo chí, Truyền thông & Quan hệ Công chúng | Faculty of Journalism, Communications & Public Relations | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.socialScience` | Khoa Khoa học Xã hội & Nhân văn (Tâm lý, Xã hội) | Faculty of Social Sciences & Humanities (Psychology & Sociology) | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.basicScience` | Khoa Khoa học Cơ bản & Ứng dụng (Toán, Lý, Hóa, Sinh) | Faculty of Basic & Applied Sciences (Mathematics, Physics, Chemistry & Biology) | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.education` | Khoa Sư phạm & Khoa học Giáo dục | Faculty of Teacher Education & Educational Sciences | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.environment` | Khoa Môi trường & Quản trị Tài nguyên | Faculty of Environment & Resource Management | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.international` | Viện Đào tạo Quốc tế | International Education Institute | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.postgraduate` | Viện Đào tạo Sau Đại học | Postgraduate Institute | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.research` | Phòng / Ban / Trung tâm Nghiên cứu | Department, Office or Research Centre | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g1.register.faculties.other` | Đơn vị hoặc Khoa khác | Other faculty or unit… | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g4.detail.pageTitle` | Chi tiết bài nộp Review Study | Review Study submission details | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g4.detail.breadcrumb` | Chi tiết bài làm | Submission details | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g4.detail.optional` | Không bắt buộc | Optional | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g4.detail.feedbackLabel` | Nhận xét của giảng viên | Lecturer feedback | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g4.detail.feedbackPlaceholder` | Nhập nhận xét chuyên môn cho sinh viên | Enter qualitative feedback on the submission… | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g4.detail.sendFeedback` | Gửi phản hồi | Send feedback | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g5.feedback.expandText` | Xem thêm: {{title}} | Show more: {{title}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g5.feedback.collapseText` | Thu gọn: {{title}} | Show less: {{title}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-05 | RCV-05 Spec 018 |
| `g3.generation.failedEmbeddingMismatch` | Tài liệu nguồn cần được đọc lại theo định dạng hiện hành. Vui lòng tải lại tài liệu để cập nhật. | Selected materials were indexed with a different embedding model than the active configuration. Re-upload the materials to re-index them. | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `g3.generation.failedAlreadyInProgress` | Yêu cầu sinh case này đang được xử lý. Vui lòng đợi trong giây lát. | This case generation request is already in progress. Please wait a moment. | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `g3.generation.failedIdempotencyConflict` | Yêu cầu tạo bản nháp đang được xử lý với thiết lập trước đó. Vui lòng thử tạo lại bản nháp. | The idempotency key was already used with different settings. Please try generating the draft again. | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `g3.studio.noteReview` | Hướng dẫn: AI tổng hợp bối cảnh tình huống và câu hỏi phân tích mở từ tài liệu nguồn đã chọn, không chấm điểm và không sinh lời giải mẫu. | Note: AI synthesizes the case context and open-ended analytical questions from your selected materials (no grading or sample solutions). | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `g3.studio.after2Review` | Tổng hợp bối cảnh học thuật, dữ kiện và vấn đề mở cần phân tích | Synthesizes the academic context, relevant facts, and an open-ended problem for analysis. | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `g3.studio.after3Review` | Kiểm tra trích dẫn nguồn tài liệu và quy tắc không sinh lời giải mẫu hay thang điểm | Verifies source citations and ensures that no sample solutions or grading rubrics are generated. | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.metrics.chunksTokensHint` | Sẵn sàng đối chiếu & trích dẫn | ~{{tokens}} tokens · ready for AI citations | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.metrics.pagesCountHint` | Trích xuất từ tệp PDF có đánh số trang | Extracted from a paginated PDF document. | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.metrics.pagesDocxHint` | Tệp DOCX không cố định số trang | DOCX files do not have fixed page numbers | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.metrics.pagesPendingHint` | Hiển thị sau khi đọc xong tệp PDF | Available once PDF indexing finishes | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.loading` | Đang tải các đoạn nội dung nguồn | Loading indexed chunks… | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.errorTitle` | Không tải được đoạn nội dung nguồn | Couldn't load the indexed chunks | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.processingTitle` | Tài liệu đang được đọc | Material is awaiting indexing | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.processingDescription` | Các đoạn nội dung nguồn sẽ hiển thị ngay khi hệ thống hoàn tất đọc tệp tài liệu. | Indexed chunks will appear here as soon as chunking and vector embedding complete. | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.failedTitle` | Không đọc được nội dung tài liệu | Indexing failed | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.failedDescription` | Chưa trích xuất được đoạn nội dung nào. Kiểm tra chi tiết lỗi ở cột bên phải và tải lại tệp hợp lệ. | No chunks were indexed for this file. Check the error details on the right and upload a valid file. | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.emptyTitle` | Chưa có đoạn nội dung nguồn | No indexed chunks found | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.emptyDescription` | Tài liệu không có văn bản đọc được (ví dụ tệp ảnh quét chưa nhận dạng chữ). | No extractable text chunks were stored for this material. | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.searchLabel` | Tìm trong nội dung tài liệu | Search chunks | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.searchPlaceholder` | Tìm từ khóa trong tài liệu | Search for keywords in chunks… | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.indexBadge` | Đoạn {{index}} | #{{index}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.pageBadge` | Trang {{page}} | Page {{page}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.tokenBadge` | Đoạn văn bản | ~{{count}} tokens | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.showing` | Hiển thị | Showing | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.ofTotal` | trên {{count}} đoạn nội dung nguồn | of {{count}} chunks | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.pageSize` | Số đoạn mỗi trang | Chunks per page | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.pagination` | Phân trang đoạn nội dung nguồn | Chunk pagination | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.previous` | Trang trước | Previous page | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.next` | Trang sau | Next page | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.chunks.page` | Trang {{page}} | Page {{page}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.info.totalTokens` | Dung lượng văn bản | Total tokens | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.info.tokensValue` | Đã trích xuất đầy đủ | ~{{count}} tokens | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `ragInspector.info.embeddingModel` | Trạng thái trích dẫn | Embedding model | APPROVED | Nguyễn Hoàng Nam | 2026-12-06 | Spec 020 |
| `authRecovery.forgot.submitting` | Đang gửi liên kết | Sending recovery link... | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `authRecovery.forgot.sentTitle` | Kiểm tra hộp thư của bạn | Check your inbox | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `authRecovery.forgot.sentDescription` | Nếu {{email}} đã được đăng ký trên hệ thống, chúng tôi đã gửi liên kết đặt lại mật khẩu có hiệu lực trong 30 phút. | If {{email}} is registered on the platform, we have sent a password reset link valid for 30 minutes. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `authRecovery.forgot.sentHint` | Kiểm tra thêm thư mục Spam hoặc Quảng cáo nếu chưa thấy email sau vài phút. Mỗi liên kết chỉ sử dụng được một lần. | Check your Spam or Promotions folder if the email does not arrive within a few minutes. Each link can only be used once. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `authRecovery.forgot.tryAnotherEmail` | Nhập địa chỉ email khác | Try another email address | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `authRecovery.reset.submitting` | Đang cập nhật mật khẩu | Updating password... | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `authRecovery.reset.successTitle` | Đã cập nhật mật khẩu mới | Password updated | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `authRecovery.reset.successDescription` | Mật khẩu tài khoản đã được thay đổi và các phiên đăng nhập cũ đã được đăng xuất. Vui lòng đăng nhập lại bằng mật khẩu mới. | Your account password has been updated and previous sign-in sessions have been signed out. Please sign in with your new password. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `authRecovery.reset.signInNow` | Đăng nhập ngay | Sign in now | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `authRecovery.reset.expiredTitle` | Liên kết khôi phục không còn hiệu lực | Recovery link expired or already used | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `authRecovery.reset.expiredDescription` | Liên kết đặt lại mật khẩu này không hợp lệ, đã hết hạn sau 30 phút hoặc đã được sử dụng trước đó. Hãy yêu cầu một liên kết mới. | This password reset link is invalid, expired after 30 minutes, or was already used. Request a new link to continue. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `authRecovery.reset.requestNewLink` | Yêu cầu liên kết mới | Request a new link | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.providerNotConfigured` | Đăng nhập bằng {{provider}} chưa được bật trên môi trường này. Vui lòng đăng nhập bằng email và mật khẩu. | Sign-in with {{provider}} is not configured in this environment. Please sign in with your email and password. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.verifying` | Đang xác thực tài khoản đăng nhập | Verifying your sign-in account... | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.cancelledOrFailed` | Phiên đăng nhập đã bị hủy hoặc nhà cung cấp trả về lỗi. Vui lòng thử lại. | Sign-in was cancelled or returned an error from the provider. Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.linkTokenExpired` | Liên kết xác nhận liên kết tài khoản không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại để thực hiện lại. | The account linking verification link is invalid or has expired. Please sign in again to retry. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.missingCallbackParams` | Thiếu thông tin xác thực từ nhà cung cấp đăng nhập. Vui lòng quay lại trang đăng nhập và thử lại. | Missing authentication details from the sign-in provider. Please return to the sign-in page and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.exchangeFailed` | Không thể xác thực phiên đăng nhập với nhà cung cấp. Vui lòng thử lại. | Could not verify your sign-in session with the provider. Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.onboardingTitle` | Hoàn tất thông tin tài khoản | Complete your account setup | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.onboardingSubtitle` | Xác nhận vai trò và thông tin học thuật cho {{email}} trước khi vào hệ thống. | Confirm your role and academic details for {{email}} before entering the platform. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.completeOnboarding` | Hoàn tất & tiếp tục | Complete setup & continue | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.onboardingExpired` | Phiên thiết lập tài khoản đã hết hạn. Vui lòng quay lại trang đăng nhập và thực hiện lại. | Your onboarding session has expired. Please return to sign in and try again. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.linkVerifyTitle` | Xác nhận liên kết tài khoản hiện có | Confirm linking to your existing account | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.linkVerifySubtitle` | Địa chỉ {{email}} đã có tài khoản trên EduBranch AI. Để bảo vệ tài khoản, hãy xác nhận quyền sở hữu trước khi liên kết với {{provider}}. | An EduBranch AI account already exists for {{email}}. To protect your account, confirm ownership before linking {{provider}}. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.linkEmailSent` | Đã gửi liên kết xác nhận một lần tới {{email}}. Hãy mở email để hoàn tất liên kết tài khoản. | A one-time verification link has been sent to {{email}}. Open the email to finish linking your account. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.currentPasswordLabel` | Mật khẩu hiện tại của tài khoản EduBranch AI | Current EduBranch AI account password | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.verifyPasswordAndLink` | Xác nhận mật khẩu & liên kết {{provider}} | Verify password & link {{provider}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.sendVerificationEmail` | Gửi liên kết xác nhận qua email | Send verification link by email | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.oauth.errorTitle` | Không thể hoàn tất đăng nhập | Unable to complete sign-in | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.pendingVerification.badgePending` | Chờ xác minh | Pending verification | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.pendingVerification.badgeRejected` | Từ chối xác minh | Verification declined | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.pendingVerification.title` | Tài khoản giảng viên đang chờ xác minh | Lecturer account awaiting verification | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.pendingVerification.description` | Tài khoản của bạn đã được tạo thành công. Quản trị viên hệ thống sẽ đối chiếu thông tin công tác trước khi mở quyền tạo khóa học, tải học liệu và biên soạn Case Study. | Your account has been created. A system administrator will verify your faculty details before unlocking course creation, material uploads, and Case Study authoring. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.pendingVerification.rejectedTitle` | Yêu cầu xác minh giảng viên chưa được chấp thuận | Lecturer verification request was not approved | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.pendingVerification.rejectedDescription` | Quản trị viên chưa thể xác nhận thông tin giảng viên cho tài khoản này. Vui lòng liên hệ bộ phận quản trị học thuật để được kiểm tra và kích hoạt lại. | An administrator could not verify lecturer credentials for this account. Please contact academic administration to review and activate your access. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.pendingVerification.stillPending` | Tài khoản hiện vẫn đang chờ quản trị viên phê duyệt. | Your account is still awaiting administrator approval. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.pendingVerification.stillRejected` | Trạng thái xác minh hiện tại vẫn là chưa được chấp thuận. | Your verification status is still marked as not approved. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.pendingVerification.checking` | Đang kiểm tra trạng thái | Checking status... | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g1.pendingVerification.checkStatus` | Kiểm tra lại trạng thái | Refresh verification status | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g4.profile.studentCode` | Mã số sinh viên | Student ID | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g4.profile.department` | Khoa / Đơn vị công tác | Faculty / Department | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.filterVerificationAria` | Lọc theo xác minh giảng viên | Filter by lecturer verification | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.filterVerification.all` | Mọi trạng thái xác minh | All verification statuses | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.filterVerification.pending` | GV chờ xác minh | Pending lecturers | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.filterVerification.verified` | GV đã xác minh | Verified lecturers | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.filterVerification.rejected` | GV bị từ chối | Declined lecturers | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.verification.pending` | Chờ xác minh | Pending verification | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.verification.rejected` | Đã từ chối | Declined | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.action.verifyLecturer` | Xác minh GV | Verify lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.action.rejectLecturer` | Từ chối | Decline | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.dialog.verifyTitle` | Xác minh tài khoản giảng viên {{name}}? | Verify lecturer account {{name}}? | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.dialog.verifyDescription` | Sau khi xác minh, giảng viên sẽ có toàn quyền tạo khóa học, tải học liệu nguồn và biên soạn Case Study trên hệ thống. | Once verified, the lecturer will have full access to create courses, upload teaching materials, and author Case Studies. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.dialog.verifyConfirm` | Xác nhận phê duyệt | Approve lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.dialog.rejectTitle` | Từ chối xác minh giảng viên {{name}}? | Decline lecturer verification for {{name}}? | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.dialog.rejectDescription` | Tài khoản sẽ chuyển sang trạng thái từ chối xác minh và không thể truy cập không gian làm việc của giảng viên cho tới khi được phê duyệt lại. | The account will be marked as declined and will remain blocked from the lecturer workspace until approved later. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.dialog.rejectConfirm` | Từ chối xác minh | Decline verification | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.toast.verifySuccess` | Đã xác minh tài khoản giảng viên {{name}} | Verified lecturer account {{name}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.users.toast.rejectSuccess` | Đã từ chối xác minh giảng viên {{name}} | Declined lecturer verification for {{name}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.logs.events.LECTURER_VERIFIED` | Xác minh tài khoản giảng viên | Lecturer account verified | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g6.logs.events.LECTURER_REJECTED` | Từ chối xác minh giảng viên | Lecturer verification declined | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 021 |
| `g2.courses.restoreAction` | Khôi phục khóa học {{name}} | Restore course {{name}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.editButton` | Chỉnh sửa khóa học | Edit course | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.archiveButton` | Lưu trữ khóa học | Archive course | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.restoreButton` | Khôi phục khóa học | Restore course | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.archivedReadOnlyNotice` | Khóa học đang ở trạng thái lưu trữ. Hãy khôi phục khóa học để chỉnh sửa thông tin, tải tài liệu hoặc sinh Case Study mới. | This course is archived. Restore the course to edit its details, upload materials, or generate new Case Studies. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.createDialog.codeMaxLength` | Mã môn học tối đa 32 ký tự. | The course code must be at most 32 characters. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.editDialog.title` | Chỉnh sửa thông tin khóa học | Edit course details | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.editDialog.description` | Cập nhật tên học phần, mã môn học bắt buộc và mô tả khóa học. | Update the course title, required course code, and course description. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.editDialog.submit` | Lưu thay đổi | Save changes | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.editDialog.saving` | Đang lưu | Saving… | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.editDialog.failed` | Không lưu được thay đổi khóa học. Vui lòng thử lại. | Could not save course changes. Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.editDialog.archivedConflict` | Khóa học đã được lưu trữ nên không thể chỉnh sửa cho tới khi khôi phục. | This course is archived and cannot be edited until restored. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.editDialog.successTitle` | Đã cập nhật khóa học | Course updated | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.editDialog.successMessage` | Đã lưu thông tin mới cho {{label}}. | Saved updated details for {{label}}. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.restoreDialog.title` | Khôi phục khóa học {{name}}? | Restore course {{name}}? | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.restoreDialog.message` | Khóa học sẽ mở lại trong danh sách đang giảng dạy; bạn có thể chỉnh sửa thông tin, tải tài liệu và sinh Case Study mới. | The course will reopen in your active teaching list so you can edit details, upload materials, and generate new Case Studies. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.restoreDialog.confirm` | Khôi phục khóa học | Restore course | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.restoreDialog.pending` | Đang khôi phục | Restoring… | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.restoreDialog.failed` | Không khôi phục được khóa học. Vui lòng thử lại. | Could not restore the course. Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.restoreDialog.successTitle` | Đã khôi phục khóa học | Course restored | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.courses.restoreDialog.successMessage` | {{label}} đã hoạt động trở lại. | {{label}} is active again. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.materials.uploadDialog.invalidFileRejected` | Tệp không hợp lệ hoặc vượt giới hạn cho phép | Invalid file format or size limit exceeded | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.materials.uploadDialog.invalidFileRejectedHint` | Vui lòng chọn tệp PDF hoặc DOCX chuẩn (đúng định dạng tệp gốc, tối đa 50 MB mỗi tệp). | Please choose a valid native PDF or DOCX document (up to 50 MB per file). | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.materials.uploadDialog.archivedRejected` | Không thể tải tài liệu vào khóa học đang lưu trữ | Cannot upload materials to an archived course | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.materials.reuploadReplaceNotice` | Thay thế {{name}}. Tệp cũ chỉ được gỡ khi tệp mới sẵn sàng. | Replacing {{name}}. The old file stays until the new file is ready. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.archivedUploadLocked` | Khóa học đang lưu trữ nên tạm khóa tải tài liệu mới cho tới khi được khôi phục. | Material uploads are locked while this course is archived until it is restored. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.materials.toast.reuploaded` | Đã tải lên lại tài liệu và gỡ bản ghi lỗi cũ. | Replacement material uploaded and failed record removed. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g2.materials.toast.uploadInvalidFile` | Tệp tải lên bị từ chối: chỉ chấp nhận PDF/DOCX hợp lệ tối đa 50 MB. | Upload rejected: only valid PDF or DOCX files up to 50 MB are accepted. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.courses.noCode` | Chưa có mã | No code | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.courses.action.archive` | Lưu trữ khóa học | Archive course | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.courses.action.restore` | Khôi phục khóa học | Restore course | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.courses.dialog.archiveTitle` | Lưu trữ khóa học {{name}}? | Archive course {{name}}? | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.courses.dialog.archiveDescription` | Khóa học sẽ chuyển sang trạng thái đã lưu trữ. Tài liệu, nội dung nguồn và Case Study hiện có được bảo toàn; giảng viên hoặc quản trị viên có thể khôi phục bất cứ lúc nào. | The course will move to archived status. Existing materials, chunks, and Case Studies are preserved and can be restored anytime by the owner lecturer or an administrator. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.courses.dialog.archiveConfirm` | Lưu trữ khóa học | Archive course | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.courses.dialog.archivePending` | Đang lưu trữ | Archiving… | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.courses.dialog.restoreTitle` | Khôi phục khóa học {{name}}? | Restore course {{name}}? | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.courses.dialog.restoreDescription` | Khóa học sẽ mở lại trạng thái đang hoạt động trên toàn hệ thống; giảng viên có thể tiếp tục cập nhật học liệu và sinh Case Study. | The course will return to active status across the platform so the lecturer can resume updating materials and generating Case Studies. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.courses.dialog.restoreConfirm` | Khôi phục khóa học | Restore course | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.courses.dialog.restorePending` | Đang khôi phục | Restoring… | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.courses.dialog.cancel` | Hủy bỏ | Cancel | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.courses.toast.archiveSuccess` | Đã lưu trữ khóa học {{name}} | Archived course {{name}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.courses.toast.restoreSuccess` | Đã khôi phục khóa học {{name}} | Restored course {{name}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.courses.toast.actionError` | Không thể thay đổi trạng thái lưu trữ khóa học. Vui lòng thử lại. | Could not update course archive status. Please try again. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.logs.events.COURSE_ARCHIVED` | Lưu trữ khóa học | Course archived | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `g6.logs.events.COURSE_RESTORED` | Khôi phục khóa học | Course restored | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 022 |
| `caseReview.branching.deleteOptionN` | Xóa phương án {{n}} | Delete option {{n}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `caseReview.bar.createNewVersion` | Tạo bản chỉnh sửa mới | Create new version (v{{version}}) | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `caseReview.bar.openDraftVersion` | Mở bản nháp đang biên soạn | Open in-progress draft | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `caseReview.versioning.switcherLabel` | Lịch sử chỉnh sửa | Version history | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `caseReview.versioning.optionBranching` | Bản chỉnh sửa {{version}} · {{status}} · {{count}} lượt làm | v{{version}} · {{status}} · {{count}} attempts | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `caseReview.versioning.optionReview` | Bản chỉnh sửa {{version}} · {{status}} · {{count}} bài nộp | v{{version}} · {{status}} · {{count}} submissions | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `caseReview.versioning.lockedByStudentsNotice` | Lưu ý quan trọng: Case Study này đã có sinh viên tham gia nên nội dung được giữ cố định để bảo toàn lịch sử học tập. Hãy tạo phiên bản chỉnh sửa mới để cập nhật. | Version v{{version}} already has student activity and is locked to preserve learning history. Create a new version to update the content. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `caseReview.versioning.supersededNotice` | Bạn đang xem bản lưu trước đây. Sinh viên mới sẽ học trên bản xuất bản mới nhất, còn sinh viên đã làm bài trước đó vẫn được giữ nguyên lịch sử. | You are viewing an older version (v{{version}}). New students are routed to the latest published version (v{{latest}}), while existing v{{version}} participants keep their progress. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `caseReview.versioning.draftExistsNotice` | Tình huống này đang có một bản nháp chỉnh sửa chưa xuất bản. Hãy mở bản nháp đó để tiếp tục biên soạn và duyệt xuất bản. | An unpublished draft version already exists for this case. Open that draft to continue editing and publishing. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `caseReview.versioning.cloneDialog.title` | Tạo bản chỉnh sửa mới? | Create new version (v{{nextVersion}})? | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `caseReview.versioning.cloneDialog.description` | Hệ thống sẽ sao chép toàn bộ nội dung hiện tại sang một bản nháp mới để bạn chỉnh sửa và duyệt 4 bước độc lập. Mọi bài làm đã có của sinh viên vẫn được bảo toàn nguyên vẹn. | The system will clone v{{currentVersion}} into a new draft (v{{nextVersion}}) for independent 4-step review and publishing. Existing student work on v{{currentVersion}} remains untouched. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `caseReview.versioning.cloneDialog.cancel` | Hủy bỏ | Cancel | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `caseReview.versioning.cloneDialog.confirm` | Tạo bản nháp mới | Create draft v{{nextVersion}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `caseReview.versioning.cloneDialog.creating` | Đang nhân bản | Creating draft… | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `caseReview.versioning.toast.createFailedTitle` | Không tạo được bản chỉnh sửa mới | Could not create a new version | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `g3.list.versionBadge` | Bản {{version}} | v{{version}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `g3.list.supersededBadge` | Bản cũ | Superseded | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023 |
| `caseReview.branching.keyDecisionRequiredHelp` | Khi bật, nút này được gắn nhãn Điểm quyết định then chốt trong Journey Review và sinh viên bắt buộc nhập lập luận khác rỗng trước khi nộp phản tư. | When enabled, this node is highlighted as a pivotal decision point in Journey Review and students must save non-empty reasoning before submitting their reflection. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `caseReview.branching.pivotalBadge` | Then chốt | Pivotal | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `caseReview.branching.maxAttemptsTitle` | Giới hạn số lượt làm bài | Attempt limit | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `caseReview.branching.maxAttemptsLabel` | Số lượt làm tối đa cho mỗi sinh viên | Maximum attempts per student | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `caseReview.branching.maxAttemptsPlaceholder` | Để trống = không giới hạn | Leave blank for unlimited | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `caseReview.branching.maxAttemptsHelp` | Để trống nếu cho phép sinh viên thử lại không giới hạn. Khi giảm trần xuống thấp hơn số lượt sinh viên đã làm, toàn bộ lượt làm lịch sử vẫn được giữ nguyên. | Leave blank to allow unlimited retries. Lowering this ceiling only blocks new retries and preserves every historical attempt. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `caseReview.validation.maxAttemptsInvalid` | Số lượt làm tối đa phải là số nguyên từ 1 trở lên hoặc để trống. | Maximum attempts must be an integer of at least 1, or left blank. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g4.queue.caseFilter` | Lọc theo tình huống | Filter by case | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g4.queue.allCases` | Tất cả tình huống | All cases | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g4.aiSuggest.button` | Gợi ý bằng AI | Suggest with AI | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.aiSuggest.generating` | AI đang soạn nháp | Drafting suggestion… | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g4.aiSuggest.zeroGradingHint` | AI chỉ soạn nháp. Bạn kiểm tra trước khi gửi. | AI drafts a suggestion. Review it before sending. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.aiSuggest.draftReady` | Đã tạo bản nháp. Hãy kiểm tra trước khi gửi. | Draft ready. Review before sending. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g4.aiSuggest.failedTimeout` | Trợ lý AI phản hồi quá thời gian chờ. Bạn có thể thử lại hoặc nhập nhận xét trực tiếp. | The AI assistant timed out. You can try again or write your feedback directly. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g4.aiSuggest.failedPolicy` | Bản nháp AI bị chặn do vi phạm quy tắc không chấm điểm. Vui lòng thử lại hoặc nhập nhận xét trực tiếp. | The AI draft was rejected by the Zero-Grading guardrail. Please retry or compose feedback directly. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g4.aiSuggest.failedGeneric` | AI chưa phản hồi. Bạn có thể tự viết hoặc thử lại. | AI is unavailable. Write your own feedback or try again. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g5.player.confirmAdvance` | Xác nhận phương án & Xem diễn biến tiếp theo | Confirm choice & see what happens next | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g5.player.maxAttemptsLabel` | Giới hạn lượt làm | Attempt limit | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g5.player.maxAttemptsUnlimited` | Không giới hạn | Unlimited | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g5.player.maxAttemptsValue` | {{used}} / {{max}} lượt | {{used}} / {{max}} attempts | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g5.player.maxAttemptsReached` | Bạn đã sử dụng hết số lượt làm tối đa ({{max}} lượt) cho tình huống này. Các lượt làm trước vẫn mở để xem lại. | You have reached the maximum number of attempts ({{max}}) for this case. Your completed attempts remain available to review. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g5.review.pivotalBadge` | Điểm quyết định then chốt · Bắt buộc lập luận | Pivotal decision · Reasoning required | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g5.review.pivotalShort` | Bắt buộc lập luận | Reasoning required | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g5.review.pivotalRequiredBanner` | Vui lòng lưu lập luận cho tất cả {{count}} điểm quyết định then chốt trước khi chuyển sang bước phản tư. | Please save reasoning for all {{count}} pivotal decision points before moving to reflection. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g5.review.reasoningNonEmpty` | Vui lòng nhập lập luận của bạn (tối đa {{max}} ký tự). | Please provide your reasoning (up to {{max}} characters). | APPROVED | Nguyễn Hoàng Nam | 2026-12-11 | PO-BATCH-2026-12-11 (PR #125; PO revised wording) |
| `g5.review.lockedAfterReflection` | Lập luận đã được khóa bất biến sau khi nộp bài phản tư tổng kết. | Reasoning is locked and read-only after submitting your post-journey reflection. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g5.review.lecturerFeedbackCardTitle` | Nhận xét chuyên môn từ Giảng viên | Qualitative feedback from Lecturer | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g5.review.lecturerFeedbackBy` | Giảng viên phản hồi: {{name}} | Reviewed by: {{name}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g5.reflection.pivotalMissingError` | Còn điểm quyết định then chốt chưa có lập luận trong Journey Review. Vui lòng quay lại bổ sung trước khi nộp phản tư. | At least one pivotal decision point is missing reasoning in Journey Review. Please complete it before submitting your reflection. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `g5.history.feedbackBadge` | Đã có nhận xét GV | Lecturer feedback | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024 |
| `shell.notificationTray.title` | Thông báo | Notifications | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `shell.notificationTray.markAllRead` | Đánh dấu đã đọc tất cả | Mark all as read | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `shell.notificationTray.empty` | Bạn chưa có thông báo mới nào. | You have no notifications yet. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `shell.notificationTray.loading` | Đang tải thông báo | Loading notifications… | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `shell.notificationTray.error` | Không tải được thông báo. | Could not load notifications. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `shell.notificationTray.unreadBadge` | Chưa đọc | Unread | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `shell.notificationTray.readBadge` | Đã đọc | Read | APPROVED | PO | 2026-12-13 | Spec 025 · RW-QA-040 |
| `shell.notificationTray.markRead` | Đánh dấu đã đọc | Mark as read | APPROVED | PO | 2026-12-13 | Spec 025 · RW-QA-040 |
| `caseReview.deadline.cardTitle` | Hạn nộp bài & chính sách quá hạn | Submission deadline & late policy | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `caseReview.deadline.dueAtLabel` | Hạn hoàn thành (tùy chọn) | Due date & time (optional) | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `caseReview.deadline.clear` | Xóa hạn nộp | Clear deadline | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `caseReview.deadline.noneSet` | Chưa đặt hạn nộp | No deadline set | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `caseReview.deadline.latePolicyLabel` | Chính sách khi quá hạn | Late submission policy | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `caseReview.deadline.policyAllowLate` | Cho phép nộp muộn (gắn nhãn Trễ hạn) | Allow late submissions (tagged Late) | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `caseReview.deadline.policyCloseAfter` | Đóng cổng nộp bài khi quá hạn | Close submissions after deadline | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `caseReview.deadline.help` | Hệ thống tự động gửi nhắc hạn trước 24 giờ và trước 2 giờ cho sinh viên ghi danh chưa hoàn thành tình huống. | Enrolled students who have not completed this case receive automatic reminders 24 hours and 2 hours before the deadline. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `caseReview.validation.dueAtInvalid` | Thời gian hạn nộp không hợp lệ. | Please enter a valid deadline date and time. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g4.queue.badges.late` | Trễ hạn | Late | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g5.deadline.label` | Hạn hoàn thành | Deadline | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g5.deadline.none` | Không giới hạn thời gian | No deadline | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g5.deadline.policyAllowLate` | Cho phép làm muộn (gắn nhãn Trễ hạn) | Late work allowed (tagged Late) | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g5.deadline.policyCloseAfter` | Đóng cổng khi quá hạn | Closes after deadline | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g5.deadline.closedTitle` | Đã đóng cổng nộp bài khi quá hạn | Submissions closed after deadline | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g5.deadline.closedBody` | Tình huống này đã qua hạn hoàn thành ({{dueAt}}) và áp dụng chính sách đóng cổng. Các lượt làm hoặc bài nộp đã hoàn thành trước đó vẫn mở để xem lại. | This case passed its deadline ({{dueAt}}) and no longer accepts new attempts or submissions. Previously completed work remains available to review. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g5.deadline.lateBadge` | Trễ hạn | Late | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g6.dashboard.activity.range7d` | 7 ngày | 7 days | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g6.dashboard.activity.range30d` | 30 ngày | 30 days | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g6.dashboard.activity.rangeGroupAria` | Chọn khoảng thời gian biểu đồ hoạt động | Select activity chart date range | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g6.dashboard.activity.chartAria` | Biểu đồ hoạt động hệ thống {{range}} qua | System activity chart over the last {{range}} | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g6.dashboard.activity.seriesLogins` | Lượt đăng nhập | Sign-ins | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g6.dashboard.activity.seriesCompletions` | Lượt hoàn thành học tập | Completed learning items | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g6.dashboard.activity.seriesPublished` | Case xuất bản | Published cases | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g6.dashboard.activity.emptyRange` | Chưa có hoạt động nào phát sinh trong khoảng thời gian này. | No activity recorded in this time window. | APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 025 |
| `g1.errors.emailInvalid` | Nhập địa chỉ email hợp lệ. | Enter a valid email address. | APPROVED | PO | 2026-12-13 | PR125 registration QA |
| `g1.errors.emailSuggestion` | Bạn muốn dùng {{email}}? | Did you mean {{email}}? | APPROVED | PO | 2026-12-13 | PR125 registration QA |
| `g1.errors.studentCodeFormat` | MSSV phải gồm đúng 11 chữ số. | The student ID must contain exactly 11 digits. | APPROVED | PO | 2026-12-13 | PR125 registration QA |
| `g1.errors.studentCodeTaken` | MSSV này đã được sử dụng. | This student ID is already in use. | APPROVED | PO | 2026-12-13 | PR125 registration QA |
| `g2.materials.downloadOriginal` | Tải tệp gốc | Download original | APPROVED | PO | 2026-12-16 | GĐ0 · D9 · DBS304 |
| `g2.materials.downloadFailed` | Không tải được tệp gốc. Vui lòng thử lại. | Could not download the original file. Please try again. | APPROVED | PO | 2026-12-16 | GĐ0 · D9 · DBS304 |
| `g2.sectionCode` | Mã lớp học phần | Section code | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.semester` | Học kỳ | Semester | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.sectionLabel` | Lớp {{code}} | Section {{code}} | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.termLabel` | HK{{number}} | Semester {{number}} | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.summer` | Hè | Summer | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.selectTerm` | Chọn học kỳ | Select semester | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.requireOffering` | Nhập mã lớp, chọn học kỳ và năm học. | Enter a section code and select a semester and academic year. | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.invalidSection` | Mã lớp dài tối đa 32 ký tự, bắt đầu bằng chữ hoặc số và chỉ dùng A–Z, 0–9, dấu chấm, gạch dưới hoặc gạch ngang. | Use up to 32 characters starting with a letter or digit. Allowed characters are A–Z, 0–9, dots, underscores and hyphens. | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.duplicateOffering` | Lớp này đã tồn tại trong cùng học kỳ và năm học. | This section already exists for this semester and academic year. | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.openOffering` | Mở lớp hiện có | Open existing section | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.subjects` | Danh mục môn học | Subject catalog | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.subjectName` | Tên môn học | Subject name | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.subjectSearch` | Tìm theo mã hoặc tên môn | Search by subject code or name | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.pickSubject` | Chọn môn học | Select a subject | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.subjectActive` | Cho phép mở lớp | Available for new classes | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.subjectSave` | Lưu môn học | Save subject | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.subjectNew` | Thêm môn học | Add subject | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.subjectSaved` | Đã lưu môn học. | Subject saved. | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.subjectFailure` | Không thể cập nhật danh mục. Vui lòng thử lại. | Could not update the catalog. Try again. | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.subjectUnavailable` | Chưa có môn phù hợp. Hãy kiểm tra từ khóa hoặc liên hệ quản trị viên. | No matching subjects. Check your search or contact an administrator. | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.inviteDuration` | Thời hạn mã mới | New code validity | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.hour1` | 1 giờ | 1 hour | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.hour2` | 2 giờ | 2 hours | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.hour48` | 2 ngày | 2 days | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.hour72` | 3 ngày | 3 days | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.inviteUntil` | Mã hết hạn lúc {{time}} | Code expires at {{time}} | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.inviteExpired` | Đã hết hạn | Expired | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.pathRange` | Mỗi lượt học có từ {{shortest}} đến {{longest}} bước quyết định. | Each learning path includes {{shortest}} to {{longest}} decision points. | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.sourceRemoved` | Nguồn không còn khả dụng | Source no longer available | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.unreadableFile` | Không đọc được tệp. Hãy kiểm tra mật khẩu, nội dung văn bản hoặc xuất lại tệp. | Cannot read the file. Check for password protection or missing text, or export it again. | APPROVED | PO | 2026-12-16 | PR #137 · V24 |
| `g2.retryProcessing` | Đã lưu tệp. Chưa xử lý được, hãy thử lại sau. | File saved. Processing failed. Try again later. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | EduBranch V24 preview |
| `g2.materials.scan.singleLecturePolicy` | Mỗi tệp chỉ chứa một bài giảng. Không tải cả chương, sách hoặc PDF quá 30 trang. Hệ thống sẽ dừng nếu tài liệu vượt phạm vi. | Upload one lecture per file. Processing stops for whole chapters, books or PDFs over 30 pages. | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.rejectedScopeReason` | Đã tự động hủy xử lý: Phát hiện tệp vượt phạm vi 1 bài giảng (gộp nhiều chương hoặc cả cuốn sách/giáo trình). Vui lòng tách riêng từng bài giảng. | Processing cancelled automatically: File exceeds single-lecture scope (multi-chapter compilation or full textbook). Please upload one lecture per file. | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.badgeOcrFull` | OCR {{pages}} trang | OCR {{pages}} pages | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.badgeOcrHybrid` | OCR {{ocr}}/{{total}} trang | OCR {{ocr}}/{{total}} pages | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.durationDone` | Quét {{duration}} | Scanned in {{duration}} | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.stageQueued` | Đang xếp hàng quét bài giảng | Queued for lecture scan | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.stageDownloading` | Bước 1/4 · Đang nạp tệp từ kho lưu trữ | Step 1/4 · Loading file from storage | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.stageParsing` | Bước 2/4 · Đang đọc cấu trúc văn bản bài giảng | Step 2/4 · Extracting lecture text structure | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.stageParsingPages` | Bước 2/4 · Đang đọc văn bản trang {{current}}/{{total}} | Step 2/4 · Reading text page {{current}}/{{total}} | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.stageOcr` | Bước 2/4 · Đang nhận dạng chữ OCR trang {{current}}/{{total}} | Step 2/4 · Running OCR on page {{current}}/{{total}} | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.stageScopeAndChunk` | Bước 3/4 · Kiểm tra phạm vi bài giảng | Step 3/4 · Checking lecture scope | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.stageEmbedding` | Bước 4/4 · Lập chỉ mục tài liệu | Step 4/4 · Indexing material | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.slaNative` | Mục tiêu quét ≤ 15 giây | Scan target ≤ 15s | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.slaOcr` | Mục tiêu OCR ≤ 90 giây | OCR target ≤ 90s | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.tabsLabel` | Chế độ xem kết quả quét bài giảng | Lecture scan result views | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.tabOverview` | Tổng quan | Overview | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.tabChunks` | Các đoạn nguồn ({{count}}) | Source passages ({{count}}) | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.singleLectureVerified` | Đã kiểm tra phạm vi | Scope checked | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.modeNative` | Trích xuất văn bản gốc | Native digital text | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.modeOcrHybrid` | OCR kết hợp ({{ocr}}/{{total}} trang) | Hybrid OCR ({{ocr}}/{{total}} pages) | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.modeOcrFull` | OCR toàn văn ({{pages}} trang) | Full OCR ({{pages}} pages) | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.openInStudio` | Đưa vào AI Studio | Open in AI Studio | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.metricTime` | Thời gian quét | Scan duration | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.slaTarget` | Chuẩn ≤ {{seconds}} giây | Standard ≤ {{seconds}}s | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.metricVolume` | Nội dung đã đọc | Extracted content | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.pagesValue` | {{count}} trang | {{count}} pages | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.wordsAndChunks` | {{words}} từ · {{chunks}} đoạn nguồn | {{words}} words · {{chunks}} passages | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.metricAdaptiveDepth` | Độ sâu nhánh tình huống | Adaptive branching depth | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.adaptiveDepthDefault` | Tự thích ứng theo độ sâu bài giảng | Adapts naturally to lecture depth | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.adaptiveDepthHint` | Mỗi quyết định dựa trên nội dung đã đọc được từ tài liệu. | Each decision draws on readable material from the lecture. | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.outlineTitle` | Dàn ý bài giảng ({{count}} mục) | Lecture outline ({{count}} sections) | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.conceptsTitle` | Khái niệm chính | Key concepts | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.scopeRejectedTitle` | Tài liệu bị hủy do vượt phạm vi 1 bài giảng | Cancelled: file exceeds single-lecture scope | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `ragInspector.overview.scopeRejectedHint` | Hãy tách riêng từng bài giảng rồi tải lại. PDF tối đa 30 trang. | Split the file by lecture and upload again. PDFs can have up to 30 pages. | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.processingBudget` | Đang hoàn tất xử lý | Finishing processing | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.readText` | Xem văn bản | View text | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.inspect` | Xem nguồn | View sources | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.materials.scan.back` | Quay lại tài liệu | Back to materials | APPROVED | Codex (PO ủy quyền) | 2026-12-17 | V25 OCR · PO delegated copy review in chat |
| `g2.courses.details.remove` | Gỡ khỏi lớp | Remove | APPROVED | Chủ dự án EduBranch | 2026-12-17 | PR #146, PO duyệt 13 nội dung VI/EN trong phiên làm việc |
| `g2.courses.details.removeNamed` | Gỡ khỏi lớp · {{name}} | Remove {{name}} from class | APPROVED | Chủ dự án EduBranch | 2026-12-17 | PR #146, PO duyệt 13 nội dung VI/EN trong phiên làm việc |
| `g2.courses.details.removeConfirm` | Gỡ {{name}} ({{email}}) khỏi lớp? Bài làm và tài khoản vẫn được giữ lại. | Remove {{name}} ({{email}}) from this class? Their work and account will be kept. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | PR #146, PO duyệt 13 nội dung VI/EN trong phiên làm việc |
| `g2.courses.details.removed` | Đã gỡ {{name}} khỏi lớp. | Removed {{name}} from the class. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | PR #146, PO duyệt 13 nội dung VI/EN trong phiên làm việc |
| `g2.courses.details.removeFailed` | Chưa gỡ được sinh viên. Hãy tải lại danh sách. | Could not remove the student. Reload the roster. | APPROVED | Chủ dự án EduBranch | 2026-12-17 | PR #146, PO duyệt 13 nội dung VI/EN trong phiên làm việc |
| `g2.materials.toast.success` | Thành công | Success | APPROVED | Chủ dự án EduBranch | 2026-12-17 | PR #146, PO duyệt 13 nội dung VI/EN trong phiên làm việc |
| `g2.materials.toast.failure` | Thất bại | Failed | APPROVED | Chủ dự án EduBranch | 2026-12-17 | PR #146, PO duyệt 13 nội dung VI/EN trong phiên làm việc |
| `g2.materials.scan.loadFile` | Nạp tệp | Load file | APPROVED | Chủ dự án EduBranch | 2026-12-17 | PR #146, PO duyệt 13 nội dung VI/EN trong phiên làm việc |
| `g2.materials.scan.readPages` | Đọc văn bản và OCR khi cần | Read text and run OCR if needed | APPROVED | Chủ dự án EduBranch | 2026-12-17 | PR #146, PO duyệt 13 nội dung VI/EN trong phiên làm việc |
| `g2.materials.scan.checkScope` | Kiểm tra phạm vi bài giảng | Check lecture scope | APPROVED | Chủ dự án EduBranch | 2026-12-17 | PR #146, PO duyệt 13 nội dung VI/EN trong phiên làm việc |
| `g2.materials.scan.indexFile` | Lập chỉ mục tài liệu | Index document | APPROVED | Chủ dự án EduBranch | 2026-12-17 | PR #146, PO duyệt 13 nội dung VI/EN trong phiên làm việc |
| `g2.materials.scan.finished` | Hoàn tất | Complete | APPROVED | Chủ dự án EduBranch | 2026-12-17 | PR #146, PO duyệt 13 nội dung VI/EN trong phiên làm việc |
| `g2.materials.scan.waiting` | Chờ xử lý | Waiting | APPROVED | Chủ dự án EduBranch | 2026-12-17 | PR #146, PO duyệt 13 nội dung VI/EN trong phiên làm việc |
