# EDUBRANCH MASTER EXECUTION — 03. AGENT & MODEL ORCHESTRATION BY CONTEXT

> - **Document Class**: `[MASTER EXECUTION ORCHESTRATION]`
> - **Mục đích**: Chuẩn hóa cơ chế phân công 8 vai trò công việc vào các nhóm Agent/Model phù hợp, đảm bảo tính độc lập tuyệt đối giữa người viết mã (`Implementer`) và người nghiệm thu (`Independent Reviewer` / `Browser QA`) mà không tạo phiên dư thừa hay giả mạo việc chuyển model.

---

## 1. Bảng 8 Vai trò Ngữ cảnh & Cấu hình Đề xuất

| STT | Vai trò Ngữ cảnh | Cấu hình Đề xuất | Nhiệm vụ Cụ thể & Ranh giới |
|---:|---|---|---|
| 1 | **Master Coordinator** | `Carbon High` (Phiên điều phối chính) | Nắm toàn cảnh dự án, chủ động điều phối QA sản phẩm thay người quản lý (`Addendum §1`), đọc/ghi `07-EXECUTION-STATE.yaml` & `06-MASTER-COMPLETION-REGISTER.md`, tự động khép kín vòng lặp sửa lỗi, tiếp tục tối đa công việc độc lập và chỉ báo cáo tối giản (`Addendum §7`) khi hoàn tất khối công việc hoặc cần batch quyền `G0/G7/QG4/QG6`. |
| 2 | **Business Analyst** | `Carbon High` | Thực hiện `Discover` (`G0`), `Specify` (`G1`), `Clarify` (`G2`), `Checklist` (`G4`), đối chiếu Proposal V1.2, `PO-SCOPE-DECISIONS.md` và thiết kế Figma. |
| 3 | **Architect** | `Carbon High` | Soạn `Plan` (`G3`), thiết kế schema migration tuần tự (`V9..V14`), hợp đồng API/AI, ranh giới bảo mật và kiểm tra `Analyze` (`G6`). |
| 4 | **Implementer** | `Carbon High` (`slice-implementer` subagent) | Thực thi các task đã có `G7` trong đúng allowlist của `plan.md`, viết unit/integration/E2E tests và chạy `QG1`. **Cấm tự review hoặc tự tick checklist `QG2/QG3`.** |
| 5 | **Independent Reviewer** | `Hydrogen High` *(hoặc subagent `spec-independent-reviewer` cô lập ngữ cảnh hoàn toàn với Implementer)* | Kiểm tra độc lập diff, allowlist, mã băm SHA-256, đối chiếu Spec → Code → Test, chạy lại `QG1` + HTTP/DB probes đối kháng và đánh giá checklist `QG2`. **Không bao giờ sửa mã sản phẩm.** |
| 6 | **Browser QA** | `Hydrogen High` / `browser` subagent (Chrome DevTools MCP; dự phòng Playwright headed trên ổ `D:`) | Trực tiếp thao tác trên website Docker đang chạy như người dùng thật (`Addendum §2`): đăng nhập/đăng xuất/đăng nhập lại 3 vai trò, nút/form/dropdown/modal/tìm kiếm/lọc/phân trang, tải PDF & DOCX thật, kiểm tra `loading`/`empty`/`error`/`403`/`success`, reload `F5`, song ngữ `VI/EN`, đủ viewport `1024/1280/1440/1920px` (+`390px` public), regression luồng cũ. **Kết quả ghi rõ là `AGENT AUTONOMOUS BROWSER QA`, cấm ghi thành `Human UAT` hay `PO ACCEPTED`.** |
| 7 | **Documentation** | `Carbon` / `Carbon High` | Đồng bộ `DOCUMENTATION-HANDOFF.md`, `README.md`, `DATA-MODEL.md`, `JIRA-KEY-MAP.md`, `REQUIREMENT-TRACEABILITY.md` và hướng dẫn cập nhật Word/Excel. |
| 8 | **Release Manager** | `Carbon High` | Quản lý tích hợp PR, kiểm tra GitHub Actions CI (`QG5`), retest trên `develop` sau merge (`QG7`), khôi phục Docker chính (`localhost:5173`), dọn worktree ở `BLOCK 05` và triển khai Pilot Release ở `BLOCK 06`. |

---

## 2. Tổ chức Thành 3 Nhóm Thực thi Phối hợp Qua Hồ sơ Trạng thái Chung

```mermaid
flowchart TD
  PO["Product Owner (PO)\n• Chốt nghiệp vụ & cấp quyền Batch\n• Trực tiếp dùng thử & nghiệm thu trên Web"] --> MC["Nhóm 1: Master Coordinator (Carbon High)\n• Quản lý Block 01–06, tổng hợp Clarify/Gates\n• Duy trì Docker Live & báo cáo Control Center"]
  MC --> GroupBuild["Nhóm 2: Phân tích, Kiến trúc, Triển khai & Tài liệu (Carbon High)\n• Business Analyst / Architect (G0–G6)\n• subagent: slice-implementer (G8 + QG1)\n• Documentation & Release Manager"]
  MC --> GroupVerify["Nhóm 3: Kiểm định Độc lập & Trình duyệt Thật\n• subagent: spec-independent-reviewer (QG2)\n• subagent: browser — Chrome DevTools MCP (QG3)\n• Hoặc phiên Hydrogen High độc lập khi PO chuyển model"]
  GroupBuild --> State["docs/master-execution/07-EXECUTION-STATE.yaml\n& D:/CAPSTONE_2026/EduBranch-AI-evidence/"]
  GroupVerify --> State
```

---

## 3. Quy tắc Bất biến Khi Điều phối Agent & Model trong Antigravity

1. **Cấm tuyệt đối tự nghiệm thu (`Self-Review Prohibited`)**:
   - Mọi bản thay đổi mã sản phẩm do `slice-implementer` (hoặc một phiên Implementer trước đó) tạo ra **bắt buộc** phải được kiểm tra bởi một thực thể độc lập không tham gia viết mã đó (`spec-independent-reviewer` cho `QG2` và `browser` subagent cho `QG3`, hoặc phiên `Hydrogen High` riêng biệt).
2. **Minh bạch tuyệt đối về khả năng chuyển Model của công cụ**:
   - Công cụ `invoke_subagent` nội bộ của Antigravity tạo cuộc hội thoại con độc lập ngữ cảnh với tham số `Model ∈ {inherit, pro, flash, flash_lite}` (kế thừa model của phiên gọi, ví dụ `Gemini 4 Carbon (High)`), **không tự động chuyển sang họ model `Hydrogen` bên trong lời gọi subagent**.
   - Do đó:
     - **Xác minh theo quy chuẩn dự án (`02-agent-operating-policy.md §3, §6, §10` & `FEATURE-DELIVERY-WORKFLOW.md §5 QG2, §7`)**: Quy chuẩn của EduBranch-AI định nghĩa tính độc lập của `QG2` là **tách biệt thực thể/phiên thực hiện** (*"the reviewer of a change is never its implementer; review and verification use a different agent or skill"*), không yêu cầu bắt buộc một họ LLM thương mại khác.
     - Trong cùng một chu kỳ tự động, `Master Coordinator` khởi chạy hai subagent tách biệt ngữ cảnh hoàn toàn với `slice-implementer`: **`spec-independent-reviewer`** (không có quyền sửa code sản phẩm, chạy lại độc lập toàn bộ `QG1` + đọc đối kháng từng dòng diff trên DB tạm riêng) và **`browser`** (thao tác Chrome thật cho `QG3`), đồng thời **ghi rõ tên model thực tế đã chạy** trong biên bản (`0` giả mạo).
     - Nếu tại bất kỳ cổng lớn nào PO chủ động yêu cầu thêm một lượt thẩm định chéo trên phiên **`Gemini 4 Hydrogen`** riêng biệt, `Master Coordinator` đã chuẩn bị sẵn mã băm candidate và `07-EXECUTION-STATE.yaml` để phiên `Hydrogen` kiểm tra tức thì mà không mất công bàn giao thủ công.
3. **Tiết kiệm Quota & Chống Xung đột Ghi Tệp (`One Writer Per File`)**:
   - Không bao giờ mở hai agent sửa chung một tệp cùng lúc.
   - Không chạy song song hai tiến trình kiểm thử ghi đè vào cùng một database PostgreSQL (`QG2` luôn tạo DB tạm riêng như `edubranch_qg2_reverify` rồi xóa sạch sau khi chạy, tách hẳn khỏi DB giao diện live đang phục vụ `Browser QA` và PO).
   - Không truy cập bất kỳ tab trình duyệt, tài khoản hay dữ liệu cá nhân nào ngoài tab riêng mở cho `EduBranch-AI`.
