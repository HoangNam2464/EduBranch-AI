-- One-year local demo dataset for dashboards and learning-flow screens.
-- Safe to re-run: deterministic UUIDs and unique constraints prevent duplicates.
-- All timestamps are relative to execution time and span up to the previous 12 months.
-- LOCAL/QA ONLY. Never load this fixture into production or a shared live database.

BEGIN;
SET LOCAL TIME ZONE 'UTC';

CREATE TEMP TABLE demo1y_users ON COMMIT DROP AS
WITH students(full_name, email_local) AS (VALUES
    ('Nguyễn Đức Anh', 'nguyenducanh.student01@edubranch.test'),
    ('Trần Minh Thư', 'tranminhthu.student02@edubranch.test'),
    ('Lê Hoàng Nam', 'lehoangnam.student03@edubranch.test'),
    ('Phạm Ngọc Hà', 'phamngocha.student04@edubranch.test'),
    ('Võ Quốc Bảo', 'voquocbao.student05@edubranch.test'),
    ('Đặng Thuỳ Linh', 'dangthuylinh.student06@edubranch.test'),
    ('Bùi Gia Huy', 'buigiahuy.student07@edubranch.test'),
    ('Đỗ Khánh Vy', 'dokhanhvy.student08@edubranch.test'),
    ('Hồ Minh Khang', 'hominhkhang.student09@edubranch.test'),
    ('Ngô Phương Anh', 'ngophuonganh.student10@edubranch.test'),
    ('Dương Nhật Minh', 'duongnhatminh.student11@edubranch.test'),
    ('Lý Thanh Trúc', 'lythanhtruc.student12@edubranch.test'),
    ('Huỳnh Anh Tuấn', 'huynhanhtuan.student13@edubranch.test'),
    ('Phan Bảo Ngọc', 'phanbaongoc.student14@edubranch.test'),
    ('Mai Đức Long', 'maiduclong.student15@edubranch.test'),
    ('Trương Mỹ Duyên', 'truongmyduyen.student16@edubranch.test'),
    ('Cao Thành Đạt', 'caothanhdat.student17@edubranch.test'),
    ('Tạ Quỳnh Như', 'taquynhnhu.student18@edubranch.test'),
    ('Vũ Hải Đăng', 'vuhaidang.student19@edubranch.test'),
    ('Lâm Tú Uyên', 'lamtuyen.student20@edubranch.test'),
    ('Nguyễn Gia Bảo', 'nguyengiabao.student21@edubranch.test'),
    ('Trần Thảo Nhi', 'tranthaoni.student22@edubranch.test'),
    ('Lê Tuấn Kiệt', 'letuankiet.student23@edubranch.test'),
    ('Phạm Khánh An', 'phamkhanhan.student24@edubranch.test'),
    ('Võ Thanh Tùng', 'vothanhtung.student25@edubranch.test'),
    ('Đặng Ngọc Mai', 'dangngocmai.student26@edubranch.test'),
    ('Bùi Nhật Hào', 'buinhthao.student27@edubranch.test'),
    ('Đỗ Minh Châu', 'dominhchau.student28@edubranch.test'),
    ('Hồ Quỳnh Trang', 'hoquynhtrang.student29@edubranch.test'),
    ('Ngô Quốc Thiên', 'ngoquocthien.student30@edubranch.test'),
    ('Dương Bảo Trân', 'duongbaotran.student31@edubranch.test'),
    ('Lý Hoàng Phúc', 'lyhoangphuc.student32@edubranch.test'),
    ('Huỳnh Mỹ Linh', 'huynhmylinh.student33@edubranch.test'),
    ('Phan Thanh Sơn', 'phanthanhson.student34@edubranch.test'),
    ('Mai Phương Thảo', 'maiphuongthao.student35@edubranch.test'),
    ('Trương Đức Tài', 'truongductai.student36@edubranch.test'),
    ('Cao Ngọc Ánh', 'caongocanh.student37@edubranch.test'),
    ('Tạ Minh Quân', 'taminhquan.student38@edubranch.test'),
    ('Vũ Khánh Linh', 'vukhanhlinh.student39@edubranch.test'),
    ('Lâm Quốc Hưng', 'lamquochung.student40@edubranch.test'),
    ('Nguyễn Thảo Vy', 'nguyenthaovy.student41@edubranch.test'),
    ('Trần Quốc Khánh', 'tranquockhanh.student42@edubranch.test'),
    ('Lê Mỹ Hạnh', 'lemyhanh.student43@edubranch.test'),
    ('Phạm Gia Khiêm', 'phamgiakhiem.student44@edubranch.test'),
    ('Võ Ngọc Diệp', 'vongocdiep.student45@edubranch.test'),
    ('Đặng Minh Nhật', 'dangminhnhat.student46@edubranch.test'),
    ('Bùi Thanh Vân', 'buithanhvan.student47@edubranch.test'),
    ('Đỗ Hoàng Phúc', 'dohoangphuc.student48@edubranch.test'),
    ('Hồ Bảo Châu', 'hobaochau.student49@edubranch.test'),
    ('Ngô Tấn Phát', 'ngotanphat.student50@edubranch.test')
), lecturers(full_name, email_local) AS (VALUES
    ('Nguyễn Thị Lan', 'nguyenthilan.lecturer01@edubranch.test'),
    ('Trần Quốc Huy', 'tranquochuy.lecturer02@edubranch.test'),
    ('Lê Minh Phương', 'leminhphuong.lecturer03@edubranch.test'),
    ('Phạm Hoàng Long', 'phamhoanglong.lecturer04@edubranch.test'),
    ('Võ Thanh Hà', 'vothanhha.lecturer05@edubranch.test')
)
SELECT 'STUDENT'::varchar AS role, n AS user_no,
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid, 'edu-demo-1y:student:' || n) AS id,
  email_local AS email, full_name,
  NOW() - (((n * 137) % 330) + 20) * INTERVAL '1 day' AS created_at
FROM students WITH ORDINALITY AS x(full_name, email_local, n)
UNION ALL
SELECT 'LECTURER'::varchar, n::int,
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid, 'edu-demo-1y:lecturer:' || n),
  email_local, full_name,
  NOW() - (((n * 113) % 320) + 30) * INTERVAL '1 day'
FROM lecturers WITH ORDINALITY AS x(full_name, email_local, n);


-- Local-only bcrypt hash; shared demo password for every account: 12345678.
INSERT INTO users (id, email, password_hash, full_name, role, is_active, created_at, updated_at)
SELECT id, email,
       '$2b$12$CTVlpFkapZYJF3X2uTJ3DedsVbQabD2eVpd2yAEXnRmc2RX7Ko11m',
       full_name, role, TRUE, created_at, created_at
FROM demo1y_users
ON CONFLICT (id) DO UPDATE
SET email = EXCLUDED.email,
    password_hash = EXCLUDED.password_hash,
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    is_active = TRUE,
    created_at = EXCLUDED.created_at,
    updated_at = EXCLUDED.updated_at;

CREATE TEMP TABLE demo1y_courses ON COMMIT DROP AS
SELECT
  n AS course_no,
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid, 'edu-demo-1y:course:' || n) AS id,
  uuid_generate_v5(
    '39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid,
    'edu-demo-1y:lecturer:' || (((n - 1) / 2) + 1)
  ) AS lecturer_id,
  CASE ((n - 1) % 5)
    WHEN 0 THEN 'Quản trị kinh doanh số'
    WHEN 1 THEN 'Tài chính và quyết định đầu tư'
    WHEN 2 THEN 'Chuỗi cung ứng và logistics'
    WHEN 3 THEN 'Marketing dựa trên dữ liệu'
    ELSE 'Đạo đức dữ liệu và AI'
  END || ' — Lớp ' || lpad(n::text, 2, '0') AS name,
  'DEMO1Y-' || lpad(n::text, 2, '0') AS course_code,
  'D1Y' || lpad(n::text, 5, '0') AS invite_code,
  NOW() - (((n * 53) % 300) + 30) * INTERVAL '1 day' AS created_at
FROM generate_series(1, 10) AS n;

INSERT INTO courses (id, name, description, course_code, lecturer_id, is_active,
                     invite_code, invite_code_active, created_at, updated_at)
SELECT id, name,
       'Khóa học dữ liệu mẫu tổng hợp trong 12 tháng để kiểm thử dashboard và các luồng học tập; không phải dữ liệu người dùng thật.',
       course_code, lecturer_id, TRUE, invite_code, TRUE, created_at, created_at
FROM demo1y_courses
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    description = EXCLUDED.description,
    course_code = EXCLUDED.course_code,
    lecturer_id = EXCLUDED.lecturer_id,
    is_active = TRUE,
    invite_code = EXCLUDED.invite_code,
    invite_code_active = TRUE,
    created_at = EXCLUDED.created_at,
    updated_at = EXCLUDED.updated_at;

CREATE TEMP TABLE demo1y_cases ON COMMIT DROP AS
SELECT
  c.course_no,
  c.id AS course_id,
  c.lecturer_id,
  v.case_no,
  v.case_key,
  v.learning_mode,
  v.status,
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid,
                   'edu-demo-1y:case:' || c.course_no || ':' || v.case_key) AS id,
  CASE v.case_key
    WHEN 'branch-published' THEN CASE (c.course_no - 1) % 5 WHEN 0 THEN 'Sự cố lộ dữ liệu khách hàng tại nền tảng bán lẻ' WHEN 1 THEN 'Danh mục đầu tư biến động sau quyết định tăng vốn' WHEN 2 THEN 'Đứt gãy nguồn cung linh kiện trước mùa cao điểm' WHEN 3 THEN 'Chiến dịch quảng cáo sai lệch số liệu chuyển đổi' ELSE 'Phát hiện thiên lệch trong hệ thống tuyển dụng AI' END || ' — lớp ' || lpad(c.course_no::text, 2, '0')
    WHEN 'review-published' THEN CASE (c.course_no - 1) % 5 WHEN 0 THEN 'Thiết kế quy trình xử lý yêu cầu xoá dữ liệu' WHEN 1 THEN 'Đánh giá dự án đầu tư dây chuyền tiết kiệm năng lượng' WHEN 2 THEN 'Lựa chọn phương án dự phòng nhà cung cấp' WHEN 3 THEN 'Phân bổ ngân sách cho chiến dịch đa kênh' ELSE 'Xây dựng nguyên tắc giám sát mô hình AI' END || ' — lớp ' || lpad(c.course_no::text, 2, '0')
    WHEN 'branch-draft' THEN 'Dự thảo: Xử lý khủng hoảng vận hành và cân bằng lợi ích các bên — lớp ' || lpad(c.course_no::text, 2, '0')
    WHEN 'review-reviewed' THEN 'Phân tích dữ liệu, giả định và rủi ro trước khi triển khai — lớp ' || lpad(c.course_no::text, 2, '0')
    ELSE 'Phân tích đầu tư trong điều kiện bất định — lớp ' || lpad(c.course_no::text, 2, '0')
  END AS title,
  c.created_at AS course_created_at,
  GREATEST(c.created_at + INTERVAL '3 days',
           NOW() - ((((c.course_no * 19 + v.case_no * 23) % 320) + 10)::int * INTERVAL '1 day')) AS created_at
FROM demo1y_courses c
CROSS JOIN (VALUES
  (1, 'branch-published', 'BRANCHING_STUDY', 'PUBLISHED'),
  (2, 'review-published', 'REVIEW_STUDY', 'PUBLISHED'),
  (3, 'branch-draft', 'BRANCHING_STUDY', 'DRAFT'),
  (4, 'review-reviewed', 'REVIEW_STUDY', 'REVIEWED'),
  (5, 'review-approved', 'REVIEW_STUDY', 'APPROVED')
) AS v(case_no, case_key, learning_mode, status);

INSERT INTO cases (id, title, description, course_id, created_by, status, version,
                   learning_mode, context_text, problem_text, created_at, updated_at)
SELECT id, title,
       CASE (course_no - 1) % 5 WHEN 0 THEN 'Bối cảnh thương mại điện tử: tăng trưởng người dùng đi cùng nghĩa vụ bảo vệ dữ liệu và uy tín thương hiệu.' WHEN 1 THEN 'Bối cảnh tài chính doanh nghiệp: vốn hữu hạn, dòng tiền biến động và mức chấp nhận rủi ro khác nhau.' WHEN 2 THEN 'Bối cảnh chuỗi cung ứng: phụ thuộc nhà cung cấp, thời gian giao hàng và yêu cầu duy trì hoạt động.' WHEN 3 THEN 'Bối cảnh marketing số: ngân sách đa kênh, dữ liệu đo lường không hoàn hảo và mục tiêu chuyển đổi.' ELSE 'Bối cảnh ứng dụng AI: chất lượng dữ liệu, thiên lệch mô hình, khả năng giải trình và quyền lợi người dùng.' END,
       course_id, lecturer_id, status, 1, learning_mode,
       CASE WHEN learning_mode = 'REVIEW_STUDY'
            THEN CASE (course_no - 1) % 5 WHEN 0 THEN 'Một nền tảng bán lẻ muốn cá nhân hoá trải nghiệm nhưng phát hiện yêu cầu xoá dữ liệu chưa được xử lý đồng nhất giữa các hệ thống.' WHEN 1 THEN 'Doanh nghiệp cân nhắc đầu tư dây chuyền tiết kiệm năng lượng; chi phí ban đầu cao trong khi giá năng lượng và sản lượng dự báo còn biến động.' WHEN 2 THEN 'Nhà cung cấp chính cảnh báo giao linh kiện trễ sáu tuần; phương án thay thế đắt hơn và chưa qua kiểm định chất lượng.' WHEN 3 THEN 'Báo cáo chiến dịch cho thấy chuyển đổi tăng mạnh nhưng một phần lượt truy cập đến từ nguồn chưa được xác thực.' ELSE 'Mô hình sàng lọc hồ sơ có tỷ lệ loại khác biệt giữa các nhóm; nhóm dự án chưa xác định được nguyên nhân dữ liệu hay thuật toán.' END
            ELSE NULL END,
       CASE WHEN learning_mode = 'REVIEW_STUDY'
            THEN CASE (course_no - 1) % 5 WHEN 0 THEN 'Đề xuất quy trình xử lý yêu cầu dữ liệu, phân định trách nhiệm và chỉ số kiểm tra việc tuân thủ.' WHEN 1 THEN 'Đánh giá tính khả thi đầu tư, các giả định tài chính và điều kiện nên dừng hoặc mở rộng dự án.' WHEN 2 THEN 'So sánh dự trữ, chuyển nhà cung cấp hoặc điều chỉnh kế hoạch; nêu tiêu chí kiểm định và tác động chi phí.' WHEN 3 THEN 'Đề xuất cách phân bổ lại ngân sách và kiểm chứng chất lượng dữ liệu trước khi tối ưu chiến dịch.' ELSE 'Đề xuất cách kiểm tra thiên lệch, cơ chế giám sát và phương án xử lý khi mô hình gây tác động bất lợi.' END
            ELSE NULL END,
       created_at, created_at
FROM demo1y_cases
ON CONFLICT (id) DO UPDATE
SET title = EXCLUDED.title,
    description = EXCLUDED.description,
    course_id = EXCLUDED.course_id,
    created_by = EXCLUDED.created_by,
    status = EXCLUDED.status,
    learning_mode = EXCLUDED.learning_mode,
    context_text = EXCLUDED.context_text,
    problem_text = EXCLUDED.problem_text,
    created_at = EXCLUDED.created_at,
    updated_at = EXCLUDED.updated_at;

CREATE TEMP TABLE demo1y_nodes ON COMMIT DROP AS
SELECT
  c.id AS case_id,
  c.course_no,
  c.case_key,
  v.node_key,
  v.node_index,
  v.is_terminal,
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid,
                   'edu-demo-1y:node:' || c.id || ':' || v.node_key) AS id
FROM demo1y_cases c
CROSS JOIN (VALUES
  ('root', 0, FALSE),
  ('outcome-a', 1, TRUE),
  ('outcome-b', 2, TRUE)
) AS v(node_key, node_index, is_terminal)
WHERE c.learning_mode = 'BRANCHING_STUDY';

INSERT INTO case_nodes (id, case_id, situation, is_terminal, node_index)
SELECT n.id, n.case_id,
       CASE n.node_key
         WHEN 'root' THEN CASE (n.course_no - 1) % 5 WHEN 0 THEN 'Nhóm vận hành phát hiện yêu cầu xoá dữ liệu khách hàng chưa được đồng bộ; cần quyết định ứng phó và thông tin cho các bên.' WHEN 1 THEN 'Giá năng lượng tăng trong khi dòng tiền chịu áp lực; ban điều hành phải quyết định có tiếp tục kế hoạch đầu tư hay không.' WHEN 2 THEN 'Nhà cung cấp báo chậm giao hàng sáu tuần; nhóm cần chọn cách bảo vệ hoạt động và chất lượng.' WHEN 3 THEN 'Chiến dịch đang vượt mục tiêu chuyển đổi nhưng nguồn dữ liệu có dấu hiệu sai lệch; cần quyết định cách phân bổ ngân sách.' ELSE 'Mô hình AI tạo kết quả khác biệt giữa các nhóm người dùng; nhóm cần quyết định biện pháp kiểm tra và giảm tác động.' END
         WHEN 'outcome-a' THEN CASE (n.course_no - 1) % 5 WHEN 0 THEN 'Nhóm cô lập luồng dữ liệu liên quan, xử lý yêu cầu theo quy trình và thông báo tiến độ cho khách hàng.' WHEN 1 THEN 'Dự án được triển khai theo giai đoạn với giới hạn ngân sách và mốc đánh giá hiệu quả.' WHEN 2 THEN 'Nhóm kích hoạt nguồn cung dự phòng sau khi kiểm định lô hàng và cập nhật kế hoạch giao nhận.' WHEN 3 THEN 'Ngân sách được chuyển từng phần sang kênh có dữ liệu xác minh, đồng thời theo dõi chất lượng chuyển đổi.' ELSE 'Nhóm tạm giới hạn phạm vi sử dụng mô hình, rà soát dữ liệu và thiết lập cơ chế giám sát kết quả.' END
         ELSE CASE (n.course_no - 1) % 5 WHEN 0 THEN 'Nhóm tạm dừng xử lý tự động để rà soát phạm vi dữ liệu, chấp nhận tiến độ xử lý chậm hơn.' WHEN 1 THEN 'Quyết định đầu tư được hoãn để cập nhật dự báo dòng tiền và phân tích độ nhạy.' WHEN 2 THEN 'Nhóm giữ lịch hiện tại trong thời gian xác minh chất lượng nhà cung cấp thay thế, chấp nhận rủi ro thiếu hàng.' WHEN 3 THEN 'Chiến dịch được giữ nguyên trong lúc kiểm toán dữ liệu, dù có thể bỏ lỡ một phần cơ hội tăng trưởng.' ELSE 'Việc triển khai được hoãn để kiểm tra mẫu dữ liệu và đánh giá tác động lên các nhóm liên quan.' END
       END,
       n.is_terminal, n.node_index
FROM demo1y_nodes n
ON CONFLICT (id) DO UPDATE
SET case_id = EXCLUDED.case_id,
    situation = EXCLUDED.situation,
    is_terminal = EXCLUDED.is_terminal,
    node_index = EXCLUDED.node_index;

UPDATE cases c
SET root_node_id = n.id
FROM demo1y_nodes n
WHERE n.case_id = c.id AND n.node_key = 'root'
  AND c.root_node_id IS DISTINCT FROM n.id;

CREATE TEMP TABLE demo1y_options ON COMMIT DROP AS
SELECT
  c.id AS case_id,
  c.course_no,
  r.id AS node_id,
  t.id AS next_node_id,
  v.option_no,
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid,
                   'edu-demo-1y:option:' || c.id || ':' || v.option_no) AS id
FROM demo1y_cases c
JOIN demo1y_nodes r ON r.case_id = c.id AND r.node_key = 'root'
CROSS JOIN (VALUES (1, 'outcome-a'), (2, 'outcome-b')) AS v(option_no, target_key)
JOIN demo1y_nodes t ON t.case_id = c.id AND t.node_key = v.target_key
WHERE c.learning_mode = 'BRANCHING_STUDY';

INSERT INTO case_options (id, node_id, option_text, consequence, next_node_id)
SELECT id, node_id,
       CASE option_no
         WHEN 1 THEN 'Kích hoạt phương án xử lý có giới hạn, phân công đầu mối và thông báo kế hoạch cho các bên liên quan.'
         ELSE 'Tạm hoãn cam kết lớn, thu thập dữ liệu còn thiếu và đặt mốc thời gian đánh giá lại.'
       END,
       CASE option_no
         WHEN 1 THEN 'Rủi ro được kiểm soát sớm hơn nhưng cần nguồn lực phối hợp và theo dõi tác động ngoài dự kiến.'
         ELSE 'Quyết định có thêm căn cứ nhưng thời gian chờ có thể làm tăng chi phí cơ hội hoặc ảnh hưởng hoạt động.'
       END,
       next_node_id
FROM demo1y_options
ON CONFLICT (id) DO UPDATE
SET node_id = EXCLUDED.node_id,
    option_text = EXCLUDED.option_text,
    consequence = EXCLUDED.consequence,
    next_node_id = EXCLUDED.next_node_id;

CREATE TEMP TABLE demo1y_enrollments ON COMMIT DROP AS
SELECT
  s.user_no AS student_no,
  c.course_no,
  s.id AS student_id,
  c.id AS course_id,
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid,
                   'edu-demo-1y:enrollment:' || s.user_no || ':' || c.course_no) AS id,
  GREATEST(s.created_at + INTERVAL '1 day', c.created_at + INTERVAL '1 day',
           NOW() - ((((s.user_no * 13 + c.course_no * 29) % 300) + 7)::int * INTERVAL '1 day')) AS enrolled_at
FROM demo1y_users s
CROSS JOIN LATERAL (
  VALUES (((s.user_no - 1) % 10) + 1), (((s.user_no + 4) % 10) + 1)
) AS assigned(course_no)
JOIN demo1y_courses c ON c.course_no = assigned.course_no
WHERE s.role = 'STUDENT';

INSERT INTO course_enrollments (id, course_id, student_id, enrolled_at)
SELECT id, course_id, student_id, enrolled_at
FROM demo1y_enrollments
ON CONFLICT (course_id, student_id) DO NOTHING;

CREATE TEMP TABLE demo1y_attempts ON COMMIT DROP AS
SELECT
  e.student_no,
  e.course_no,
  e.student_id,
  e.course_id,
  c.id AS case_id,
  a.attempt_no,
  ((e.student_no + e.course_no + a.attempt_no) % 4 <> 0) AS is_completed,
  ((e.student_no + e.course_no + a.attempt_no) % 2 + 1) AS option_no,
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid,
                   'edu-demo-1y:attempt:' || e.student_no || ':' || e.course_no || ':' || a.attempt_no) AS id,
  e.enrolled_at,
  GREATEST(e.enrolled_at + INTERVAL '1 day', c.created_at + INTERVAL '1 day',
           NOW() - ((((e.student_no * 11 + e.course_no * 23 + a.attempt_no * 31) % 330) + 1)::int * INTERVAL '1 day'))
    + ((a.attempt_no - 1) * INTERVAL '3 days') AS started_at,
  r.id AS root_node_id,
  terminal.id AS terminal_node_id,
  opt.id AS option_id
FROM demo1y_enrollments e
JOIN demo1y_cases c ON c.course_no = e.course_no
  AND c.case_key = 'branch-published'
CROSS JOIN LATERAL (VALUES (1), (2)) AS a(attempt_no)
JOIN demo1y_nodes r ON r.case_id = c.id AND r.node_key = 'root'
JOIN demo1y_options opt ON opt.case_id = c.id
  AND opt.option_no = ((e.student_no + e.course_no + a.attempt_no) % 2 + 1)
JOIN demo1y_nodes terminal ON terminal.case_id = c.id
  AND terminal.node_key = CASE opt.option_no WHEN 1 THEN 'outcome-a' ELSE 'outcome-b' END
WHERE a.attempt_no = 1 OR e.student_no % 2 = 0;

INSERT INTO branching_attempts (
  id, student_id, case_id, attempt_number, current_node_id, outcome_node_id,
  is_completed, reflection_text, reflection_status, reflection_submitted_at,
  started_at, updated_at, completed_at
)
SELECT
  a.id, a.student_id, a.case_id, a.attempt_no,
  CASE WHEN a.is_completed THEN a.terminal_node_id ELSE a.root_node_id END,
  CASE WHEN a.is_completed THEN a.terminal_node_id ELSE NULL END,
  a.is_completed,
  CASE WHEN a.is_completed AND a.student_no % 4 = 0
       THEN 'Tôi sẽ đối chiếu kết quả với mục tiêu đã đặt ra và ghi nhận thông tin cần thu thập thêm.'
       ELSE NULL END,
  CASE WHEN a.is_completed AND a.student_no % 4 = 0 THEN 'SUBMITTED' ELSE 'NOT_STARTED' END,
  CASE WHEN a.is_completed AND a.student_no % 4 = 0 THEN a.started_at + INTERVAL '2 days' ELSE NULL END,
  a.started_at,
  CASE WHEN a.is_completed THEN a.started_at + INTERVAL '1 hour' ELSE a.started_at END,
  CASE WHEN a.is_completed THEN a.started_at + INTERVAL '45 minutes' ELSE NULL END
FROM demo1y_attempts a
ON CONFLICT (student_id, case_id, attempt_number) DO NOTHING;

INSERT INTO student_reasoning (id, attempt_id, node_id, selected_option_id, reasoning_text, submitted_at)
SELECT
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid, 'edu-demo-1y:reasoning:' || a.id),
  a.id, a.root_node_id, a.option_id,
  CASE WHEN a.student_no % 3 = 0
       THEN 'Tôi cân nhắc mức độ khẩn cấp, ảnh hưởng tới người dùng và khả năng kiểm chứng thông tin.'
       ELSE NULL END,
  a.started_at + INTERVAL '10 minutes'
FROM demo1y_attempts a
WHERE a.is_completed
ON CONFLICT (attempt_id, node_id) DO NOTHING;

CREATE TEMP TABLE demo1y_review_items ON COMMIT DROP AS
SELECT
  e.student_no,
  e.course_no,
  e.student_id,
  e.course_id,
  c.id AS case_id,
  CASE (e.student_no + e.course_no) % 3
    WHEN 0 THEN 'SUBMITTED'
    WHEN 1 THEN 'REVIEWED'
    ELSE 'REFLECTED'
  END AS desired_status,
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid,
                   'edu-demo-1y:review-submission:' || e.student_no || ':' || e.course_no) AS id,
  GREATEST(e.enrolled_at + INTERVAL '5 days', c.created_at + INTERVAL '5 days',
           NOW() - ((((e.student_no * 7 + e.course_no * 13) % 330) + 5)::int * INTERVAL '1 day')) AS submitted_at
FROM demo1y_enrollments e
JOIN demo1y_cases c ON c.course_no = e.course_no
  AND c.case_key = 'review-published';

INSERT INTO review_study_submissions (
  id, student_id, case_id, student_analysis, proposed_solution, reasoning_text,
  submission_status, reflection_status, submitted_at, updated_at
)
SELECT id, student_id, case_id,
       'Sinh viên đối chiếu cơ hội, năng lực triển khai, chi phí và mức độ bất định của phương án.',
       'Thử nghiệm phương án ở phạm vi giới hạn, theo dõi kết quả rồi mới quyết định mở rộng.',
       'Cách làm này giới hạn cam kết ban đầu và tạo dữ liệu thực tế để đánh giá nhu cầu cùng năng lực vận hành.',
       'SUBMITTED', 'NOT_STARTED', submitted_at, submitted_at
FROM demo1y_review_items
ON CONFLICT (student_id, case_id) DO NOTHING;

UPDATE review_study_submissions rs
SET submission_status = 'REVIEWED',
    updated_at = ri.submitted_at + INTERVAL '1 day'
FROM demo1y_review_items ri
WHERE rs.id = ri.id
  AND ri.desired_status IN ('REVIEWED', 'REFLECTED')
  AND rs.submission_status = 'SUBMITTED';

UPDATE review_study_submissions rs
SET submission_status = 'REFLECTED',
    reflection_status = 'SUBMITTED',
    reflection_text = 'Sau khi xem phản hồi, tôi sẽ kiểm tra lại giả định về nhu cầu và điều chỉnh tiêu chí mở rộng.',
    reflection_submitted_at = ri.submitted_at + INTERVAL '2 days',
    updated_at = ri.submitted_at + INTERVAL '2 days'
FROM demo1y_review_items ri
WHERE rs.id = ri.id
  AND ri.desired_status = 'REFLECTED'
  AND rs.submission_status = 'REVIEWED';

INSERT INTO lecturer_feedback (id, lecturer_id, branching_attempt_id, review_submission_id,
                              feedback_text, created_at, updated_at)
SELECT
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid, 'edu-demo-1y:feedback:review:' || ri.id),
  c.lecturer_id, NULL, ri.id,
  'Phản hồi demo: hãy làm rõ giả định chính, bằng chứng cần theo dõi và điều kiện để điều chỉnh phương án.',
  ri.submitted_at + INTERVAL '1 day', ri.submitted_at + INTERVAL '1 day'
FROM demo1y_review_items ri
JOIN demo1y_courses c ON c.id = ri.course_id
WHERE ri.desired_status IN ('REVIEWED', 'REFLECTED')
ON CONFLICT (id) DO NOTHING;

INSERT INTO lecturer_feedback (id, lecturer_id, branching_attempt_id, review_submission_id,
                              feedback_text, created_at, updated_at)
SELECT
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid, 'edu-demo-1y:feedback:branch:' || a.id),
  c.lecturer_id, a.id, NULL,
  'Phản hồi demo: hãy liên hệ lựa chọn với bằng chứng, tác động tới các bên và bước tiếp theo.',
  a.started_at + INTERVAL '2 days', a.started_at + INTERVAL '2 days'
FROM demo1y_attempts a
JOIN demo1y_courses c ON c.id = a.course_id
WHERE a.is_completed AND a.student_no % 5 = 0
ON CONFLICT (id) DO NOTHING;

-- Small, deterministic Challenge Support examples without fabricating scores or grades.
INSERT INTO challenge_support_sessions (id, reasoning_id, current_round, is_completed, created_at, updated_at)
SELECT
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid, 'edu-demo-1y:challenge:branch:' || a.id),
  r.id, 2, TRUE, a.started_at + INTERVAL '15 minutes', a.started_at + INTERVAL '25 minutes'
FROM demo1y_attempts a
JOIN student_reasoning r ON r.attempt_id = a.id
WHERE a.student_no % 10 = 0
ON CONFLICT (reasoning_id) DO NOTHING;

INSERT INTO challenge_messages (id, session_id, round_number, role, content, created_at)
SELECT
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid, 'edu-demo-1y:challenge-message:' || a.id || ':' || v.round_no || ':' || v.role),
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid, 'edu-demo-1y:challenge:branch:' || a.id),
  v.round_no, v.role, v.content, a.started_at + (v.round_no * 10 + v.message_order) * INTERVAL '1 minute'
FROM demo1y_attempts a
JOIN student_reasoning r ON r.attempt_id = a.id
CROSS JOIN (VALUES
  (1, 1, 'CHALLENGE_SUPPORT', 'Bạn dựa trên bằng chứng nào để đánh giá mức độ khẩn cấp?'),
  (1, 2, 'STUDENT', 'Tôi sẽ kiểm tra cảnh báo, mức độ ảnh hưởng và nguồn dữ liệu liên quan.'),
  (2, 3, 'CHALLENGE_SUPPORT', 'Nếu thông tin ban đầu chưa đầy đủ, bạn sẽ giới hạn rủi ro ra sao?'),
  (2, 4, 'STUDENT', 'Tôi sẽ chọn biện pháp có thể đảo ngược và đặt thời điểm đánh giá lại.')
) AS v(round_no, message_order, role, content)
WHERE a.student_no % 10 = 0
ON CONFLICT (id) DO NOTHING;

INSERT INTO challenge_support_sessions (id, review_submission_id, current_round, is_completed, created_at, updated_at)
SELECT
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid, 'edu-demo-1y:challenge:review:' || ri.id),
  ri.id, 2, TRUE, ri.submitted_at + INTERVAL '3 hours', ri.submitted_at + INTERVAL '4 hours'
FROM demo1y_review_items ri
WHERE ri.student_no % 10 = 0 AND ri.desired_status <> 'SUBMITTED'
ON CONFLICT (review_submission_id) DO NOTHING;

INSERT INTO challenge_messages (id, session_id, round_number, role, content, created_at)
SELECT
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid, 'edu-demo-1y:review-challenge-message:' || ri.id || ':' || v.round_no || ':' || v.role),
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid, 'edu-demo-1y:challenge:review:' || ri.id),
  v.round_no, v.role, v.content, ri.submitted_at + (v.round_no * 20 + v.message_order) * INTERVAL '1 minute'
FROM demo1y_review_items ri
CROSS JOIN (VALUES
  (1, 1, 'CHALLENGE_SUPPORT', 'Bạn đang dựa vào giả định nào khi đề xuất mở rộng?'),
  (1, 2, 'STUDENT', 'Tôi giả định nhu cầu đủ ổn định và cần kiểm tra bằng dữ liệu thử nghiệm.'),
  (2, 3, 'CHALLENGE_SUPPORT', 'Chỉ số nào sẽ khiến bạn dừng hoặc điều chỉnh kế hoạch?'),
  (2, 4, 'STUDENT', 'Tôi sẽ theo dõi chi phí, năng lực vận hành và mức độ quay lại của khách hàng.')
) AS v(round_no, message_order, role, content)
WHERE ri.student_no % 10 = 0 AND ri.desired_status <> 'SUBMITTED'
ON CONFLICT (id) DO NOTHING;

-- Non-sensitive activity history for the Admin recent-activity panel.
INSERT INTO audit_events (id, event_type, outcome, actor_id, target_id, meta, created_at)
SELECT
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid, 'edu-demo-1y:audit:' || n),
  CASE n % 4
    WHEN 0 THEN 'LOGIN_SUCCEEDED'
    WHEN 1 THEN 'CASE_GENERATED'
    WHEN 2 THEN 'CASE_STATUS_CHANGED'
    ELSE 'LOGIN_SUCCEEDED'
  END,
  'SUCCESS',
  CASE WHEN n % 4 IN (0, 3)
       THEN (SELECT id FROM demo1y_users WHERE role = 'STUDENT' ORDER BY user_no OFFSET ((n - 1) % 50) LIMIT 1)
       ELSE (SELECT lecturer_id FROM demo1y_courses ORDER BY course_no OFFSET ((n - 1) % 10) LIMIT 1)
  END,
  CASE WHEN n % 4 IN (0, 3) THEN NULL
       ELSE (SELECT id FROM demo1y_cases ORDER BY course_no, case_no OFFSET ((n - 1) % 50) LIMIT 1)
  END,
  CASE WHEN n % 4 IN (0, 3)
       THEN jsonb_build_object('source', 'one_year_demo_seed', 'eventNo', n)
       ELSE jsonb_build_object('source', 'one_year_demo_seed', 'durationMs', 700 + (n % 1800))
  END,
  NOW() - (((n * 7) % 365)::int * INTERVAL '1 day')
FROM generate_series(1, 240) AS n
ON CONFLICT (id) DO NOTHING;

INSERT INTO case_rubric_evaluations (id, case_id, evaluator_id, realism_score,
                                     difficulty_score, alignment_score, notes, created_at, updated_at)
SELECT
  uuid_generate_v5('39be4a35-fc6d-4e8d-a9b1-dbbbe1c51a79'::uuid, 'edu-demo-1y:rubric:' || c.id),
  c.id, c.lecturer_id,
  3 + (c.course_no % 3),
  3 + ((c.course_no + 1) % 3),
  4 + (c.course_no % 2),
  'Đánh giá demo cho artefact tình huống; đây không phải điểm của sinh viên.',
  c.created_at + INTERVAL '7 days', c.created_at + INTERVAL '7 days'
FROM demo1y_cases c
WHERE c.status = 'PUBLISHED'
ON CONFLICT (case_id, evaluator_id) DO NOTHING;

COMMIT;
