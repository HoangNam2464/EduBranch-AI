# Quickstart: Kế hoạch verification RCV-05

**[ĐỀ-XUẤT]** Thực thi sau G7 trên đúng SHA/diff đã bàn giao, qua backend thật và dữ liệu QA cô lập. Bằng chứng Discover mở sẵn để so trước/sau. Ghi câu lệnh, thời điểm, SHA/diff hash, output, browser version, viewport, locale, role, dataset và kết quả từng AC. Đánh dấu `NOT VERIFIED` khi chưa chạy. Dùng seed thật qua API hoặc fixture trong DB QA, không dùng dữ liệu giả trong sản phẩm.

## Chuẩn bị

1. [ĐỀ-XUẤT] Chốt files và no-touch boundaries. Tạo lớp bằng chứng theo candidate/pinned develop, revalidate snapshot Figma đã duyệt và L10N.
2. [ĐỀ-XUẤT] Local Gateway/PostgreSQL/Redis/MinIO chạy ổn định. Fixture có Lecturer A/B, Admin, hai Student, course đã/chưa ghi danh, case PUBLISHED/DRAFT, attempt 0/1/nhiều ở nhiều status, Review Study ở SUBMITTED/REVIEWED/REFLECTED, Challenge đã lưu của hai mode, tên dài, dữ liệu chart có hai nhóm. Cô lập môi trường và tài khoản.
3. [ĐỀ-XUẤT] Phân tách provider thật, fixture phiên đã lưu và controlled network failure. Không đếm screen render từ fixture là kiểm thử provider. Khi thiếu provider, các path chỉ có thể chạy live giữ `NOT VERIFIED` với blocker và điều kiện Pilot đúng ledger.

## Ca kiểm và truy vết

| ID | AC và kịch bản | Bằng chứng đạt |
| --- | --- | --- |
| V01 | AC-01/02/11. 05.1–05.4, người đã/chưa ghi danh, attempt history 0/1/nhiều, keyboard ở 05.2, retry, nhánh terminal. Kiểm Tab vào nhóm một điểm, phím mũi tên/Space chưa ghi, CTA ghi một lần, reset khi đổi điểm. | Direct-link theo spec 015, chọn đúng và xác nhận một lần, terminal thật, hệ quả chỉ hiện sau Journey Review. Không scroll toàn trang tại 1024/1280/1440/1920 x VI/EN. DOM width, focus, ảnh và URL đúng attempt. |
| V02 | AC-03/11/12. History, Journey và Reflection ở 0/1/nhiều bước và lần; tên VI/EN dài; hai lựa chọn sidebar. | Hình và DOM legend không clipping, đúng singular/plural, quay lại đúng attempt, làm lại giữ lịch sử cũ. |
| V03 | AC-04/11. Review Study 06.2→06.3 ở SUBMITTED/REVIEWED/REFLECTED, phần optional rỗng, đề bài/nội dung dài, POST phản tư đúng role. | So khớp status gateway; nhận xét nằm trước form và thao tác rõ, không mở sớm hoặc ghi lặp phản tư. Back đúng case và ownership giữ. |
| V04 | AC-05/11/12. Challenge từ 05.4 và 06.2; pending, lượt 1/2, bỏ qua, hoàn tất, lỗi gateway, retry/back/reload, session/case mismatch. | Badge/copy trung lập, cap/session ownership, không prompt nội bộ hay nhãn chấm điểm. Hoàn tất vòng 2 mới có banner/footer. Bỏ qua sớm giữ transcript vòng 1 và Back. Browser chứng minh render và retry. Lane live chỉ khi được cấp quyền, mock/fixture ghi phạm vi riêng. |
| V05 | AC-06/11/12. Manual Draft C, AI Studio 0/1/nhiều nguồn đủ điều kiện, Editor ở 1024, publish đúng status. | Draft thủ công đúng mode/học phần, tiêu đề label và lỗi, không badge AI, fail-closed khi thiếu nguồn, CTA tới Materials, icon thêm duy nhất, trạng thái/toggle/editor nhất quán. Giữ nhánh không nguồn theo spec 014. Kiểm topology với nhiều số đếm khác nhau cùng dòng và copy 1/nhiều nguồn. |
| V06 | AC-07/08/11. 04.1→04.2b và mở direct URL, owner/non-owner/wrong role, ID rỗng/sai/missing, reload/fast navigation/switch session, E6 retry/duplicate, chuyển selection khi E6 đang gửi và return queue. | Owner xem đúng data E3/E7/Case Detail. Trái quyền không hiển thị dữ liệu hoặc composer. POST đúng bài một lần, phản hồi nối tới 06.3, filter queue bảo toàn. Ca E6 resolve trễ không vào bài mới. Kiểm riêng ca E6 ghi thành công rồi refresh lỗi. |
| V07 | AC-09/11/12. Filter Stats theo course/case với 0/1/nhiều Student và attempt. | Đối chiếu E8 và dữ liệu fixture, nhãn đếm Student và lượt chuẩn, hai nhóm đúng nghĩa. |
| V08 | AC-10/11/12. Shell/CTA, keyboard và modal của ba role, đăng ký Lecturer EN/VI, Inspector lỗi hiển thị. | Active state, tab order, tên nút compact, focus visible, restore khi đóng, admin/lock và log không hồi quy. Kiểm resize và reload qua 1023↔1024 với hai lựa chọn desktop, 768 px theo trạng thái hẹp, 390 px chẩn đoán. Đổi VI/EN ở Khoa khác giữ text và payload. Smoke auth pages dùng chung AuthLayout, xác minh Inspector giữ state FAILED và trạng thái chưa có chunks API. Màn trong scope có loading/empty/no-results/error/403/success theo khả năng xảy ra. |
| V09 | AC-11/12, SC-004. Mentor walkthrough và L10N. | Ba kịch bản Admin quản trị, Lecturer tạo/xuất bản/feedback, Student vào và hoàn tất. Ghi blocker hoặc completion, không tự gán PASS. Review copy VI/EN với dataset gốc; compare screenshot và registry. |

## Cổng chất lượng và lệnh dự kiến

- [ĐỀ-XUẤT] QG1 frontend, cài theo lockfile trong môi trường được phép, `npm ci`, `npm run lint`, `npm test`, `npm run build`. Từ repo root chạy `node scripts/l10n-approval-check.mjs` và nếu cần checker test hiện hữu. QG1/2 phải chạy lại e2e cho nhóm vừa đổi. Scope product FE không thay đổi công nghệ hoặc dependency.
- [ĐỀ-XUẤT] Từ frontend, chạy từng suite với manifest và DB riêng đúng preflight hiện có: `npm run test:e2e -- branching-terminal-consistency.spec.ts` (QA02), `npm run test:e2e -- enrollment-role-isolation.spec.ts` (QA/RCV03), `npm run test:e2e -- review-study-challenge.spec.ts` (RCV04), `npm run test:e2e -- ai-studio-sources.spec.ts` (QA01). Các runner có biến riêng ghi trong code preflight. Trỏ URL đúng candidate, giữ tên DB/fixture được từng suite kiểm tra, không dùng chung schema dữ liệu hay thay điều kiện fail-closed. Nếu thêm suite 04.2b, chạy `npm run test:e2e -- lecturer-feedback-detail.spec.ts` với fixture riêng cho Lecturers và các status. Chạy `npm run test:visual` với VISUAL_BASE_URL và fixture QA theo config, bổ sung state chưa có qua browser. Không ghi giá trị credential vào hồ sơ.
- [ĐỀ-XUẤT] QG2 reviewer độc lập kiểm scope + spec trace và rerun QG1. QG3 có tối thiểu matrix 4 desktop width × 2 locale cho màn bị ảnh hưởng, state và Figma node, 3–4 review rounds và ảnh before/after. Kiểm role/ownership, keyboard/aria/focus, contrast, motion, không pageerror/console error bất ngờ. Ghi riêng HTTP lỗi kỳ vọng và lỗi UX thực tế.
- [ĐỀ-XUẤT] QG4 duyệt copy EN theo registry và `node scripts/l10n-approval-check.mjs --release` exit 0. Không suy diễn phê duyệt copy từ G0 hoặc checker baseline. Thống kê STALE riêng, chỉ chỉnh entry thuộc scope có nguồn và review.
- [ĐỀ-XUẤT] QG5/QG6/QG7 theo workflow, dùng PR checks, Code Owner/PO approval và retest sau merge develop trước Jira Done. Auth Recovery/OAuth, chunk-view API, AI model readiness và các Pilot conditions đang giữ do RCV-06/ledger điều phối.

## Chạy lại Final UX Closure

- [DỮ-KIỆN · T021] V06 dùng queue theo case Branching có lượt làm hoàn tất và bài nộp Review Study thật. 04.2 kiểm Enter mở, focus heading, Tab tới Close, Enter trả focus đúng hàng và đổi bài ở rail khi rail hiện. Sau khi gửi nhận xét và hàng rời bộ lọc, kiểm focus về filter và đọc lại nhận xét sau reload.
- [DỮ-KIỆN · T022] Cho visual suite một tài khoản Lecturer QA có quyền đối với `VISUAL_BRANCHING_CASE_ID` và `VISUAL_PENDING_REVIEW_SUBMISSION_ID`. Biến thứ nhất là UUID của case Branching có lượt hoàn tất. Biến thứ hai là UUID bài Review Study ở trạng thái Pending. Chạy `npm run test:visual -- --grep '(00\.[2345]|10\.1 |04\.[12])'`. Ảnh 04.2b dùng 1440 × 1241 px tương ứng node 517:6602. Bài đã phản hồi có capture riêng và dùng để kiểm nội dung đọc lại.
- [DỮ-KIỆN · T023] PO đối chiếu phiếu và làm theo [thủ tục duyệt copy](../../../rcv05-evidence/2026-12-05-final-closure/PO-EN-APPROVAL.md). Sau khi registry được cập nhật, người kiểm chạy dev và release checker, ghi exit code và tạo fingerprint mới.

