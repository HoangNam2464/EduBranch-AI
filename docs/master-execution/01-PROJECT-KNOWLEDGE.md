# EDUBRANCH MASTER EXECUTION — 01. PROJECT KNOWLEDGE & CANONICAL SSOT MAP

> - **Document Class**: `[MASTER EXECUTION ORCHESTRATION]`
> - **Mục đích**: Cung cấp bản đồ tri thức nghiệp vụ, kiến trúc, dữ liệu và liên kết trực tiếp tới các hồ sơ gốc (SSOT) để mọi Agent nắm trọn bối cảnh dự án trong 1 lần đọc mà không sao chép trùng lặp.

---

## 1. Thứ tự Thẩm quyền Nguồn Chuẩn (`AGENTS.md` Precedence)

1. **Product Baseline & Quyết định PO**:
   - Đề cương chuẩn (`Q5`): `D:/CAPSTONE_2026/EduBranch-AI/docs/C1SE_65-EduBranch-AI-Proposal_V1.2.docx` (`SHA256: a85279c6a227345dee5d29bd7077e751eddfe92d557909e378ce44f309fac917`).
   - Sổ quyết định PO: [`docs/mvp-scope/PO-SCOPE-DECISIONS.md`](../mvp-scope/PO-SCOPE-DECISIONS.md) (bao gồm đầy đủ `OPT-D A1–E6`, `T1–T10`, `Q1–Q9`, `Q19-1..Q19-3`).
   - Kế hoạch tổng thể Phương án D: [`docs/master-execution/OPTION-D-MASTER-PLAN.md`](OPTION-D-MASTER-PLAN.md) & Phụ lục Tự hành QA / Chuyển giao Liên tục tại [`00-MASTER-DIRECTIVE.md §Phần III`](00-MASTER-DIRECTIVE.md) (`2026-12-06`).
2. **Quy chuẩn Điều hành & Kỹ thuật (`[NORMATIVE RULE]`)**:
   - [`AGENTS.md`](../../AGENTS.md) · [`00-project-foundation.md`](../../.agents/rules/00-project-foundation.md) (`FND`) · [`01-ui-design-standards.md`](../../.agents/rules/01-ui-design-standards.md) (`R01`) · [`02-agent-operating-policy.md`](../../.agents/rules/02-agent-operating-policy.md) · [`03-engineering-and-task-standards.md`](../../.agents/rules/03-engineering-and-task-standards.md) · [`docs/workflows/FEATURE-DELIVERY-WORKFLOW.md`](../workflows/FEATURE-DELIVERY-WORKFLOW.md).
3. **Đặc tả Tính năng & Hồ sơ Spec Kit**:
   - `specs/001-*` → `specs/019-*` (và chuỗi kế tiếp `specs/020-*` → `specs/027-*`) cùng 15 tệp [`docs/features/FEATURE-*.md`](../features/).
4. **Kiến trúc, CSDL, AI & Thiết kế Giao diện**:
   - [`DOCUMENTATION-HANDOFF.md`](../DOCUMENTATION-HANDOFF.md) (bản chụp kỹ thuật chuẩn tại baseline `33d9aea` ngày `06/12/2026`).
   - [`ADR-001`](../architecture/ADR-001-TECHNOLOGY-STACK.md), [`ADR-002`](../architecture/ADR-002-FRAMER-MOTION.md), dự thảo [`ADR-003-FULL-COMPLETION-EXTENSIONS.md`](../architecture/ADR-003-FULL-COMPLETION-EXTENSIONS.md) *(đã duyệt Mục `2.1, 2.2` & phần `AI Review Study` của `2.3` cho `Spec 020`; giữ `PROPOSED` cho `Spec 021–025`)*.
   - [`DATA-MODEL.md`](../database/DATA-MODEL.md), [`SERVICE-BOUNDARIES.md`](../architecture/SERVICE-BOUNDARIES.md), [`DECISION-TREE-MODEL.md`](../architecture/DECISION-TREE-MODEL.md), [`RAG-PIPELINE.md`](../ai/RAG-PIPELINE.md), [`REASONING-CHALLENGE-SUPPORT.md`](../ai/REASONING-CHALLENGE-SUPPORT.md), [`05_FIGMA.md`](../05_FIGMA.md) (`file 6CtSgJPKo4jCIbB7WwCaWw`).
5. **Bằng chứng Kiểm toán & Đóng góp Lịch sử**:
   - Báo cáo Kiểm toán Toàn diện & Ma trận Đối chiếu (`06/12/2026`): `D:/CAPSTONE_2026/EduBranch-AI-evidence/audit-baseline-33d9aea-2026-12-06/`.
   - Sao lưu bất biến trước Phương án D (`SLICE-00`): `D:/CAPSTONE_2026/EduBranch-AI-archive/backup-2026-12-06-pre-option-d/`.

---

## 2. Bất biến Nghiệp vụ, Sư phạm & Bảo mật Bắt buộc Giữ Vững

| Mã Bất biến | Quy tắc Thực thi trên Code, DB & Giao diện |
|---|---|
| **`INV-01` (`PUBLISHED`-Only Gate)** | Sinh viên tuyệt đối chỉ truy cập được tình huống `status = 'PUBLISHED'`, kiểm tra trực tiếp trong câu lệnh SQL (`WHERE status = 'PUBLISHED'`), hỗ trợ cả qua khóa học đã ghi danh và qua direct-link (`OPD-001 → A`, `Q19-1 → B`). |
| **`Terminal A` (Decision Tree DAG)** | Đồ thị `BRANCHING_STUDY` không chu trình (DFS 3 màu), mọi node con đi tới được từ `root_node_id`, node quyết định có `2–4` lựa chọn trỏ tới `next_node_id NOT NULL`, và có `>= 1` node kết thúc tường minh (`is_terminal = TRUE`, `0` lựa chọn đi ra). |
| **3-Phase Branching Study** | **Pha 1 (`Experience`)**: đi qua các điểm quyết định (chọn rồi xác nhận theo `OPT-D C1`), **tuyệt đối không hiện `consequence` hay ô nhập lập luận giữa chừng**. **Pha 2 (`Journey Review`)**: mở khóa `consequence`, nhánh thay thế, nhập lập luận hồi cố (`OPT-D C3` bắt buộc ở nút `is_pivotal`) và đọc nhận xét giảng viên (`OPT-D C5`). **Pha 3 (`Reflection & Retry`)**: nộp phản tư; Retry tạo dòng `branching_attempts` mới bất biến (`attempt_number + 1`, giới hạn bởi `max_attempts` `OPT-D C4`). |
| **Zero AI Grading & 2-Round Socratic Cap** | `AI Challenge Support` (tối đa `2` vòng cho cả Branching & Review Study, `CHECK (current_round BETWEEN 0 AND 2)`) và `AI Feedback Assist` (`OPT-D C8`) tuyệt đối không chấm điểm số, phần trăm, xếp loại đạt/trượt hay đúng/sai. Nhận xét chính thức luôn do Giảng viên xác nhận và gửi. |
| **Strict RAG Grounding (`DEC-01 → A` & `T5`)** | Sinh tình huống bằng AI (cả `BRANCHING_STUDY` và `REVIEW_STUDY` `OPT-D C7`) bắt buộc chọn `>= 1` tài liệu `COMPLETED` có `document_chunks` thuộc khóa học; toàn bộ đoạn trích bọc trong `<sources>...</sources>` đã khử thẻ giả mạo; fail-closed khi thiếu nguồn. |
| **Case Lifecycle & Versioning (`D1–D4`)** | Cổng duyệt 4 bước `DRAFT → REVIEWED → APPROVED → PUBLISHED` (có nút lùi `REVIEWED → DRAFT` `FE-A04`). Trên baseline hiện tại (`D5`), Case đã có bài làm bị khóa không về `DRAFT`; từ `Spec 023` (`OPT-D D1–D4`), chỉnh sửa Case đã có sinh viên học bắt buộc nhân bản sang phiên bản mới (`version + 1` ở `DRAFT`) đi qua quy trình duyệt riêng, giữ bất biến phiên bản cũ cho dữ liệu lịch sử. |
| **Service Isolation (`FND §3` & `Q19-3 → A`)** | Trình duyệt chỉ gọi Backend Gateway (`/api/v1/*`). FastAPI AI Service (`/internal/v1/*` kèm `X-Internal-API-Key` so khớp `hmac.compare_digest`) chỉ mở nội mạng Docker theo mặc định (`docker-compose.yml`), dùng `docker-compose.dev.yml` khi phát triển cục bộ. |
| **UI Identity, L10N & Realistic Data** | Light theme Navy `#2A4E7F` / Sky `#00A5F5` (không Dark Mode), font mục tiêu `Plus Jakarta Sans` + `Inter` (`OPT-D T7`), mặc định Tiếng Việt + chuyển đổi `VI/EN` đơn ngữ từng màn hình (`l10n-approval-check.mjs --release` bắt buộc `exit 0`). Dữ liệu seed/kiểm thử phải mang tên học thuật đại học thực tế, không dùng tên rác kiểu `...test`. |

---

## 3. Hồ sơ 5 Thành viên Dự án & Quy tắc Bảo toàn Đóng góp

| Thành viên | Định danh Git / Jira | Phạm vi Phụ trách Chính (Cần bàn giao đọc hiểu & test ở `BLOCK 06`) |
|---|---|---|
| **Nguyễn Hoàng Nam** | `HoangNam2464` / `Nam Hoàng` | Product Owner, Kiến trúc tổng thể, Figma Design System (`DES-001..015`), cốt lõi AI/RAG (`BE-007..015, 027, 033`), điều phối Spec Kit & QA tích hợp. |
| **Nguyễn Đức Anh** | `DucAnh1906` + `<EMAIL_GITHUB_CUA_BAN>` / `Đức Anh Nguyễn` | Backend Gateway NestJS, Auth/RBAC (`BE-001..003, 034`), Course/Material/MinIO (`BE-005`, `OPS-001..003`), Case/Attempt/Review/Feedback/Stats/Admin APIs (`BE-016..032`). *Lưu ý giữ `Co-authored-by` khi selective-port từ nhánh phụ.* |
| **Nguyễn Đức Hướng** | `Myth28-De` / `Hướng Nguyễn` | Frontend Landing/Auth (`FE-002, 024`), Courses/Materials/RAG Inspector (`FE-003..006, 026`), AI Studio & Case Review (`FE-007, 009, 011`), Review Study/Feedback/Stats/Dashboard/Rubric/Admin (`FE-018..020, 022, 027, 029, 032`). |
| **Nguyễn Đức Bảo Hy** | `Baohy-14` / `Baohy Nguyenduc` | Frontend AppShell/Routing/i18n (`FE-023, 025`), ReactFlow Tree Editor (`FE-008, 010`), Branching Player/Journey Review/Reasoning/Retry/Reflection/Challenge UI (`FE-012..017, 021`), Student Desk/Profile/Admin Shell (`FE-028, 030, 031`). |
| **Ngọc Đức** | Jira `Ngoc Duc` | Tài liệu SRS/Word/Excel, Kịch bản kiểm thử, User Guide (`QA-024`/`EBA-106`), thực thi UAT (`QA-017`/`EBA-82`) và Kịch bản Demo/Release Readiness (`QA-019`/`EBA-84`). |
| *(Chưa xác định)* | `THT154 <thangth.23ns@vku.udn.vn>` | Commit lịch sử `f6436a8` — giữ trạng thái **`UNKNOWN`** theo quyết định `Q6` cho tới khi PO xác minh danh tính. |
