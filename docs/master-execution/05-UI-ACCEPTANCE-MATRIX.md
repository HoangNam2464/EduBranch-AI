# EDUBRANCH MASTER EXECUTION — 05. BROWSER FIRST UI ACCEPTANCE MATRIX

> - **Document Class**: `[MASTER EXECUTION ORCHESTRATION]`
> - **Nguyên tắc Tối thượng (`Directive §8`)**: Code `PASS`, Unit Test `PASS`, Build `PASS` và API `PASS` **không đủ** để tuyên bố chức năng hoàn thành. Mọi chức năng có giao diện bắt buộc phải được nghiệm thu trực tiếp trên trình duyệt thật với đầy đủ 6 dịch vụ Docker đang chạy, dữ liệu học thuật thật (không mock API, không dùng tên rác `...test`).

---

## 1. Phân loại 9 Nhãn Trạng thái Nghiệm thu Chuẩn (Cấm Đánh Đồng)

| Nhãn Trạng thái | Ý nghĩa Chính xác | Được coi là Hoàn thành Nghiệm thu? |
|---|---|---:|
| **`CODE IMPLEMENTED`** | Mã nguồn đã viết trong working tree / branch | ❌ Chưa |
| **`UNIT/INTEGRATION PASS`** | Đã chạy qua unit test / HTTP-DB integration test tự động | ❌ Chưa |
| **`BROWSER LIVE PASS`** *(Agent Autonomous QA)* | `Browser QA` đã thao tác đầu-cuối trên Chrome + Docker 6 dịch vụ (đăng nhập/đăng xuất/đăng nhập lại, PDF & DOCX thật, CRUD/lọc/phân trang/modal, reload `F5`, `400`/`403`, `VI/EN`, đủ `1024/1280/1440/1920px`, regression luồng cũ, `0` lỗi console/`5xx`) | ✅ Đạt QA sản phẩm tự hành (`Addendum §1` — **tuyệt đối không đánh đồng với `PO ACCEPTED` hay `Human UAT`**) |
| **`SIMULATED`** | Chạy qua mock/stub/Mailpit cục bộ khi chưa có dịch vụ bên thứ ba thật | ❌ Chưa coi là Live Production PASS |
| **`SKIPPED`** | Bài kiểm thử bị bỏ qua (ví dụ thiếu cờ `QA_LIVE=1`) | ❌ Chưa |
| **`NOT VERIFIED`** | Chưa thực thi hoặc chưa có bằng chứng hợp lệ | ❌ Chưa |
| **`PO ACCEPTED`** | Product Owner đã trực tiếp trải nghiệm trên trình duyệt và xác nhận đạt | ✅ Đạt cổng nghiệm thu PO |
| **`MERGED`** | Đã qua `QG5` (GitHub CI), `QG6` (Merge) và `QG7` (Retest trên `develop`) | ✅ Đã tích hợp chuẩn vào `develop` |
| **`DEPLOYED`** | Đã triển khai lên môi trường Pilot Online (HTTPS) và kiểm chứng truy cập thật | ✅ Sẵn sàng cho Mentor & Bảo vệ |

---

## 2. Mười Hai Bước Kiểm định Bắt buộc Cho Mỗi Chức năng Giao diện (`Checklist 12 Bước — Addendum §2`)

1. Mở trình duyệt thật (Chrome DevTools MCP; dự phòng Playwright headed trên ổ `D:`), truy cập `/login` hoặc `/admin/login`, **đăng nhập, đăng xuất và đăng nhập lại** bằng biểu mẫu thật trên cả 3 vai trò `Admin`, `Lecturer`, `Student`.
2. Đi tới màn hình mục tiêu bằng thanh điều hướng / liên kết / nút chức năng thật của ứng dụng.
3. Thực hiện trọn vẹn thao tác người dùng: bấm nút, nhập liệu, chọn dropdown, mở/đóng modal, thêm, sửa, xóa, tìm kiếm, lọc và phân trang.
4. Tải tài liệu **PDF và DOCX thật** (và kiểm tra từ chối tệp sai chữ ký / vượt cỡ) trên các luồng liên quan đến tài liệu & RAG.
5. Thực hiện đầy đủ các luồng nghiệp vụ `AI`, `RAG`, `Branching Study` và `Review Study` từ đầu đến cuối.
6. Kiểm tra đầy đủ các trạng thái **`loading`**, **`empty`**, **`error`** (có nút thử lại) và **`success`** (toast, KPI, huy hiệu).
7. **Tải lại trang (`F5`)** và đăng nhập lại để chứng minh dữ liệu đã lưu bền vững trong PostgreSQL / MinIO.
8. Kiểm tra dữ liệu không hợp lệ (`400`/`422`) và thiếu quyền truy cập (`401`/`403`) giữa `Admin`, `Lecturer` và `Student`.
9. Chuyển đổi qua lại ngôn ngữ **`VI` ↔ `EN`** ngay trên giao diện: xác nhận 100% đơn ngữ trên mỗi màn hình.
10. Kiểm tra bố cục tại **toàn bộ viewport bắt buộc theo quy chuẩn `R01 §8.2` & `Workflow §5 QG3`**: **`1024px`, `1280px`, `1440px`, `1920px`** (và **`390px`** cho trang công khai/Landing): không tràn ngang, không cắt chữ tiêu đề, không vỡ thẻ.
11. Đối chiếu giao diện với thiết kế Figma đã duyệt (`docs/05_FIGMA.md`), đồng thời **chạy regression các chức năng cũ có khả năng bị ảnh hưởng bởi phần code mới**.
12. Kiểm tra DevTools Console & Network: **`0` lỗi console**, **`0` phản hồi `5xx`**, lưu bằng chứng vào `D:/CAPSTONE_2026/EduBranch-AI-evidence/` và ghi nhãn trung thực `AGENT AUTONOMOUS BROWSER QA` (không ghi thành `Human UAT` hay `PO ACCEPTED`).

---

## 3. Ma trận Nghiệm thu Trực tiếp Toàn Bộ Luồng Nghiệp vụ Sản phẩm

| Mã | Luồng Nghiệp vụ & Vai trò | Kịch bản Thao tác Bắt buộc Trên Giao diện Thật | Block / Spec | Trạng thái Hiện tại (`06/12/2026`) |
|---|---|---|---|---|
| **UIA-01** | **Đăng ký, Đăng nhập Email/MK & Hồ sơ (`00.3–00.5, 09.1–09.2`)** | Nhập họ tên, email, mật khẩu, Mã SV & Khoa (`Spec 021`), đăng ký, đăng nhập lại, đổi tên & ngôn ngữ, reload kiểm tra lưu DB; thử sai mật khẩu & vượt ngưỡng `429`. | Baseline + `Spec 019` + `Spec 021` + `Spec 026` | Core Login/Profile & Anti-spoof `429`: **`MERGED` (`fa78101`, `Spec 019` `QG7 PASS`)** · Mã SV/Khoa & Duyệt GV: `G0–G6 PASS` (`Spec 021`, chờ `G7`) |
| **UIA-02** | **Google Login & Microsoft Login (`#4, #5` — `00.3–00.5`)** | Bấm nút Google / Microsoft, xác thực OAuth thật, chọn vai trò (`Student` hoặc `Lecturer` chờ duyệt), thử trường hợp trùng email bắt xác minh sở hữu (`A4`), vào đúng trang chủ vai trò. | `BLOCK 03` (`Spec 021`) | `G0–G6 PASS` (`Spec 021`, chờ `G7` + OAuth Credentials) |
| **UIA-03** | **Quên mật khẩu, Đặt lại mật khẩu & `Remember Me` (`#6, #7` — `08`)** | Nhập email ở `/forgot-password`, nhận thư thật/Mailpit, mở link token trong hạn, đặt mật khẩu mới, đăng nhập bằng mật khẩu mới; thử token hết hạn; kiểm tra thời hạn phiên khi bật/tắt `Remember Me`. | `BLOCK 03` (`Spec 021`) | `G0–G6 PASS` (`Spec 021`, chờ `G7`) |
| **UIA-04** | **Quản lý Khóa học, Mã môn, Lưu trữ & Khôi phục (`02.1–02.3, 10.5`)** | Tạo khóa học (bắt buộc Mã môn `B1`), sửa, tạo/thu hồi mã mời, lưu trữ khóa học qua hộp thoại xác nhận (`B2`), khôi phục khóa học đã lưu trữ bởi cả GV và Admin (`B5, B6`), tải lại trang. | Baseline + `Spec 022` (`BLOCK 03`) | Tạo/Sửa/Mã mời/Lưu trữ GV: `MERGED` · Mã môn bắt buộc & Khôi phục GV/Admin: `G0–G6 PASS` (`Spec 022`, chờ `G7`) |
| **UIA-05** | **Bàn học Sinh viên & Ghi danh Lớp / Direct-Link (`07.2–07.4`)** | SV nhập mã mời vào lớp có `>= 3` bạn cùng lớp + mở 1 Case `PUBLISHED` qua direct-link chưa ghi danh: kiểm tra Bàn học không lặp thẻ (`BE-A01`), giữ direct-link mà không tự ghi danh (`Q19-1 → B`), kiểm tra `VI/EN` `1024px`. | `BLOCK 01` (`Spec 019`) + `Spec 026` (`UI-SD-01/02`) | **`MERGED` (`fa78101`, `Spec 019` `QG7 PASS`)** *(giữ `UI-SD-01/02` `OPEN` cho `Spec 026`)* |
| **UIA-06** | **Tải Tài liệu PDF/DOCX & Đọc Đoạn trích RAG (`#2` — `02.4–02.7`)** | Tải tệp sai chữ ký (nhận `400`), tải PDF/DOCX thật (`<= 50 MB`), chờ trạng thái `Đã lập chỉ mục`, bấm *"Tải lên lại"* trên tệp `FAILED` (`B3`), mở màn **`02.7` RAG Source Inspector** đọc nội dung từng chunk thật (`#2`). | `Spec 019` (`BLOCK 01`) + `Spec 020` (`BLOCK 02`) + `Spec 022` (`BLOCK 03`) | Upload/50MB: **`MERGED` (`fa78101`)** · **Đọc chunks `02.7` (`#2`, PDF 8 trang `20` chunks + DOCX `16` chunks, tìm kiếm, phân trang, `403` VI/EN)**: **`BROWSER LIVE PASS` (`Spec 020` `QG3`, chờ `QG4/Merge`)** · *"Tải lên lại"* `B3` & `UI-MAT-01`: `Spec 022` |
| **UIA-07** | **AI Sinh `Branching Study`, Sửa Cây & Xuất bản (`07.5–07.7, 03.4–03.7`)** | Mở AI Studio, chọn tài liệu `COMPLETED`, gọi LLM thật sinh cây `Terminal A`, kiểm tra bấm đúp không đẻ bản nháp trùng (`T1`), sửa node/option trên ReactFlow, lùi `REVIEWED → DRAFT` (`FE-A04`), duyệt 4 bước lên `PUBLISHED`. | Baseline (`RCV-01/02`) + `Spec 020` + `Spec 023` | Sinh & Duyệt `Terminal A` + **PostgreSQL Idempotency `case_generation_requests` (`T1`)**: **`BROWSER LIVE PASS` (`Spec 020` `QG3`)** · Nút lùi `DRAFT` (`FE-A04`): `Spec 023` |
| **UIA-08** | **AI Sinh `Review Study` & Duyệt Xuất bản (`#1` — `07.5–07.7, 03.4–03.6`)** | Chọn chế độ `Review Study` trong AI Studio, chọn tài liệu nguồn, AI sinh bối cảnh & vấn đề thật bám nguồn (song song giữ chế độ tạo thủ công `C7`), GV chỉnh sửa, duyệt và xuất bản. | `BLOCK 02` (`Spec 020`) | **`BROWSER LIVE PASS` (`Spec 020` `QG3` — sinh trực tiếp bằng `gemini-3.5-flash` `ac23023b-...`, duyệt 4 bước -> `PUBLISHED`, SV nộp bài + 2 vòng Challenge + `F5`; chờ PO `QG4/Merge`)** |
| **UIA-09** | **Học tập `Branching Study` Toàn trình (`05.1–05.10`)** | SV chọn phương án & xác nhận (`C1`, bố cục 2 cột `C2`, không lộ hệ quả giữa chừng), vào `Journey Review` xem hệ quả, viết lập luận bắt buộc ở nút then chốt (`C3`), phản biện AI 2 vòng, nộp phản tư, xem nhận xét GV (`C5`/`BE-A02`) và thử Retry đến trần `max_attempts` (`C4`). | Baseline + `Spec 024` (`BLOCK 04`) | Luồng 3 pha & Challenge 2 vòng: `MERGED` + regression **`BROWSER LIVE PASS` (`Spec 020`)** · `C1–C5` & đọc nhận xét Branching: `G0–G6 PASS` (`Spec 024`, chờ `G7`) |
| **UIA-10** | **Học tập `Review Study` & AI Gợi ý Nhận xét (`#8` — `06.1–06.3, 04.1–04.2b`)** | SV nộp bài phân tích; GV mở `04.2b`, bấm **AI gợi ý nhận xét** (`C8`, kiểm tra 0 điểm số/xếp loại), chỉnh sửa và bấm gửi; SV mở `06.3` đọc nhận xét (có tên GV), phản biện AI 2 vòng và nộp phản tư; reload kiểm tra. | Baseline (`RCV-04/05`) + `Spec 024` (`BLOCK 04`) | Luồng nộp – chấm tay – phản tư: `MERGED` · **AI gợi ý nhận xét (`#8`)**: `G0–G6 PASS` (`Spec 024`, chờ `G7`) |
| **UIA-11** | **`Case Versioning` (`#10` — `03.4–03.7, 05.*, 06.*`)** | Xuất bản `v1`, SV A bắt đầu làm bài trên `v1`; GV bấm chỉnh sửa tạo `v2` (`DRAFT`), sửa cây/đề và xuất bản `v2`; kiểm tra SV A vẫn tiếp tục/xem lại nguyên vẹn bài làm & nhận xét trên `v1`, SV mới vào `v2`, xem lịch sử phiên bản. | `BLOCK 04` (`Spec 023`) | `G0–G6 PASS` (`Spec 023`, chờ `G7`) |
| **UIA-12** | **Hạn nộp, Chính sách Nộp muộn & Thông báo Nhắc hạn (`#9`)** | GV đặt `due_at` & chính sách nộp muộn trên Case; kiểm tra khay thông báo In-App và email nhắc hạn gửi tới SV chưa nộp; kiểm tra hành vi khi SV nộp sau hạn theo đúng chính sách đã chọn. | `BLOCK 04` (`Spec 025`) | `G0–G6 PASS` (`Spec 025`, chờ `G7`) |
| **UIA-13** | **Cổng Quản trị Admin, Nhật ký Song ngữ & Biểu đồ `7/30 ngày` (`#3` — `10.1–10.10`)** | Đăng nhập `/admin/login`, duyệt tài khoản GV mới (`A1`), khóa/mở khóa user kiểm tra KPI nhảy tức thời (`R16`), tìm kiếm nhật ký `10.9` bằng nhãn `VI/EN` (`EBA-114`), kiểm tra `50 MB` ở `10.10`, chuyển đổi biểu đồ `7 ngày` / `30 ngày` trên `10.2` bằng dữ liệu thật (`#3`). | `Spec 019` (`BLOCK 01`) + `Spec 021` + `Spec 025` | Nhật ký VI/EN `10.9` & `50 MB` `10.10`: **`MERGED` (`fa78101`, `Spec 019` `QG7 PASS`)** · Duyệt GV (`021`), KPI `R16` & Biểu đồ `7/30d` (`025`): `G0–G6 PASS` (chờ `G7`) |
