# EDUBRANCH MASTER EXECUTION — 02. EXECUTION WORKFLOW & MERMAID DIAGRAMS

> - **Document Class**: `[MASTER EXECUTION ORCHESTRATION]`
> - **Mục đích**: Trực quan hóa bằng Mermaid toàn bộ cơ chế điều phối 6 Blocks, vòng lặp tự thực thi & xử lý findings theo batch, trục tuần tự Database Migration `V9 → V14`, và tiêu chuẩn **Browser First Acceptance**.

---

## 1. Kiến trúc Điều phối Tổng thể Dự án (`Block 01` → `Block 06`)

```mermaid
flowchart TD
  PO["PO — Project Owner\n(Quyết định nghiệp vụ · Cấp quyền Batch G0/G7/QG4/QG6 · Human UAT cuối kỳ)"] --> MC["Master Coordinator\n(Điều phối liên tục Block 01–06 · Tự hành QA sản phẩm · Gom cổng phê duyệt)"]
  MC --> PK["Project Knowledge\n• Proposal V1.2 · PO-SCOPE-DECISIONS\n• Spec Kit · Jira · GitHub · Figma"]
  MC --> ES["Execution State (07-EXECUTION-STATE.yaml)\n• Checkpoint · Findings · Candidate SHA-256\n• Tasks · QG1–QG7 · Live Docker URL"]
  PK --> B01["BLOCK 01 — Core Foundation (Spec 019 · V9)"]
  ES --> B01
  B01 --> B02["BLOCK 02 — AI & RAG Completion (Spec 020 · V10)"]
  B02 --> B03["BLOCK 03 — Auth & Course Management (Spec 021 V11 + Spec 022)"]
  B03 --> B04["BLOCK 04 — Learning Experience (Spec 023 V12 + Spec 024 V13 + Spec 025 V14)"]
  B04 --> B05["BLOCK 05 — Synchronization, UI/UX Polish & Cleanup (Spec 026 + Spec 027 Gov)"]
  B05 --> B06["BLOCK 06 — Acceptance, Team Handoff, Pilot Release & Defense 15/12 (Spec 027)"]
  B06 --> Final["Sản phẩm EduBranch AI Hoàn chỉnh\n• Live Website cho Mentor · Bàn giao 5 Thành viên\n• Word/Excel/Slide Đồng bộ · Bảo vệ 15/12/2026"]
```

---

## 2. Vòng lặp Tự Thực thi & Tự Khắc phục Findings Theo Batch (`Autonomous Convergence Loop`)

Agent không dừng hỏi PO giữa các bước kỹ thuật thông thường; khi phát hiện lỗi trong phạm vi đã được cấp quyền `G7`, Agent tự quay lại sửa theo batch và chạy lại kiểm thử + review độc lập cho đến khi đạt chuẩn thực tế:

```mermaid
flowchart TD
  S1["1. Đọc 07-EXECUTION-STATE.yaml & Master Plan"] --> S2["2. Phân tích Spec, Figma & Nghiệp vụ (G0–G6)"]
  S2 --> S3{"3. Đã có quyết định Clarify\n& quyền G7 của PO?"}
  S3 -- "Chưa đủ (Gom thành 1 Batch trình PO;\ntiếp tục việc độc lập khác)" --> Hold["Trình Batch Clarify / G7 cho PO"]
  Hold --> S4
  S3 -- "Đã có G7" --> S4["4. Slice Implementer thực hiện theo Batch (G8 + QG1)"]
  S4 --> S5["5. Build & chạy trên Docker Stack 6 dịch vụ thật"]
  S5 --> S6["6. Browser QA thao tác trực tiếp trên trình duyệt thật (QG3)"]
  S6 --> S7["7. Independent Reviewer kiểm tra độc lập (QG2)"]
  S7 --> Check{"8. Đạt 100% yêu cầu kỹ thuật\n& giao diện thực tế?"}
  Check -- "Chưa đạt (Tự gom Findings -> Implementer sửa -> Rebuild Docker -> Retest)" --> S4
  Check -- "Đạt (QG1–QG3 AGENT AUTONOMOUS BROWSER QA PASS)" --> S8{"9. Đã có quyền QG4 & QG6\ncho gói này chưa?"}
  S8 -- "Chưa có (Chuẩn bị sẵn QG4 dossier, chạy tiếp việc độc lập\nrồi trình 1 Batch Gate duy nhất)" --> Hold
  S8 -- "Đã có quyền" --> S9["10. Commit · Push · PR · GitHub CI (QG5) · Merge · Retest develop (QG7)"]
  S9 --> S10["11. Cập nhật 07-EXECUTION-STATE.yaml & 06-MASTER-COMPLETION-REGISTER.md"]
  S10 -- "Tự động chuyển sang Spec/Block kế tiếp không chờ 'tiếp tục'" --> S1
```

---

## 3. Trục Tuần tự Database Migrations (`V9` → `V14` — Không Xung đột Số Phiên bản)

```mermaid
flowchart LR
  V8["Baseline develop (33d9aea)\nV1..V8 Active"] --> V9["V9 (Spec 019 · Block 01)\nDrop 4 bảng V1 rỗng + Unique Feedback"]
  V9 --> V10["V10 (Spec 020 · Block 02)\ncase_generation_requests +\ndocument_chunks token/model"]
  V10 --> V11["V11 (Spec 021 · Block 03)\nLecturer verification + OAuth accounts +\nPassword reset + Student ID/Dept"]
  V11 --> S22["Spec 022 (Block 03)\n(Dùng cột courses sẵn có,\n0 thêm migration)"]
  S22 --> V12["V12 (Spec 023 · Block 04)\ncase_group_id + parent_case_id +\nversioning lineage"]
  V12 --> V13["V13 (Spec 024 · Block 04)\nis_pivotal trên case_nodes +\nmax_attempts trên cases"]
  V13 --> V14["V14 (Spec 025 · Block 04)\ndue_at + late_policy +\nnotifications & deliveries"]
  V14 --> S26_27["Spec 026 & 027 (Block 05–06)\nUI/UX Polish, Sync, Cleanup,\nMain Docker Restore & Release"]
```

---

## 4. Tiêu chuẩn Kiểm thử 6 Tầng — `Browser First Acceptance`

```mermaid
flowchart TD
  T1["Tầng 1: Source Code Inspection — Kiểm tra logic, bảo mật SQL/RBAC & ranh giới dịch vụ"] --> T2["Tầng 2: Unit Tests — Kiểm tra từng hàm/module (Jest · Pytest · Node test)"]
  T2 --> T3["Tầng 3: Integration & DB Tests — Kiểm tra kết nối thật trên PostgreSQL 16 + pgvector + MinIO (Fail-Closed)"]
  T3 --> T4["Tầng 4: Docker Full Runtime — Dựng khỏe toàn bộ 6 containers (FE · BE · AI · PG16 · Redis · MinIO)"]
  T4 --> T5["Tầng 5 [TRỌNG TÂM — AGENT AUTONOMOUS QA]: Browser Live End-to-End\n• Đăng nhập / Đăng xuất / Đăng nhập lại · PDF & DOCX thật · CRUD / Lọc / Phân trang / Modal\n• VI/EN · Đủ 1024/1280/1440/1920px (+390px) · Reload F5 · Regression luồng cũ"]
  T5 --> T6["Tầng 6 [TÁCH BIỆT TRUNG THỰC]: Human UAT (QA-017) & Mentor Pilot Acceptance\n(Chỉ ghi nhận khi người dùng thật / PO / Mentor trực tiếp trải nghiệm)"]
```

> [!IMPORTANT]
> **Nguyên tắc bắt buộc**: Bốn tầng đầu bảo vệ chất lượng kỹ thuật nhưng **tuyệt đối không thay thế Tầng 5 và Tầng 6**. Nếu giao diện thiếu nút thao tác, gãy luồng, sai ngôn ngữ hoặc mất dữ liệu sau khi tải lại trang thì chức năng đó **CHƯA ĐẠT** dù API trả `200`/`201`.

### Ví dụ Luồng Kiểm thử Thực tế End-to-End Cho `AI Sinh Review Study` (`Spec 020`)

```mermaid
flowchart TD
  A["Giảng viên mở trang /login & đăng nhập thật"] --> B["Tạo khóa học mới có Mã môn học"]
  B --> C["Tải tệp giáo trình PDF/DOCX thật"]
  C --> D["Chờ RAG xử lý COMPLETED & mở màn 02.7 đọc nội dung từng chunk"]
  D --> E["Mở AI Studio 3 bước"]
  E --> F["Chọn chế độ Review Study & chọn tài liệu nguồn"]
  F --> G["AI (Gemini/OpenAI thật) sinh nháp bối cảnh & vấn đề bám nguồn"]
  G --> H["Giảng viên rà soát, chỉnh sửa nội dung"]
  H --> I["Chuyển trạng thái DRAFT -> REVIEWED -> APPROVED -> PUBLISHED"]
  I --> J["Sinh viên đăng nhập thật & tham gia lớp bằng mã mời"]
  J --> K["Đọc đề bài Review Study & nộp phân tích + giải pháp + lập luận"]
  K --> L["Giảng viên mở hàng đợi 04.1 -> 04.2b, bấm AI gợi ý (nếu ở Spec 024), sửa & gửi nhận xét"]
  L --> M["Sinh viên mở màn 06.3 đọc nhận xét giảng viên & tham gia phản biện AI 2 vòng"]
  M --> N["Sinh viên viết & nộp bài phản tư tổng kết"]
  N --> O["Tải lại trang (F5) & chuyển đổi VI/EN kiểm tra toàn bộ dữ liệu lưu bền vững"]
```

---

## 5. Kiến trúc Triển khai Online Mục tiêu (`BLOCK 06 — Pilot Release cho Mentor`)

*(Lưu ý: Đây là kiến trúc mục tiêu của `BLOCK 06`, tách biệt rõ với trạng thái local Docker hiện tại cho tới khi hoàn tất triển khai thực tế).*

```mermaid
flowchart TD
  Admin["Quản trị viên"] --> Online["EduBranch AI Online\n(Domain + HTTPS Reverse Proxy)"]
  GV["Giảng viên / Mentor"] --> Online
  SV["Sinh viên"] --> Online
  subgraph DockerHost["Máy chủ Triển khai Docker (6 Dịch vụ)"]
    Web["Frontend SPA (React 19 / Nginx)"] --> Gateway["Backend Gateway (NestJS 10 :8080)"]
    Gateway --> FastAPI["Internal FastAPI AI (:8000 Docker-only)"]
    Gateway --> PG["PostgreSQL 16 + pgvector"]
    Gateway --> MinIO["MinIO Object Storage"]
    Gateway --> Redis["Redis 7"]
  end
  Online --> Web
```

---

## 6. Trình tự 4 Giai đoạn Hậu `Spec 027` (`System Cleanup Trước Product Experience` — PO `2026-12-07`)

Chi tiết đầy đủ quy định tại [`12-SYSTEM-CLEANUP-AND-PRODUCT-EXPERIENCE-ROADMAP.md`](12-SYSTEM-CLEANUP-AND-PRODUCT-EXPERIENCE-ROADMAP.md):

```mermaid
flowchart TD
  G1["GIAI ĐOẠN 1: Final Four Jira Tasks\n(EBA-101 · EBA-105 · EBA-82 · EBA-106)\n+ Ghi nhận 13-PRODUCT-EXPERIENCE-BACKLOG.md"] --> Stop1{"Điểm dừng bàn giao\n& PO phê duyệt Cleanup Manifest"}
  Stop1 --> G2["GIAI ĐOẠN 2: System Cleanup & Consolidation\n(Code · Git/PR · DB/MinIO · Docker · Workspace)"]
  G2 --> G3["GIAI ĐOẠN 3: Clean Product Baseline\n(localhost:5173 · 3 Roles Live · Disk Delta)"]
  G3 --> Stop2{"PO nghiệm thu Clean Baseline\n& cấp quyền mở Giai đoạn 4"}
  Stop2 --> G4["GIAI ĐOẠN 4: Product Experience & Business Validation\n(Pedagogical UX · Tinh giản chữ · AI/RAG Clarity · Đồng bộ lại User Guide)"]
```
