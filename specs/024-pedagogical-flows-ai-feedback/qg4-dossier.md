# Hồ sơ Nghiệm thu `QG4` — `BLOCK 04 / Spec 024` (`024-pedagogical-flows-ai-feedback`)

- **Spec / Slice**: `SLICE-06 / Spec 024` (`024-pedagogical-flows-ai-feedback`)
- **Migration**: `backend/migrations/V14__pivotal_nodes_and_attempt_limits.sql` (`is_pivotal` trên `case_nodes`, `max_attempts` trên `cases`)
- **Phạm vi đóng**: `OPT-D C1, C2, C3, C4, C5, C8`, `D6`, `E2`, `BE-A02`, `BE-A09`, `UI-DC-01`, `R05-FA-M01`, `AI-A05`, `06.3 lecturerName`
- **Số tệp trong Allowlist**: `68 / 68` đường dẫn khớp 1-1 với `plan.md` (`0` tệp ngoài phạm vi)
- **Canonical `68`-Path SHA-256 (`qg1/10-sha256-manifest.txt` & `qg2/08-qg2-r2-delta-sha256-l10n-fe.log`)**:
  - **Line-sorted**: `7a98a1f341125656856a6495bb4ca24cd43b0af187c13e593acd461bc81e8189`
  - **Path-sorted**: `45194e9afc85da104e7947acd0b1b170595b9a66cc0f62a9dbbe7332165ce914`
- **Gói Snapshot Bất biến**: `D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-024-2026-12-06\spec-024-verified-snapshot.zip`

---

## 1. Bảng Tổng hợp Cổng Chất lượng (`QG1–QG3`)

| Cổng | Trạng thái | Tóm tắt Bằng chứng Thực chứng |
|---|---|---|
| **`QG1-R2` (Technical Gate)** | **PASS** | `l10n --strict` (`0` lỗi, `2301` EN keys); Backend `lint` + `build` + `unit` (`45/45` suites, `575/575` tests) + Cold-DB PG16 E2E (`V1..V14`, `20/20` suites, `453/453` tests); AI Service `pytest` PG16+MinIO (`843 passed, 3 QA_LIVE skipped, 0 infra skips`); Frontend `lint` + `unit` (`105/105` suites, `404/404` tests) + `build` (`2746` modules). |
| **`QG2-R2` (Independent Review — `dd534a37`)** | **PASS (`4/4 [x]`)** | Kiểm định độc lập toàn bộ `68` tệp + thử nghiệm đối kháng trực tiếp trên `qg3_backend -> qg3_ai_service -> gemini-3.5-flash` (`SELECT COUNT(*) FROM lecturer_feedback = 0` sau `suggest`, đua đồng thời `3` request `max_attempts = 2` -> `[201, 409, 409]`, `PIVOTAL_REASONING_REQUIRED`, `REASONING_LOCKED_AFTER_REFLECTION`). Biên bản: `D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-024-2026-12-06\qg2\{qg2-independent-review-report.md, qg2-r2-delta-review.md}`. |
| **`QG3-R2` (`Agent Autonomous Browser QA` — `9d1be0af`)** | **PASS (`12/12`)** | *(Không ghi nhận là Human UAT / PO trực tiếp nghiệm thu).* Đã kiểm thử thao tác thật trên Chrome (`http://127.0.0.1:55175`, bundle `index-BKV3DNjH.js`), khắc phục triệt để 2 lỗi UI vòng 1 (`05.9` hiển thị `lecturerName` + `feedbackText`; `04.1` huy hiệu & bộ lọc `"Đã phản hồi"` khớp KPI 1-1), kiểm chứng live `gemini-3.5-flash` nháp nhận xét định tính `7.3s`, `UI-DC-01` (`0` lời gọi `GET /courses/:id` `403`), `0px` tràn ngang (`1024px–1920px`), `VI/EN` đơn ngữ chuẩn xác. `11` ảnh chụp lưu tại `D:\CAPSTONE_2026\EduBranch-AI-evidence\spec-024-2026-12-06\qg3-browser\`. |
| **`QG4` & `L10N Release`** | **AWAITING PO APPROVAL** | Chờ Product Owner phê duyệt `30` khóa tiếng Anh `PROPOSED` bên dưới và cấp `QG4 + QG6` cho lô `Spec 021–025`. |

---

## 2. Bảng `30` Khóa Tiếng Anh Mới (`PROPOSED`) Trình PO Phê duyệt (`Spec 024`)

| Key | Tiếng Việt (`vi.json`) | Tiếng Anh đề xuất (`en.json` — `PROPOSED`) |
|---|---|---|
| `caseReview.branching.keyDecisionRequiredHelp` | Khi bật, nút này được gắn nhãn Điểm quyết định then chốt trong Journey Review và sinh viên bắt buộc nhập lập luận khác rỗng trước khi nộp phản tư. | When enabled, this node is highlighted as a pivotal decision point in Journey Review and students must save non-empty reasoning before submitting their reflection. |
| `caseReview.branching.pivotalBadge` | Then chốt | Pivotal |
| `caseReview.branching.maxAttemptsTitle` | Giới hạn số lượt làm bài | Attempt limit |
| `caseReview.branching.maxAttemptsLabel` | Số lượt làm tối đa cho mỗi sinh viên | Maximum attempts per student |
| `caseReview.branching.maxAttemptsPlaceholder` | Để trống = không giới hạn | Leave blank for unlimited |
| `caseReview.branching.maxAttemptsHelp` | Để trống nếu cho phép sinh viên thử lại không giới hạn. Khi giảm trần xuống thấp hơn số lượt sinh viên đã làm, toàn bộ lượt làm lịch sử vẫn được giữ nguyên. | Leave blank to allow unlimited retries. Lowering this ceiling only blocks new retries and preserves every historical attempt. |
| `caseReview.validation.maxAttemptsInvalid` | Số lượt làm tối đa phải là số nguyên từ 1 trở lên hoặc để trống. | Maximum attempts must be an integer of at least 1, or left blank. |
| `g4.queue.caseFilter` | Lọc theo tình huống | Filter by case |
| `g4.queue.allCases` | Tất cả tình huống | All cases |
| `g4.aiSuggest.button` | AI gợi ý nhận xét nháp | Suggest AI draft |
| `g4.aiSuggest.generating` | AI đang soạn nháp… | Drafting suggestion… |
| `g4.aiSuggest.zeroGradingHint` | AI chỉ gợi ý nhận xét chuyên môn định tính (không chấm điểm, không xếp loại) và không tự lưu cho tới khi bạn chỉnh sửa rồi bấm gửi. | AI drafts qualitative commentary only (zero scores or grades) and never saves until you review, edit, and send it. |
| `g4.aiSuggest.draftReady` | Đã điền nháp gợi ý vào ô soạn thảo. Vui lòng rà soát, chỉnh sửa theo đánh giá chuyên môn của bạn rồi bấm gửi. | Draft suggestion inserted into the editor. Review and edit it with your academic judgment before sending. |
| `g4.aiSuggest.failedTimeout` | Trợ lý AI phản hồi quá thời gian chờ. Bạn có thể thử lại hoặc nhập nhận xét trực tiếp. | The AI assistant timed out. You can try again or write your feedback directly. |
| `g4.aiSuggest.failedPolicy` | Bản nháp AI bị chặn do vi phạm quy tắc không chấm điểm. Vui lòng thử lại hoặc nhập nhận xét trực tiếp. | The AI draft was rejected by the Zero-Grading guardrail. Please retry or compose feedback directly. |
| `g4.aiSuggest.failedGeneric` | Không lấy được gợi ý nháp từ AI lúc này. Bạn có thể thử lại hoặc nhập nhận xét trực tiếp. | Could not generate an AI draft right now. Please retry or write your feedback directly. |
| `g5.player.confirmAdvance` | Xác nhận phương án & Xem diễn biến tiếp theo | Confirm choice & see what happens next |
| `g5.player.maxAttemptsLabel` | Giới hạn lượt làm | Attempt limit |
| `g5.player.maxAttemptsUnlimited` | Không giới hạn | Unlimited |
| `g5.player.maxAttemptsValue` | {{used}} / {{max}} lượt | {{used}} / {{max}} attempts |
| `g5.player.maxAttemptsReached` | Bạn đã sử dụng hết số lượt làm tối đa ({{max}} lượt) cho tình huống này. Các lượt làm trước vẫn mở để xem lại. | You have reached the maximum number of attempts ({{max}}) for this case. Your completed attempts remain available to review. |
| `g5.review.pivotalBadge` | Điểm quyết định then chốt · Bắt buộc lập luận | Pivotal decision · Reasoning required |
| `g5.review.pivotalShort` | Bắt buộc lập luận | Reasoning required |
| `g5.review.pivotalRequiredBanner` | Vui lòng lưu lập luận cho tất cả {{count}} điểm quyết định then chốt trước khi chuyển sang bước phản tư. | Please save reasoning for all {{count}} pivotal decision points before moving to reflection. |
| `g5.review.reasoningNonEmpty` | Vui lòng nhập nội dung lập luận (tối đa {{max}} ký tự). | Please enter non-empty reasoning (up to {{max}} characters). |
| `g5.review.lockedAfterReflection` | Lập luận đã được khóa bất biến sau khi nộp bài phản tư tổng kết. | Reasoning is locked and read-only after submitting your post-journey reflection. |
| `g5.review.lecturerFeedbackCardTitle` | Nhận xét chuyên môn từ Giảng viên | Qualitative feedback from Lecturer |
| `g5.review.lecturerFeedbackBy` | Giảng viên phản hồi: {{name}} | Reviewed by: {{name}} |
| `g5.reflection.pivotalMissingError` | Còn điểm quyết định then chốt chưa có lập luận trong Journey Review. Vui lòng quay lại bổ sung trước khi nộp phản tư. | At least one pivotal decision point is missing reasoning in Journey Review. Please complete it before submitting your reflection. |
| `g5.history.feedbackBadge` | Đã có nhận xét GV | Lecturer feedback |

---

## PO QG4 Approval Record (2026-12-07)
- **PO L10N Approval**: Approved all 30 Spec 024 English keys (APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 024).
- **PO QG4 Verdict**: PASS WITH CONDITIONS (consolidated batch authorization on 2026-12-07; Figma live comparison remains BLOCKED on workspace quota; OpenAI Cloud provider live test remains BLOCKED pending OPENAI_API_KEY; Agent Autonomous Browser QA is strictly recorded separately from Team QA and Human UAT).