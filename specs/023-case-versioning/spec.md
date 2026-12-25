# Feature Specification: Phiên bản hóa Tình huống Học tập Toàn trình (`Case Versioning` `v1, v2...`), Quan hệ `Review Study` (`C6`) & Thanh Quản trị Xuất bản (SLICE-05 / Spec 023)

**Feature Branch**: `feature/case-versioning`

**Created**: `2026-12-06`

**Status**: `G0–G6 Completed (Analyze PASS)` — Awaiting Product Owner `G7` Implementation Authorization

**Input**: User description: "BLOCK 04 / SLICE-05 / Spec 023 thuộc Phương án D — Full Product Completion: triển khai Case Versioning toàn trình (#10, D1–D4) bảo toàn tuyệt đối quy trình 4 trạng thái (DRAFT -> REVIEWED -> APPROVED -> PUBLISHED, không thêm trạng thái thứ 5), khi sửa Case đã có sinh viên học bắt buộc nhân bản tạo phiên bản mới v2 ở DRAFT, khi v2 lên PUBLISHED sinh viên đã tham gia v1 tiếp tục/xem lại trên v1 còn sinh viên mới vào v2, áp dụng 1 bài nộp Review Study / sinh viên / tình huống gốc case_group_id (C6), xem lịch sử các phiên bản, bổ sung nút lùi REVIEWED -> DRAFT trên CaseGovernanceBar (FE-A04) và bổ sung aria-label cho nút icon trên màn sửa cây 03.4 (RUN-04)."

## Clarifications

### Session 2026-12-06 (Confirmed by Product Owner in Option D & Batch Clarify — `0` Open Clarifications Remain)

- **Q**: Khi một tình huống `REVIEW_STUDY` xuất bản phiên bản mới `v2`, quy tắc `C6` (*1 bài nộp Review Study / sinh viên / case*) áp dụng theo phiên bản riêng lẻ hay theo tình huống gốc? → **A**: Áp dụng **1 bài nộp `Review Study` trên mỗi sinh viên cho mỗi tình huống gốc (`case_group_id`)**; việc Giảng viên xuất bản phiên bản mới `v2` **không tự động mở thêm lượt nộp mới** cho sinh viên đã nộp bài ở `v1` (bài nộp, nhận xét của giảng viên, phiên phản biện AI và phản tư ở `v1` được bảo toàn nguyên vẹn và xem lại đầy đủ). `[PO-ĐÃ-XÁC-NHẬN: OPT-D C6, Batch Clarify 2026-12-06]`
- **Q**: Khi phiên bản `v2` được xuất bản (`PUBLISHED`), trạng thái vòng đời của `v1` và việc phân luồng sinh viên được xử lý như thế nào (`D1–D4`)? → **A**: **Giữ nguyên tuyệt đối quy trình duyệt 4 trạng thái (`DRAFT → REVIEWED → APPROVED → PUBLISHED`), không thêm trạng thái vòng đời thứ 5** trên cột `status`. Cả `v1` và `v2` đều giữ `status = 'PUBLISHED'`, phân biệt qua siêu dữ liệu dòng phiên bản (`case_group_id`, `version`, `superseded_by_case_id` / bản `PUBLISHED` có `version` cao nhất): sinh viên đã có `branching_attempts` hoặc `review_study_submissions` trên `v1` tiếp tục học/xem lại trên `v1`; sinh viên mới chưa từng tham gia dòng tình huống đó sẽ nhìn thấy và bắt đầu trên bản `PUBLISHED` mới nhất (`v2`). `[PO-ĐÃ-XÁC-NHẬN: OPT-D D1–D4, Batch Clarify 2026-12-06]`

---

### User Story 1 - Tạo Phiên bản Mới Khi Chỉnh sửa Case Đã Có Sinh viên Học & Duyệt 4 Bước Độc lập (Priority: P1)

Khi một tình huống `PUBLISHED` đã có ít nhất một lượt làm `Branching Study` hoặc bài nộp `Review Study`, Giảng viên bấm **"Tạo phiên bản mới (`v2`)"** trên màn biên tập (`03.4–03.7`). Hệ thống nhân bản nguyên tử toàn bộ nội dung (hoặc cây quyết định `case_nodes`/`case_options` chuẩn `Terminal A`) sang một bản ghi `cases` mới có cùng `case_group_id`, `version = prev + 1`, `status = 'DRAFT'`, để Giảng viên chỉnh sửa tự do và đưa qua đầy đủ 4 bước duyệt (`DRAFT → REVIEWED → APPROVED → PUBLISHED`) mà không làm xáo trộn phiên bản `v1` đang phục vụ sinh viên hiện hữu. Với Case chưa có bất kỳ sinh viên nào tham gia, Giảng viên vẫn có thể lùi về `DRAFT` để sửa trực tiếp như hiện hành (`D5`).

**Acceptance Scenarios**:

1. **Given** tình huống `v1` (`PUBLISHED`) đã có `>= 1` lượt làm hoặc bài nộp của sinh viên, **When** Giảng viên yêu cầu chỉnh sửa hoặc bấm *"Tạo phiên bản mới"* (`POST /api/v1/cases/:id/versions`), **Then** hệ thống giữ nguyên `v1` bất biến (`PUBLISHED`), tạo bản sao sâu `v2` ở `status = 'DRAFT'` (`version = 2`, cùng `case_group_id`), và chặn mọi chỉnh sửa trực tiếp lên `v1` (`409`). `[PO-ĐÃ-XÁC-NHẬN: OPT-D D1, D3]`
2. **Given** phiên bản `v2` được Giảng viên chỉnh sửa và duyệt qua `DRAFT → REVIEWED → APPROVED → PUBLISHED`, **When** `v2` lên `PUBLISHED`, **Then** cột `status` chỉ dùng đúng 4 trạng thái chuẩn (`0` trạng thái thứ 5), Giảng viên có thể chuyển đổi xem lại lịch sử tất cả các phiên bản (`v1`, `v2`...) kèm thống kê/bài làm gắn với từng phiên bản. `[PO-ĐÃ-XÁC-NHẬN: OPT-D D3, D4]`

---

### User Story 2 - Phân luồng Sinh viên Giữa Phiên bản Cũ (`v1`) & Phiên bản Mới (`v2`) Kèm Quy tắc `C6` (Priority: P1)

Khi `v2` xuất bản: Sinh viên A đã bắt đầu lượt làm (hoặc đã nộp bài `Review Study`) trên `v1` vẫn tiếp tục hoàn thành, xem Journey Review, đọc nhận xét và viết phản tư trên đúng phiên bản `v1` của mình; Sinh viên B mới vào lớp chỉ nhìn thấy và bắt đầu trên `v2`; nếu Sinh viên A đã nộp bài `Review Study` ở `v1`, hệ thống thực thi `C6` không cho nộp bài thứ hai trên `v2` của cùng `case_group_id`.

**Acceptance Scenarios**:

1. **Given** Sinh viên A đang làm dở `Branching Study` trên `v1` khi Giảng viên xuất bản `v2`, **When** Sinh viên A tiếp tục làm bài từ Bàn học hoặc khóa học, **Then** Sinh viên A đi nốt cây quyết định gốc của `v1` tới kết cục mà không bị gãy nút hay trộn sang cây của `v2`, trong khi Sinh viên B bắt đầu mới sẽ vào `v2`. `[PO-ĐÃ-XÁC-NHẬN: OPT-D D2, D4]`
2. **Given** Sinh viên A đã nộp bài `Review Study` trên `v1` và sau đó `v2` được xuất bản, **When** Sinh viên A mở tình huống trong khóa học (hoặc gọi `POST /cases/:v2Id/review-study/submit`), **Then** hệ thống hiển thị bài đã nộp ở `v1` và từ chối nộp bài thứ hai trong cùng `case_group_id` với HTTP `409 Conflict`. `[PO-ĐÃ-XÁC-NHẬN: Batch Clarify C6]`

---

### User Story 3 - Nút Lùi `REVIEWED → DRAFT` (`FE-A04`) & Trợ năng Nút Icon Màn Sửa Cây `03.4` (`RUN-04`) (Priority: P2)

Trên thanh `CaseGovernanceBar` (`03.6`), khi tình huống ở trạng thái `REVIEWED`, Giảng viên có nút lùi rõ ràng về `DRAFT` (bên cạnh nút Lưu thay đổi và Phê duyệt); đồng thời mọi nút chỉ có biểu tượng trên màn sửa cây `03.4` đều có nhãn trợ năng `aria-label` đầy đủ.

---

## Requirements & Success Criteria

- **FR-001 (`V12` Lineage Schema)**: Bổ sung `case_group_id UUID NOT NULL`, `parent_case_id UUID NULL REFERENCES cases(id)` trên `cases` (`backfill case_group_id = id` cho toàn bộ Case hiện có), `UNIQUE (case_group_id, version)`, giữ nguyên `CHECK (status IN ('DRAFT','REVIEWED','APPROVED','PUBLISHED'))`.
- **FR-002 (`Clone New Version API`)**: `POST /api/v1/cases/:id/versions` (`@Roles('LECTURER')`, chủ sở hữu khóa học) nhân bản sâu Case + toàn bộ `case_nodes`/`case_options` (ánh xạ lại `root_node_id` và `next_node_id` sang UUID mới bảo toàn DAG `Terminal A`) thành `version = MAX(version) + 1`, `status = 'DRAFT'` (chặn `409` nếu trong cùng `case_group_id` đang có sẵn một bản nháp chưa xuất bản để tránh phân mảnh nhánh phiên bản).
- **FR-003 (`Version History & Student Routing`)**: `GET /api/v1/cases/:id/versions` trả danh sách các phiên bản của `case_group_id` cho Giảng viên sở hữu / Admin. Với Sinh viên trên `GET /courses/:courseId/cases`: mỗi `case_group_id` chỉ hiển thị đúng **1 đại diện** — ưu tiên phiên bản `PUBLISHED` mà sinh viên đó đã có bài làm/lượt làm, nếu chưa tham gia thì hiển thị phiên bản `PUBLISHED` có `version` lớn nhất!
- **FR-004 (`C6 Root-Case Uniqueness`)**: `ReviewStudyService.submit` khóa các dòng thuộc `case_group_id` và kiểm tra sinh viên chưa có bất kỳ dòng nào trong `review_study_submissions` thuộc cùng `case_group_id` (`409` nếu đã nộp ở phiên bản trước).
- **FR-005 (`FE-A04` & `RUN-04`)**: Bổ sung nút lùi `REVIEWED → DRAFT` trên `CaseGovernanceBar.tsx`, bộ chọn/lịch sử phiên bản + nút *"Tạo phiên bản mới"* trên `CaseReviewPage.tsx` (`03.4–03.7`), và `aria-label` đầy đủ cho nút icon trên `03.4`.
- **SC-001..SC-004**: Nhân bản và xuất bản `v2` hoạt động trọn vẹn đầu-cuối trên Chrome thật cho cả `Branching Study` và `Review Study`; `100%` dữ liệu lịch sử ở `v1` bất biến; `C6` chặn `409` khi nộp lần 2 trên `v2`; `FE-A04` & `RUN-04` đạt `100% PASS`.
