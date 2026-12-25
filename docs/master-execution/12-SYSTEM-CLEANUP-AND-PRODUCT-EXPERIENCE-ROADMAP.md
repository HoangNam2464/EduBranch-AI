# EDUBRANCH MASTER EXECUTION — 12. SYSTEM CLEANUP & PRODUCT EXPERIENCE ROADMAP

> - **Document Class**: `[MASTER EXECUTION ORCHESTRATION]`
> - **Ngày thiết lập**: `2026-12-07`
> - **Nguồn gốc phê duyệt**: Chỉ thị trực tiếp của Product Owner (**Nguyễn Hoàng Nam**) ngày `07/12/2026` (`BỔ SUNG QUY TRÌNH — SYSTEM CLEANUP TRƯỚC PRODUCT EXPERIENCE` & `FINAL FOUR JIRA TASKS COMPLETION`).
> - **Nguyên tắc bắt buộc**: Thực thi tuần tự 4 giai đoạn dưới đây; **tuyệt đối không triển khai thay đổi diện rộng thuộc Giai đoạn 4 trước khi hoàn tất và nghiệm thu Giai đoạn 1 → Giai đoạn 2 → Giai đoạn 3**.

---

## Tổng quan Trình tự Thực thi 4 Giai đoạn (`Post-Spec-027 Finalization Sequence`)

```mermaid
flowchart LR
  P1["GIAI ĐOẠN 1\nFinal Four Jira Tasks\n(EBA-101 · EBA-105 · EBA-82 · EBA-106)"] --> P2["GIAI ĐOẠN 2\nSystem Cleanup & Consolidation\n(Code · Git/PR · DB/MinIO · Docker · Docs)"]
  P2 --> P3["GIAI ĐOẠN 3\nClean Product Baseline\n(localhost:5173 · 3 Roles Live · Disk Delta)"]
  P3 --> P4["GIAI ĐOẠN 4\nProduct Experience & Business Validation\n(Pedagogical UX · Copy · AI/RAG Clarity)"]
```

---

## GIAI ĐOẠN 1 — FINAL FOUR JIRA TASKS (`EBA-101`, `EBA-105`, `EBA-82`, `EBA-106`)

1. **`EBA-101` (`BE-034`: Google & Microsoft OAuth Sign-In)** & **`EBA-105` (`QA-023`: Test Suite for Google & Microsoft OAuth Sign-In)**:
   - Kế thừa và siết chặt bảo mật implementation `Spec 021` (`PR #116`): OAuth Authorization Code + ràng buộc `state` chống Login-CSRF ở cả Backend và trình duyệt (`sessionStorage`), chống tự động hợp nhất tài khoản trùng email (`A4` xác minh quyền sở hữu qua mật khẩu hoặc liên kết email 1 lần), giảng viên mới bắt buộc qua cổng `PENDING` chờ Admin xác minh (`A1`), không bao giờ cấp quyền `ADMIN` qua OAuth, khóa tài khoản thu hồi phiên và chặn đăng nhập OAuth ngay lập tức, đồng nhất JWT & phiên `Remember Me` (`8h` / `30d`), xử lý hủy đăng nhập (`error=access_denied`) & lỗi nhà cung cấp không lộ chi tiết nội bộ.
   - Chạy đầy đủ unit tests, real-PG16 local-OIDC/SMTP E2E tests và kiểm thử nút đăng nhập trên trình duyệt thật (`VI/EN`).
   - **Ranh giới trung thực**: Chỉ chuyển `EBA-101` / `EBA-105` sang `Done` sau khi PO cung cấp cấu hình Google Cloud & Microsoft Entra thực tế trong `.env` local và xác minh Cloud Live OAuth thành công trên trình duyệt thật.
2. **`EBA-82` (`QA-017`: User Acceptance Testing Execution & Defect Triage)**:
   - Thực hiện lượt duyệt đóng vai người dùng mới lần đầu cho cả 3 vai trò (`Giảng viên`, `Sinh viên`, `Quản trị viên`) trên `http://localhost:5173` bằng trình duyệt thật; ghi nhận rõ là **`Expert Review / Agent Autonomous Browser QA`**, không thay thế người dùng thật.
   - Phân loại và sửa ngay các lỗi chặn trực tiếp Acceptance Criteria / UAT trong phạm vi được cấp quyền; đưa các đề xuất cải thiện trải nghiệm diện rộng vào [`13-PRODUCT-EXPERIENCE-BACKLOG.md`](13-PRODUCT-EXPERIENCE-BACKLOG.md).
   - Chuẩn bị bộ kịch bản [`HUMAN-UAT-READINESS-PACK.md`](../qa/HUMAN-UAT-READINESS-PACK.md) theo **mục tiêu người dùng (goal-driven)**, không chỉ dẫn trước từng nút bấm gây thiên lệch đánh giá khả năng sử dụng.
   - **Ranh giới trung thực**: Giữ `EBA-82` chưa `Done` cho đến khi có biên bản Human UAT người thật và chữ ký nghiệm thu của PO.
3. **`EBA-106` (`QA-024`: Test Case Documents & User Guide)**:
   - Hoàn thiện tài liệu Test Case tiếng Việt cho `FE-023..FE-032` và `BE-029..BE-034` (truy vết đầy đủ với Phương án D `Specs 019–027`, phân biệt rõ `PASS (Thực thi thật)`, `PASS (Mock / Local OIDC)`, `BLOCKED`, `SKIPPED`, `NOT VERIFIED`) tại [`QA-024-TEST-CASES-FE023-032-BE029-034.md`](../qa/QA-024-TEST-CASES-FE023-032-BE029-034.md).
   - Biên soạn [`USER-GUIDE.md`](../USER-GUIDE.md) tiếng Việt cho 3 vai trò (`Giảng viên`, `Sinh viên`, `Quản trị viên`) theo mục tiêu nghiệp vụ kèm ảnh chụp màn hình từ bản build thật tại `http://localhost:5173`.
   - Bảo toàn nguyên vẹn gói tài liệu học thuật nộp ngày `06/12/2026` (`D:/CAPSTONE_2026/DOCUMENTATION-SUBMISSION-2026-12-06.zip`).
   - **Ranh giới trung thực**: Chờ PO duyệt trực tiếp tài liệu trước khi chuyển `EBA-106` sang `Done` (theo đúng AC #4 trên Jira).

---

## GIAI ĐOẠN 2 — SYSTEM CLEANUP & CONSOLIDATION (Thực hiện sau khi hoàn tất Giai đoạn 1)

> **Điểm dừng an toàn**: Chỉ thực hiện Giai đoạn 2 sau khi PO tiếp nhận bàn giao Giai đoạn 1 và phê duyệt **Cleanup Manifest** cho các thao tác xóa không thể tự tái tạo.

### A. Source Code & File Cleanup
- Rà soát toàn bộ `D:/CAPSTONE_2026/EduBranch-AI`: xác định và loại bỏ code chết, component/route/service dư thừa, dependencies/imports không còn dùng, file thử nghiệm, script tạm thời và bản nháp trùng lặp.
- Kiểm tra đầy đủ tham chiếu tĩnh, runtime, cấu hình, dynamic imports, scripts, GitHub Actions CI và tài liệu liên quan trước khi xóa.
- **Bảo vệ bắt buộc**: Không xóa test suites hợp lệ, migrations `V1..V15` đã áp dụng hoặc tài liệu bắt buộc chỉ vì chúng không được gọi trực tiếp trong runtime.

### B. GitHub & Git Cleanup
- Kiểm kê toàn bộ branches local/remote và Pull Requests từ đầu dự án: phân loại nhánh đã merge, nhánh bị thay thế, nhánh hết giá trị sử dụng và nhánh còn đóng góp chưa tích hợp.
- Xử lý các PR cũ tồn đọng theo quyết định của PO; bảo toàn 100% lịch sử commit, tác giả và đóng góp thành viên; **cấm rewrite Git history hoặc force-push**; giữ `develop` mới nhất, `main` và các nhánh còn mục đích rõ ràng.

### C. Database & Data Cleanup
- Kiểm kê toàn bộ PostgreSQL databases/schemas, Docker volumes, MinIO buckets, Redis keys và dữ liệu phát sinh từ các đợt QA/Audit/Recovery/UAT trước đây.
- Phân loại 6 nhóm: (1) Dữ liệu nghiệp vụ chính; (2) Dữ liệu người dùng có giá trị; (3) Dữ liệu học thuật có thể sử dụng; (4) Dữ liệu kiểm thử kỹ thuật; (5) Dữ liệu lịch sử cần lưu trữ; (6) Dữ liệu rác có thể loại bỏ.
- Đối chiếu tính toàn vẹn tham chiếu giữa PostgreSQL ↔ `document_chunks` ↔ MinIO objects (`0` file mồ côi, `0` bản ghi tham chiếu gãy).
- **Bảo vệ bắt buộc**: Không tự ý xóa database chính, tài khoản thật, bài làm, nhận xét hoặc lịch sử học tập có giá trị; tuyệt đối không reset database để che giấu lỗi.

### D. Docker & Storage Cleanup
- Kiểm kê toàn bộ containers, images, networks, volumes, build cache và Docker storage; chỉ dọn phần không còn phục vụ dự án sau khi xác minh phụ thuộc và bản sao lưu.
- Giữ stack chính hoạt động ổn định tại `http://localhost:5173`; **cấm dùng `docker system prune` hoặc `docker volume prune` bừa bãi**; không ảnh hưởng Docker resources của dự án khác; **0 byte dữ liệu dự án trên ổ `C:`**; chỉ giữ một repository hoạt động chính duy nhất tại `D:/CAPSTONE_2026/EduBranch-AI`.

### E. Documentation & Workspace Cleanup
- Loại bỏ bản nháp, bản sao và tài liệu trùng lặp không cần thiết; chuyển hồ sơ lịch sử, backup và evidence sang `EduBranch-AI-archive` / `EduBranch-AI-evidence` thay vì để lẫn trong cây mã nguồn đang hoạt động.
- Giữ nguyên bất biến bộ tài liệu nộp ngày `06/12/2026`; duy trì `docs/master-execution/` và `docs/README.md` làm nguồn thông tin chính thức.

### F. Cleanup Manifest & Quyền Hạn An Toàn
- Các thao tác dọn dẹp có thể tái tạo và không rủi ro mất dữ liệu/lịch sử được chủ động thực hiện trong phạm vi quyền đã cấp.
- Mọi thao tác xóa database, volume, remote branch, PR cũ, worktree cũ, evidence hoặc dữ liệu có rủi ro bắt buộc lập thành **1 bảng Cleanup Manifest duy nhất** trình PO duyệt theo batch (nêu rõ: *Đối tượng | Lý do xóa | Trạng thái sử dụng | Dung lượng | Bằng chứng an toàn | Phương án khôi phục*).

---

## GIAI ĐOẠN 3 — CLEAN PRODUCT BASELINE (Đã hoàn tất ngày `2026-12-07` — Điểm dừng chờ PO kiểm tra)

Trạng thái thực thi ngày `2026-12-07`:
1. **Repository duy nhất**: Chỉ còn `D:/CAPSTONE_2026/EduBranch-AI` hoạt động chính trên ổ `D:` (`0` worktree phụ, `0` byte dữ liệu dự án mới trên ổ `C:`); nhánh local rút gọn từ `84 → 5`, nhánh remote rút gọn từ `98 → 22` (`develop`, `main` và `20` nhánh đóng góp gốc của thành viên), toàn bộ `224` refs được bảo toàn trong `EduBranch-AI-all-refs-2026-12-07.bundle` kèm kiểm chứng phục hồi.
2. **Source Code Cleanup (`CM-CODE-01..04`)**: Đã gỡ bỏ `frontend/src/config/devTools.ts`, `scripts/development/start-infra.{ps1,sh}`, dependency `reactflow` (Frontend) và `@nestjs/mapped-types` (Backend), đồng bộ `package-lock.json` và tích hợp qua PR chuẩn Quality Gates.
3. **Database, MinIO & Docker**: Đã sao lưu `pg_dump -Fc` + kiểm chứng `pg_restore` trước khi xóa `37` scratch databases và làm sạch theo giao dịch `98` tài khoản test / `44` khóa học test trong `edubranch_ai` (giữ nguyên vẹn `19` người dùng, `11` khóa học học thuật & demo, `10` tài liệu khớp `1-1` với `10` đối tượng MinIO trong bucket `edubranch-materials`, `82` đoạn trích RAG, `10` tình huống, `20` lượt làm bài phân nhánh, `5` bài nộp nghiên cứu và `6` nhận xét giảng viên). Đã lưu trữ `.tar.gz` và gỡ `6` Docker volumes không gắn container cùng `6` QA images cũ; giữ nguyên BuildKit cache và toàn bộ tài nguyên dự án khác.
4. **Ranh giới trung thực Giai đoạn 1**: Tiếp tục giữ `EBA-101` (`review`), `EBA-105` (`review`), `EBA-106` (`review`) và `EBA-82` (`In Progress`) cho đến khi có Cloud OAuth credentials thực tế, phê duyệt tài liệu của PO và phiên Human UAT người thật.

---

## GIAI ĐOẠN 4 — PRODUCT EXPERIENCE & BUSINESS VALIDATION DIRECTIVE

> **Chỉ kích hoạt sau khi Giai đoạn 3 (`Clean Product Baseline`) đã được nghiệm thu và PO bàn giao quyền triển khai Giai đoạn 4.**
> Hồ sơ đầu vào đã được thu thập sẵn từ Giai đoạn 1 tại [`13-PRODUCT-EXPERIENCE-BACKLOG.md`](13-PRODUCT-EXPERIENCE-BACKLOG.md).

Các trụ cột cải tiến sản phẩm toàn diện trong Giai đoạn 4:
1. **Logic nghiệp vụ giáo dục đại học**: Đảm bảo hành trình dạy & học tình huống (`Course → Material/RAG → AI Case Draft → 4-Step Review/Publish → Student Branching/Review Study → Socratic AI Challenge → Reflection → Qualitative Lecturer Feedback`) mạch lạc, tự nhiên với giảng viên và sinh viên lần đầu tiếp cận.
2. **Cấu trúc phân cấp thông tin & điều hướng**: Đặt nút hành động chính/phụ đúng trọng tâm thị giác, giảm bước chuyển trang thừa, làm rõ trạng thái tiếp theo người dùng cần thực hiện trên từng màn hình.
3. **Giao diện gọn gàng, tinh giản câu chữ & căn chỉnh chuẩn mực**: Cắt bỏ đoạn mô tả dài dòng lặp ý, đồng nhất kích thước/lề/căn hàng của thẻ số liệu, hộp thông tin, bảng dữ liệu và thanh công cụ trên mọi độ phân giải `1024px–1920px` (+ `390px` trang công khai).
4. **Trạng thái xử lý AI & độ phủ nguồn RAG minh bạch**: Hiển thị rõ tiến trình khi AI đang trích xuất tài liệu hoặc đang sinh tình huống so với khi đã hoàn tất/lỗi; giúp giảng viên biết ngay AI đã đọc bao nhiêu tài liệu/đoạn trích (`chunks`) của học phần và mức độ bám nguồn trước khi duyệt xuất bản.
5. **Đồng bộ tài liệu sống sau cải tiến**: Mọi màn hình hoặc luồng thao tác thay đổi trong Giai đoạn 4 bắt buộc chụp lại ảnh thật và cập nhật đồng bộ [`USER-GUIDE.md`](../USER-GUIDE.md) cùng [`QA-024-TEST-CASES-FE023-032-BE029-034.md`](../qa/QA-024-TEST-CASES-FE023-032-BE029-034.md) (tuyệt đối không dùng ảnh/mô tả cũ cho giao diện mới).
