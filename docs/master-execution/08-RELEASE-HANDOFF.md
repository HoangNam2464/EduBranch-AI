# EDUBRANCH MASTER EXECUTION — 08. RELEASE, TEAM HANDOFF & DEFENSE PLAYBOOK

> - **Document Class**: `[MASTER EXECUTION ORCHESTRATION]`
> - **Mục đích**: Chuẩn hóa lộ trình 6 Giai đoạn sau khi hoàn thiện code các Spec (`BLOCK 05` & `BLOCK 06`) để đưa sản phẩm về một repository sạch duy nhất trên ổ `D:`, khôi phục Docker chính (`localhost:5173`), bàn giao cho cả 5 thành viên hiểu code & cập nhật Word/Excel, thực hiện kiểm thử chấp nhận, triển khai online cho Mentor và sẵn sàng bảo vệ ngày **15/12/2026**.

---

## Giai đoạn 1 — Đồng bộ Toàn diện Hệ thống Quản trị Dự án (`BLOCK 05`)

| Hệ thống | Hạng mục Đồng bộ Bắt buộc |
|---|---|
| **GitHub** | Đóng/lưu trữ có comment truy vết cho `PR #102`, `PR #103` (sau khi merge `Spec 019`) và `PR #111` (bảo toàn nhánh/bundle đóng góp của Bảo Hy); giữ `Co-authored-by` đầy đủ; bật Required Status Checks trên Ruleset `25134486` cùng PO (`T9`). |
| **Jira (`EBA`)** | Đối chiếu từng AC của đủ **105 canonical issues (`EBA-1..106`, khuyết `EBA-13`)**; xử lý 11 task `JR-01`, chuẩn hóa `statusCategory` của trạng thái `review`, cập nhật [`JIRA-KEY-MAP.md`](../04_JIRA/JIRA-KEY-MAP.md) khớp 100% thực tế. |
| **Figma** | Đồng bộ hai chiều file `6CtSgJPKo4jCIbB7WwCaWw` với giao diện thực tế (font `Plus Jakarta Sans` + `Inter`, gỡ icon Dark Mode còn sót, cập nhật các màn mới của Phương án D và `MVP-FIGMA-REGISTER.md`). |
| **Spec Kit & Docs** | Khép kín `record.md` của `specs/001..027`, sửa toàn bộ 129 link thoát/gãy, làm sạch ngôn ngữ tài liệu kỹ thuật cuối kỳ như một bản thiết kế thống nhất hoàn chỉnh. |
| **Database** | Kiểm chứng chuỗi tuần tự `V1..V14` chạy sạch từ đầu trên DB mới và nâng cấp an toàn trên DB hiện hữu (`0` bảng cấm, đủ khóa ngoại & chỉ mục). |

---

## Giai đoạn 2 — Hợp nhất Về Một Repository Sạch Duy nhất Trên Ổ `D:` (`BLOCK 05`)

Sau khi toàn bộ nhánh/worktree phụ đã được tích hợp lên `develop` và xác minh đối chiếu với bản sao lưu bất biến:

```text
D:\CAPSTONE_2026\
├── EduBranch-AI\                  ← Repository làm việc chính duy nhất (nhánh develop / main sạch)
│   ├── frontend\
│   ├── backend\
│   ├── ai-service\
│   ├── infrastructure\
│   ├── docs\
│   ├── specs\
│   ├── .github\
│   ├── docker-compose.yml
│   ├── docker-compose.dev.yml
│   └── README.md
├── EduBranch-AI-archive\          ← Lưu trữ git bundle & bản nén lịch sử bất biến
└── EduBranch-AI-evidence\         ← Lưu trữ bằng chứng kiểm thử, ảnh chụp & log QG1–QG7
```

- Không còn hàng chục worktrees phụ hay dependencies nhân bản gây đầy ổ `D:`.
- Không sử dụng ổ `C:`; không mất bất kỳ commit hay đóng góp nào của thành viên.

---

## Giai đoạn 3 — Khôi phục Môi trường Docker Chính (`localhost:5173` — `BLOCK 05`)

1. Sao lưu snapshot volume PostgreSQL chính (`casetree-ai_postgres_data`) ra tệp `.dump` kiểm chứng được trên `D:\CAPSTONE_2026\EduBranch-AI-archive\`.
2. Đối chiếu và đồng bộ an toàn checksum bảng `schema_migrations` (xử lý lệch checksum `V6` nếu có bằng kịch bản đối chiếu chuẩn, **tuyệt đối không xóa volume DB**).
3. Build lại toàn bộ 6 Docker images từ commit `develop` đã nghiệm thu, áp dụng tuần tự các migrations mới (`V9..V14`).
4. Khôi phục cổng truy cập thống nhất chuẩn của nhóm tại **`http://localhost:5173`** (`6/6` dịch vụ `Healthy`).
5. Thu dọn các container QA tạm thời sau khi đã lưu trọn vẹn bằng chứng sang `EduBranch-AI-evidence\`.

---

## Giai đoạn 4 — Bàn giao Cho Toàn bộ 5 Thành viên & Đồng bộ Word / Excel (`BLOCK 06`)

- **Bàn giao kỹ thuật theo cá nhân** (kèm hướng dẫn kéo code mới nhất, chạy Docker 1 lệnh, danh sách file/API/màn hình phụ trách, các điểm đã nâng cấp so với code cũ và câu hỏi vấn đáp dự kiến):
  1. **Nguyễn Hoàng Nam**: Kiến trúc tổng thể, AI/RAG Pipeline, Grounded Generation, Challenge Support, Rubric & Quản trị chất lượng.
  2. **Nguyễn Đức Anh**: NestJS Gateway, Auth/OAuth/RBAC, Rate Limiter, Course/Material/MinIO, Migrations `V1..V14`, Case Versioning & Admin APIs.
  3. **Nguyễn Đức Hướng**: Giao diện Public/Auth/Password Reset, Courses/Materials/RAG Source Inspector `02.7`, AI Studio, Review Study, Lecturer Feedback + AI Assist, Statistics, Rubric & Admin Pages.
  4. **Nguyễn Đức Bảo Hy**: `AppShell`, hệ thống định tuyến `paths.ts`, i18n `VI/EN`, ReactFlow Tree Editor, Branching Case Player 3 pha, Student Desk, Profile & Admin Dashboard Chart.
  5. **Ngọc Đức**: Bộ tài liệu Word (SRS, SAD, Database/ERD, Test Report, User Guide) và Excel (Task Tracking, Test Cases, Traceability Matrix) cập nhật khớp 100% với sản phẩm hoàn chỉnh.

---

## Giai đoạn 5 — Checklist 11 Hạng mục Kiểm thử Chấp nhận Toàn Hệ thống (`BLOCK 06`)

- [ ] 1. Kiểm thử toàn bộ chức năng vai trò **Admin** trên trình duyệt thật.
- [ ] 2. Kiểm thử toàn bộ chức năng vai trò **Lecturer** trên trình duyệt thật.
- [ ] 3. Kiểm thử toàn bộ chức năng vai trò **Student** trên trình duyệt thật.
- [ ] 4. Kiểm thử **AI & RAG** bằng giáo trình PDF/DOCX thật và LLM thật (cả Gemini chính & OpenAI dự phòng).
- [ ] 5. Kiểm thử **Google Login, Microsoft Login** và luồng nhận **Email thật** (Reset mật khẩu & Nhắc hạn).
- [ ] 6. Kiểm thử **bảo mật, RBAC, chống IDOR, chống giả mạo IP & cô lập `PUBLISHED`-only (`INV-01`)**.
- [ ] 7. Kiểm thử **hiệu năng & nhiều người truy cập đồng thời** (`QA-016`).
- [ ] 8. Kiểm thử **responsive (`1024–1920px` + `390px` trang chủ), trợ năng WCAG 2.1 AA (`QA-018`) & song ngữ `VI/EN`**.
- [ ] 9. Kiểm thử **cài đặt mới từ repository sạch (`clean-room install`)**.
- [ ] 10. Kiểm thử **sao lưu và khôi phục dữ liệu PostgreSQL / MinIO (`backup & restore drill`)**.
- [ ] 11. **UAT với người dùng thật (`QA-017`)** và sửa dứt điểm mọi lỗi phát sinh theo batch cuối.

---

## Giai đoạn 6 — Triển khai Online (`Pilot Release`) & Sẵn sàng Bảo vệ `15/12/2026` (`BLOCK 06`)

1. Đưa hệ thống lên máy chủ triển khai online có tên miền và **HTTPS/TLS**, cấu hình biến môi trường bảo mật production, nạp bộ dữ liệu mẫu đại học chuẩn chỉnh cho 3 vai trò.
2. Gửi đường dẫn web trực tiếp để **Mentor** đăng nhập và trải nghiệm thực tế mà không cần cài đặt mã nguồn; tiếp nhận góp ý và tinh chỉnh trước ngày bảo vệ.
3. Mở và hợp nhất **Release PR `develop → main`**, gắn tag phiên bản phát hành chính thức.
4. Hoàn thiện kịch bản Demo sống (có phương án dự phòng LLM/mạng), bộ Slide PowerPoint, Word, Excel và bộ câu hỏi – trả lời phản biện hội đồng cho ngày **15/12/2026**.
