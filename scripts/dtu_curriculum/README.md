# Kiểm tra học liệu Duy Tân và cây tình huống

Ngày 17/12/2026. Nhánh `feat/dtu-ocr-adaptive-tree`, nền `a55f26d1ca54559cb0071d849dfc01e41213baad`. Bản thử dùng Docker Compose riêng `eba17qa` trên máy phát triển. Không nhập vào VPS.

## Mở bản thử

Đăng nhập [trang thử](http://localhost:15173/login) bằng tài khoản giảng viên QA riêng. Sau đó mở [học liệu cơ sở dữ liệu](http://localhost:15173/lecturer/courses/11111111-1111-4111-8111-111111111117/materials) hoặc [kiến trúc phần mềm](http://localhost:15173/lecturer/courses/11111111-1111-4111-8111-111111111118/materials).

Chọn tên tệp để xem thời gian trích xuất, dàn ý, khái niệm và đoạn nguồn. Nút **Đưa vào AI Studio** chọn sẵn tệp đã xem. Hai bản nháp chưa xuất bản. Trong lớp cơ sở dữ liệu có cả mẫu OCR an toàn thông tin để kiểm tra cách chọn đúng tài liệu giữa nhiều nguồn và hai mẫu từ chối. Hai lần quét IS-401 được giữ lại để bảo toàn nguồn của bản nháp cũ và xem báo cáo mới.

## Phạm vi dữ liệu

- [Danh sách ngành tuyển sinh 2026](https://tuyensinh2026.duytan.edu.vn/) có 53 liên kết mang nhãn ngành. Tệp `majors-2026.json` lưu tên và liên kết. Mã DEMO-DTU-01 đến DEMO-DTU-53 dùng cho lớp nhập môn minh họa. Không coi đây là mã ngành hay học phần của trường. Chạy seed hai lần cho kết quả 53 rồi 0 dòng thêm mới. Mỗi lớp chưa có bộ bài giảng riêng.
- [Bài viết Khoa CNTT](https://kcntt.duytan.edu.vn/bai-viet-suu-tam/su-dung-mo-hinh-quan-niem-bac-cao-cho-viec-thiet-ke-co-so-du-lieu) là cơ sở phương pháp cho bài tự biên soạn về mượn máy ảnh. [Thư viện IS 401](https://elib.duytan.edu.vn/csdl/Detail/1058) chỉ cung cấp thông tin thư mục trong lần kiểm tra này.
- Bộ `generated_lectures` có 9 bài tự biên soạn và một file gộp chương. Tệp manifest phân biệt nguồn biên soạn và tài liệu đọc thêm. Các chủ đề chuyên môn cần giảng viên kiểm tra trước khi dùng trong lớp.
- [Đề cương khách sạn của trường](https://files01.duytan.edu.vn/svruploads/dtu-hti-duytan/upload/file/06.2021_KTCN_PSU-49.pdf#page=3) được thử riêng trên máy. Toàn tệp 28 trang bị từ chối do nhiều chương. Trang 3 có 273 từ, 8 đề mục và 2 đoạn. Không đưa toàn văn của trường vào Git hay gửi bản gốc đến mô hình.

## Kết quả thực nghiệm

| Luồng | Bằng chứng |
| --- | --- |
| PDF có văn bản | IS-401 được nhận, 4 đoạn. Chrome ghi nhận 68% khi kiểm tra phạm vi. |
| PDF ảnh | Tesseract vie+eng xử lý 3 trang, tạo 3 đoạn. RapidOCR chạy với ảnh thật trong bộ thử cục bộ và khởi tạo được trong Docker khi tắt mạng. |
| DOCX | Bài Saga tạo 3 đoạn. File gộp nhiều môn bỏ nhãn số bài bị Gemini từ chối. |
| Từ chối | PDF 4 chương và DOCX gộp môn cùng được lưu FAILED / REJECTED_SCOPE / SCOPE_TOO_BROAD, không có đoạn nguồn. Tệp gốc vẫn được lưu để giảng viên kiểm tra. |
| Cơ sở dữ liệu | Bản nháp b2042def-271b-4305-9f0b-f36ee478d140 có 7 quyết định, 3 kết thúc, tối đa 4 quyết định trên một đường đi, 4 nguồn. |
| Kiến trúc phần mềm | Bản nháp d73eaceb-b3eb-43d0-8ad3-ee5ca6dc9be0 có 8 quyết định, 4 kết thúc, tối đa 6 quyết định trên một đường đi, 3 nguồn. |
| Trình duyệt | Chrome 1440 và 390 px. Đã xem danh sách, báo cáo, lỗi phạm vi, đổi tab đoạn nguồn và xác nhận AI Studio chọn một tài liệu. |

Hai bản nháp ghi nhận gemini-3.5-flash trong 7 dòng case_source_snapshots. Độ sâu được tính từ gốc theo liên kết lựa chọn, không tính nút kết thúc. Một lần sinh bài Saga hết 56 giây, lần sau sinh nút chỉ có một lựa chọn và gặp lỗi dịch vụ khi thử lại. Bộ kiểm tra đã từ chối cây lỗi. Sau khi làm rõ prompt và dùng ngân sách theo Spec 020, thử lại thành công. Kết quả này không bảo đảm mọi lần gọi AI thành công.

## Cấu hình và kiểm tra lại

V25 bổ sung tiến độ và báo cáo bằng JSON. Danh mục minh họa được tách khỏi migration. Compose mặc định lấy tối đa 12 đoạn, đây là ngân sách truy xuất. AI Studio bỏ tham số numNodes để mô hình tự phân nhánh. API vẫn nhận yêu cầu cũ chỉ định 2–10 quyết định.

Mốc 15 giây cho trích xuất văn bản, 60 giây cho PDF hỗn hợp và 90 giây cho PDF ảnh chỉ áp dụng cho quét và tách đoạn. Kiểm tra ngữ nghĩa và embedding cần thêm thời gian. Các giới hạn 30 trang PDF và 65.000 ký tự là lựa chọn kỹ thuật của bản thử. DOCX không có số trang ổn định. Không suy diễn số trang từ số chữ.

Khi LECTURE_SCOPE_AI=true và cả LLM lẫn embedding dùng Gemini có khóa, tối đa khoảng 4.200 ký tự đầu, giữa và cuối được gửi để phân loại. Các cấu hình khác dùng kiểm tra cấu trúc. Lỗi nhà cung cấp làm dừng xử lý. Không dùng kết quả lỗi làm nguồn. Lấy mẫu có thể bỏ sót nội dung.

Môi trường thử dùng RAG_TOP_K=12, AI_INGESTION_INTERNAL_TIMEOUT_SECONDS=110, AI_INGESTION_TIMEOUT_MS=120000, AI_CASE_GEN_TOTAL_TIMEOUT_SECONDS=190, AI_CASE_GEN_ATTEMPT_TIMEOUT_SECONDS=180 và AI_SERVICE_TIMEOUT_MS=200000. Cấu hình .env đang có được giữ nguyên và có thể ghi đè mặc định Compose.

Chạy từ thư mục gốc với Python đã cài các gói của ai-service.

```powershell
ai-service/.venv/Scripts/python scripts/dtu_curriculum/verify_dtu_pipeline.py
ai-service/.venv/Scripts/python scripts/dtu_curriculum/verify_public_source.py "$env:TEMP/dtu-hti17.pdf"
node scripts/l10n-approval-check.mjs
node scripts/l10n-approval-check.mjs --release
```

Script thứ hai kiểm tra SHA-256 tệp gốc tải từ URL trên. Script demo_catalog.py chỉ in SQL, có điều kiện kiểm tra cơ sở dữ liệu thử một tài khoản. Không chạy với dữ liệu thật.

- Backend 645 test đạt. Frontend 476 test đạt, Oxlint và build thành công. Docker build thành công cho cả ba dịch vụ.
- Pytest 893 test đạt với PostgreSQL và MinIO riêng, kiểm tra phạm vi bằng AI tắt trong pytest. Loại trừ hai module live test_live_flow2.py và test_live_qa015.py. Thử Gemini thật được báo riêng ở trên.
- Kiểm tra bản dịch có 35 mục PROPOSED trong docs/l10n/shared-copy-review.md. Release chưa qua. Chưa chạy CI từ xa, chưa có phê duyệt Code Owner hoặc UAT. Production cần duyệt SHA riêng và kiểm tra bản phục hồi.

## Kiểm tra bổ sung với học liệu gốc

Dùng `live_lecture.py` với đường dẫn PDF đã được phép sử dụng, UUID lớp QA, tên tệp, trang đầu, trang cuối, chủ đề, `--login` và `--output`. Chỉ kết nối cổng loopback 15173. Tệp đăng nhập cục bộ có ba dòng gồm địa chỉ, email và mật khẩu. Chọn một chuyên đề, rà soát thông tin cá nhân trước khi gửi. Không đưa học liệu riêng, tệp đăng nhập hoặc dữ liệu sinh viên vào Git. Giữ kết quả riêng cho từng lần chạy để không tạo trùng một bản nháp đã ghi nhận thành công.

- Lượt đầu với gemini-3.5-flash bị giới hạn tại bước kiểm tra phạm vi. Gemini trả 429 và một lần kiểm tra trạng thái trả 503. Đã bổ sung xử lý lỗi quota riêng. Không tính những lượt này là thành công.
- Lượt thử tiếp theo cấu hình rõ gemini-3.5-flash-lite trong Docker QA. Đã lấy lại từng Case qua API, kiểm tra mô hình, liên kết học liệu, bản nháp, các nút có thể đi đến, chu trình và số lựa chọn. Đối chiếu với bảng case_source_snapshots. Kết quả chi tiết lưu riêng trên máy người thử.
- Mã lớp nhận tệp chỉ là vị trí thử theo chủ đề. Slide môn tiếng Anh dành cho IT không chứng minh môn này thuộc chương trình đào tạo ngành Ngôn ngữ Anh. Đề cương ôn thi khách sạn không phải file bài giảng. Không suy ra mức bao phủ 53 ngành từ số lớp.
- V26 chỉ gỡ tiền tố trùng lặp ở khóa học đã có câu công bố dữ liệu mô phỏng trong mô tả. Không gỡ dấu QA, không xóa người dùng hoặc sửa lịch sử làm bài.
- Bản đang chạy trên VPS có triển khai riêng cho E5, chỉ mục cũ, OCR và tiến độ. Trước khi phát hành, cần đối chiếu lớp cấu hình đang chạy, cung cấp trọng số E5 và tokenizer tại /opt/e5 nếu dùng local_e5, kiểm tra khả năng truy xuất học liệu cũ, xác nhận nguồn nào được gửi tới Gemini. Không thay thế ảnh dịch vụ hiện tại chỉ dựa trên SHA Git.
- Kết quả kiểm tra sau các thay đổi này gồm 894 bài kiểm thử AI, 645 backend và 476 frontend đạt. Hai module live nêu trên tiếp tục được tách riêng. Chưa đủ điều kiện phát hành.
