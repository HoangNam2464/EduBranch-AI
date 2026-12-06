-- Two-year local demo dataset for dashboards and learning-flow screens.
-- Safe to re-run: deterministic UUIDs and unique constraints prevent duplicates.
-- All timestamps are relative to execution time and span up to the previous 24 months.
-- Do not use this fixture outside a local development database.

BEGIN;
SET LOCAL TIME ZONE 'UTC';

CREATE TEMP TABLE demo2y_users ON COMMIT DROP AS
SELECT
  'STUDENT'::varchar AS role,
  n AS user_no,
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid, 'edu-demo-2y:student:' || n) AS id,
  'demo.2y.student.' || lpad(n::text, 3, '0') || '@edubranch.test' AS email,
  'Demo Student ' || lpad(n::text, 3, '0') AS full_name,
  NOW() - (((n * 137) % 700) + 30) * INTERVAL '1 day' AS created_at
FROM generate_series(1, 50) AS n
UNION ALL
SELECT
  'LECTURER'::varchar,
  n,
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid, 'edu-demo-2y:lecturer:' || n),
  'demo.2y.lecturer.' || lpad(n::text, 2, '0') || '@edubranch.test',
  'Demo Lecturer ' || lpad(n::text, 2, '0'),
  NOW() - (((n * 113) % 690) + 40) * INTERVAL '1 day'
FROM generate_series(1, 5) AS n;

-- Hash from the existing local demo seed; plaintext for all these test accounts is Demo@123456.
INSERT INTO users (id, email, password_hash, full_name, role, is_active, created_at, updated_at)
SELECT id, email,
       '$2b$12$38fkwcgXeFe/UPBa3VeFTOh0X3T0ccsfc3ucL/saNpUuZEm3OpuXi',
       full_name, role, TRUE, created_at, created_at
FROM demo2y_users
ON CONFLICT (id) DO UPDATE
SET email = EXCLUDED.email,
    password_hash = EXCLUDED.password_hash,
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    is_active = TRUE,
    created_at = EXCLUDED.created_at,
    updated_at = EXCLUDED.updated_at;

CREATE TEMP TABLE demo2y_courses ON COMMIT DROP AS
SELECT
  n AS course_no,
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid, 'edu-demo-2y:course:' || n) AS id,
  uuid_generate_v5(
    'd7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid,
    'edu-demo-2y:lecturer:' || (((n - 1) / 2) + 1)
  ) AS lecturer_id,
  CASE ((n - 1) % 5)
    WHEN 0 THEN 'Quản trị kinh doanh số'
    WHEN 1 THEN 'Tài chính và quyết định đầu tư'
    WHEN 2 THEN 'Chuỗi cung ứng và logistics'
    WHEN 3 THEN 'Marketing dựa trên dữ liệu'
    ELSE 'Đạo đức dữ liệu và AI'
  END || ' — Lớp ' || lpad(n::text, 2, '0') AS name,
  'DEMO2Y-' || lpad(n::text, 2, '0') AS course_code,
  'D2Y' || lpad(n::text, 5, '0') AS invite_code,
  NOW() - (((n * 53) % 690) + 30) * INTERVAL '1 day' AS created_at
FROM generate_series(1, 10) AS n;

INSERT INTO courses (id, name, description, course_code, lecturer_id, is_active,
                     invite_code, invite_code_active, created_at, updated_at)
SELECT id, name,
       'Khóa học demo với lịch sử dữ liệu hai năm để kiểm tra dashboard và các luồng học tập.',
       course_code, lecturer_id, TRUE, invite_code, TRUE, created_at, created_at
FROM demo2y_courses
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

CREATE TEMP TABLE demo2y_cases ON COMMIT DROP AS
SELECT
  c.course_no,
  c.id AS course_id,
  c.lecturer_id,
  v.case_no,
  v.case_key,
  v.learning_mode,
  v.status,
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid,
                   'edu-demo-2y:case:' || c.course_no || ':' || v.case_key) AS id,
  CASE v.case_key
    WHEN 'branch-published' THEN 'Ứng phó sự cố dữ liệu — lớp ' || lpad(c.course_no::text, 2, '0')
    WHEN 'review-published' THEN 'Quyết định mở rộng thị trường — lớp ' || lpad(c.course_no::text, 2, '0')
    WHEN 'branch-draft' THEN 'Dự thảo: Lựa chọn chiến lược — lớp ' || lpad(c.course_no::text, 2, '0')
    WHEN 'review-reviewed' THEN 'Đánh giá phương án nhà cung cấp — lớp ' || lpad(c.course_no::text, 2, '0')
    ELSE 'Phân tích đầu tư trong điều kiện bất định — lớp ' || lpad(c.course_no::text, 2, '0')
  END AS title,
  c.created_at AS course_created_at,
  GREATEST(c.created_at + INTERVAL '3 days',
           NOW() - ((((c.course_no * 19 + v.case_no * 23) % 680) + 20)::int * INTERVAL '1 day')) AS created_at
FROM demo2y_courses c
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
       'Tình huống học tập demo phục vụ kiểm thử dữ liệu dashboard trong môi trường local.',
       course_id, lecturer_id, status, 1, learning_mode,
       CASE WHEN learning_mode = 'REVIEW_STUDY'
            THEN 'Doanh nghiệp đang đối mặt với biến động thị trường, giới hạn ngân sách và nhiều nhóm liên quan có ưu tiên khác nhau.'
            ELSE NULL END,
       CASE WHEN learning_mode = 'REVIEW_STUDY'
            THEN 'Hãy đề xuất phương án, giải thích các đánh đổi và nêu thông tin cần thu thập trước khi quyết định.'
            ELSE NULL END,
       created_at, created_at
FROM demo2y_cases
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

CREATE TEMP TABLE demo2y_nodes ON COMMIT DROP AS
SELECT
  c.id AS case_id,
  c.course_no,
  c.case_key,
  v.node_key,
  v.node_index,
  v.is_terminal,
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid,
                   'edu-demo-2y:node:' || c.id || ':' || v.node_key) AS id
FROM demo2y_cases c
CROSS JOIN (VALUES
  ('root', 0, FALSE),
  ('outcome-a', 1, TRUE),
  ('outcome-b', 2, TRUE)
) AS v(node_key, node_index, is_terminal)
WHERE c.learning_mode = 'BRANCHING_STUDY';

INSERT INTO case_nodes (id, case_id, situation, is_terminal, node_index)
SELECT n.id, n.case_id,
       CASE n.node_key
         WHEN 'root' THEN 'Ban điều hành phát hiện vấn đề cần xử lý và phải chọn hướng phản hồi đầu tiên.'
         WHEN 'outcome-a' THEN 'Phương án được triển khai có kiểm soát; nhóm theo dõi kết quả và cập nhật các bên liên quan.'
         ELSE 'Phương án được trì hoãn để thu thập thêm thông tin; rủi ro và chi phí cơ hội tiếp tục được theo dõi.'
       END,
       n.is_terminal, n.node_index
FROM demo2y_nodes n
ON CONFLICT (id) DO UPDATE
SET case_id = EXCLUDED.case_id,
    situation = EXCLUDED.situation,
    is_terminal = EXCLUDED.is_terminal,
    node_index = EXCLUDED.node_index;

UPDATE cases c
SET root_node_id = n.id
FROM demo2y_nodes n
WHERE n.case_id = c.id AND n.node_key = 'root'
  AND c.root_node_id IS DISTINCT FROM n.id;

CREATE TEMP TABLE demo2y_options ON COMMIT DROP AS
SELECT
  c.id AS case_id,
  c.course_no,
  r.id AS node_id,
  t.id AS next_node_id,
  v.option_no,
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid,
                   'edu-demo-2y:option:' || c.id || ':' || v.option_no) AS id
FROM demo2y_cases c
JOIN demo2y_nodes r ON r.case_id = c.id AND r.node_key = 'root'
CROSS JOIN (VALUES (1, 'outcome-a'), (2, 'outcome-b')) AS v(option_no, target_key)
JOIN demo2y_nodes t ON t.case_id = c.id AND t.node_key = v.target_key
WHERE c.learning_mode = 'BRANCHING_STUDY';

INSERT INTO case_options (id, node_id, option_text, consequence, next_node_id)
SELECT id, node_id,
       CASE option_no
         WHEN 1 THEN 'Ưu tiên hành động sớm, giới hạn rủi ro và thông báo kế hoạch.'
         ELSE 'Thu thập thêm dữ liệu trước khi cam kết nguồn lực.'
       END,
       CASE option_no
         WHEN 1 THEN 'Tốc độ xử lý tăng nhưng cần phối hợp để giảm tác động ngoài dự kiến.'
         ELSE 'Quyết định có thêm căn cứ nhưng thời gian chờ có thể làm tăng chi phí cơ hội.'
       END,
       next_node_id
FROM demo2y_options
ON CONFLICT (id) DO UPDATE
SET node_id = EXCLUDED.node_id,
    option_text = EXCLUDED.option_text,
    consequence = EXCLUDED.consequence,
    next_node_id = EXCLUDED.next_node_id;

CREATE TEMP TABLE demo2y_enrollments ON COMMIT DROP AS
SELECT
  s.user_no AS student_no,
  c.course_no,
  s.id AS student_id,
  c.id AS course_id,
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid,
                   'edu-demo-2y:enrollment:' || s.user_no || ':' || c.course_no) AS id,
  GREATEST(s.created_at + INTERVAL '1 day', c.created_at + INTERVAL '1 day',
           NOW() - ((((s.user_no * 13 + c.course_no * 29) % 600) + 7)::int * INTERVAL '1 day')) AS enrolled_at
FROM demo2y_users s
CROSS JOIN LATERAL (
  VALUES (((s.user_no - 1) % 10) + 1), (((s.user_no + 4) % 10) + 1)
) AS assigned(course_no)
JOIN demo2y_courses c ON c.course_no = assigned.course_no
WHERE s.role = 'STUDENT';

INSERT INTO course_enrollments (id, course_id, student_id, enrolled_at)
SELECT id, course_id, student_id, enrolled_at
FROM demo2y_enrollments
ON CONFLICT (course_id, student_id) DO NOTHING;

CREATE TEMP TABLE demo2y_attempts ON COMMIT DROP AS
SELECT
  e.student_no,
  e.course_no,
  e.student_id,
  e.course_id,
  c.id AS case_id,
  a.attempt_no,
  ((e.student_no + e.course_no + a.attempt_no) % 4 <> 0) AS is_completed,
  ((e.student_no + e.course_no + a.attempt_no) % 2 + 1) AS option_no,
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid,
                   'edu-demo-2y:attempt:' || e.student_no || ':' || e.course_no || ':' || a.attempt_no) AS id,
  e.enrolled_at,
  GREATEST(e.enrolled_at + INTERVAL '1 day',
           NOW() - ((((e.student_no * 11 + e.course_no * 23 + a.attempt_no * 31) % 690) + 1)::int * INTERVAL '1 day'))
    + ((a.attempt_no - 1) * INTERVAL '3 days') AS started_at,
  r.id AS root_node_id,
  terminal.id AS terminal_node_id,
  opt.id AS option_id
FROM demo2y_enrollments e
JOIN demo2y_cases c ON c.course_no = e.course_no
  AND c.case_key = 'branch-published'
CROSS JOIN LATERAL (VALUES (1), (2)) AS a(attempt_no)
JOIN demo2y_nodes r ON r.case_id = c.id AND r.node_key = 'root'
JOIN demo2y_options opt ON opt.case_id = c.id
  AND opt.option_no = ((e.student_no + e.course_no + a.attempt_no) % 2 + 1)
JOIN demo2y_nodes terminal ON terminal.case_id = c.id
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
FROM demo2y_attempts a
ON CONFLICT (student_id, case_id, attempt_number) DO NOTHING;

INSERT INTO student_reasoning (id, attempt_id, node_id, selected_option_id, reasoning_text, submitted_at)
SELECT
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid, 'edu-demo-2y:reasoning:' || a.id),
  a.id, a.root_node_id, a.option_id,
  CASE WHEN a.student_no % 3 = 0
       THEN 'Tôi cân nhắc mức độ khẩn cấp, ảnh hưởng tới người dùng và khả năng kiểm chứng thông tin.'
       ELSE NULL END,
  a.started_at + INTERVAL '10 minutes'
FROM demo2y_attempts a
WHERE a.is_completed
ON CONFLICT (attempt_id, node_id) DO NOTHING;

CREATE TEMP TABLE demo2y_review_items ON COMMIT DROP AS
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
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid,
                   'edu-demo-2y:review-submission:' || e.student_no || ':' || e.course_no) AS id,
  GREATEST(e.enrolled_at + INTERVAL '5 days',
           NOW() - ((((e.student_no * 7 + e.course_no * 13) % 670) + 10)::int * INTERVAL '1 day')) AS submitted_at
FROM demo2y_enrollments e
JOIN demo2y_cases c ON c.course_no = e.course_no
  AND c.case_key = 'review-published';

INSERT INTO review_study_submissions (
  id, student_id, case_id, student_analysis, proposed_solution, reasoning_text,
  submission_status, reflection_status, submitted_at, updated_at
)
SELECT id, student_id, case_id,
       'The student compares growth opportunities, delivery capacity, cost and uncertainty.',
       'Pilot the expansion in a limited number of locations, then review the results before scaling.',
       'This approach limits the initial commitment while collecting evidence about demand and operations.',
       'SUBMITTED', 'NOT_STARTED', submitted_at, submitted_at
FROM demo2y_review_items
ON CONFLICT (student_id, case_id) DO NOTHING;

UPDATE review_study_submissions rs
SET submission_status = 'REVIEWED',
    updated_at = ri.submitted_at + INTERVAL '1 day'
FROM demo2y_review_items ri
WHERE rs.id = ri.id
  AND ri.desired_status IN ('REVIEWED', 'REFLECTED')
  AND rs.submission_status = 'SUBMITTED';

UPDATE review_study_submissions rs
SET submission_status = 'REFLECTED',
    reflection_status = 'SUBMITTED',
    reflection_text = 'Sau khi xem phản hồi, tôi sẽ kiểm tra lại giả định về nhu cầu và điều chỉnh tiêu chí mở rộng.',
    reflection_submitted_at = ri.submitted_at + INTERVAL '2 days',
    updated_at = ri.submitted_at + INTERVAL '2 days'
FROM demo2y_review_items ri
WHERE rs.id = ri.id
  AND ri.desired_status = 'REFLECTED'
  AND rs.submission_status = 'REVIEWED';

INSERT INTO lecturer_feedback (id, lecturer_id, branching_attempt_id, review_submission_id,
                              feedback_text, created_at, updated_at)
SELECT
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid, 'edu-demo-2y:feedback:review:' || ri.id),
  c.lecturer_id, NULL, ri.id,
  'Phản hồi demo: hãy làm rõ giả định chính, bằng chứng cần theo dõi và điều kiện để điều chỉnh phương án.',
  ri.submitted_at + INTERVAL '1 day', ri.submitted_at + INTERVAL '1 day'
FROM demo2y_review_items ri
JOIN demo2y_courses c ON c.id = ri.course_id
WHERE ri.desired_status IN ('REVIEWED', 'REFLECTED')
ON CONFLICT (id) DO NOTHING;

INSERT INTO lecturer_feedback (id, lecturer_id, branching_attempt_id, review_submission_id,
                              feedback_text, created_at, updated_at)
SELECT
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid, 'edu-demo-2y:feedback:branch:' || a.id),
  c.lecturer_id, a.id, NULL,
  'Phản hồi demo: hãy liên hệ lựa chọn với bằng chứng, tác động tới các bên và bước tiếp theo.',
  a.started_at + INTERVAL '2 days', a.started_at + INTERVAL '2 days'
FROM demo2y_attempts a
JOIN demo2y_courses c ON c.id = a.course_id
WHERE a.is_completed AND a.student_no % 5 = 0
ON CONFLICT (id) DO NOTHING;

-- Small, deterministic Challenge Support examples without fabricating scores or grades.
INSERT INTO challenge_support_sessions (id, reasoning_id, current_round, is_completed, created_at, updated_at)
SELECT
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid, 'edu-demo-2y:challenge:branch:' || a.id),
  r.id, 2, TRUE, a.started_at + INTERVAL '15 minutes', a.started_at + INTERVAL '25 minutes'
FROM demo2y_attempts a
JOIN student_reasoning r ON r.attempt_id = a.id
WHERE a.student_no % 10 = 0
ON CONFLICT (reasoning_id) DO NOTHING;

INSERT INTO challenge_messages (id, session_id, round_number, role, content, created_at)
SELECT
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid, 'edu-demo-2y:challenge-message:' || a.id || ':' || v.round_no || ':' || v.role),
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid, 'edu-demo-2y:challenge:branch:' || a.id),
  v.round_no, v.role, v.content, a.started_at + (v.round_no * 10 + v.message_order) * INTERVAL '1 minute'
FROM demo2y_attempts a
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
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid, 'edu-demo-2y:challenge:review:' || ri.id),
  ri.id, 2, TRUE, ri.submitted_at + INTERVAL '3 hours', ri.submitted_at + INTERVAL '4 hours'
FROM demo2y_review_items ri
WHERE ri.student_no % 10 = 0 AND ri.desired_status <> 'SUBMITTED'
ON CONFLICT (review_submission_id) DO NOTHING;

INSERT INTO challenge_messages (id, session_id, round_number, role, content, created_at)
SELECT
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid, 'edu-demo-2y:review-challenge-message:' || ri.id || ':' || v.round_no || ':' || v.role),
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid, 'edu-demo-2y:challenge:review:' || ri.id),
  v.round_no, v.role, v.content, ri.submitted_at + (v.round_no * 20 + v.message_order) * INTERVAL '1 minute'
FROM demo2y_review_items ri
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
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid, 'edu-demo-2y:audit:' || n),
  CASE n % 4
    WHEN 0 THEN 'LOGIN_SUCCEEDED'
    WHEN 1 THEN 'CASE_GENERATED'
    WHEN 2 THEN 'CASE_STATUS_CHANGED'
    ELSE 'LOGIN_SUCCEEDED'
  END,
  'SUCCESS',
  CASE WHEN n % 4 IN (0, 3)
       THEN (SELECT id FROM demo2y_users WHERE role = 'STUDENT' ORDER BY user_no OFFSET ((n - 1) % 50) LIMIT 1)
       ELSE (SELECT lecturer_id FROM demo2y_courses ORDER BY course_no OFFSET ((n - 1) % 10) LIMIT 1)
  END,
  CASE WHEN n % 4 IN (0, 3) THEN NULL
       ELSE (SELECT id FROM demo2y_cases ORDER BY course_no, case_no OFFSET ((n - 1) % 50) LIMIT 1)
  END,
  CASE WHEN n % 4 IN (0, 3)
       THEN jsonb_build_object('source', 'two_year_demo_seed', 'eventNo', n)
       ELSE jsonb_build_object('source', 'two_year_demo_seed', 'durationMs', 700 + (n % 1800))
  END,
  NOW() - (((n * 7) % 730)::int * INTERVAL '1 day')
FROM generate_series(1, 240) AS n
ON CONFLICT (id) DO NOTHING;

INSERT INTO case_rubric_evaluations (id, case_id, evaluator_id, realism_score,
                                     difficulty_score, alignment_score, notes, created_at, updated_at)
SELECT
  uuid_generate_v5('d7c2c940-6ed1-5df3-a7cf-198b64d2ee90'::uuid, 'edu-demo-2y:rubric:' || c.id),
  c.id, c.lecturer_id,
  3 + (c.course_no % 3),
  3 + ((c.course_no + 1) % 3),
  4 + (c.course_no % 2),
  'Đánh giá demo cho artefact tình huống; đây không phải điểm của sinh viên.',
  c.created_at + INTERVAL '7 days', c.created_at + INTERVAL '7 days'
FROM demo2y_cases c
WHERE c.status = 'PUBLISHED'
ON CONFLICT (case_id, evaluator_id) DO NOTHING;

COMMIT;
