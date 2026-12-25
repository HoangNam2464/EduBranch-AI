-- Keep course codes, identities, invitations, and enrolments intact.
-- Align the imported QTKD catalogue with V26 and the faculty key used at registration.
UPDATE subject_catalog s
SET name = substr(s.name, char_length('[Mô phỏng] ') + 1)
WHERE starts_with(s.name, '[Mô phỏng] ')
  AND s.code ~ '^QTKD(20[1-9]|210)$'
  AND EXISTS (
    SELECT 1 FROM courses c
    WHERE c.course_code = s.code AND c.description LIKE '%Dữ liệu mô phỏng.%'
      AND '[Mô phỏng] ' || c.name = s.name
  );

WITH demo_courses AS (
  SELECT id, lecturer_id FROM courses
  WHERE course_code ~ '^QTKD(20[1-9]|210)$'
    AND description LIKE '%Dữ liệu mô phỏng.%'
)
UPDATE users u SET department = 'management', updated_at = now()
WHERE u.demo_login IS NOT NULL AND (
  (u.role = 'LECTURER' AND u.department = 'Quản trị kinh doanh'
    AND EXISTS (SELECT 1 FROM demo_courses WHERE lecturer_id = u.id))
  OR (u.role = 'STUDENT' AND u.department IS NULL
    AND EXISTS (SELECT 1 FROM course_enrollments e WHERE e.student_id = u.id)
    AND NOT EXISTS (
      SELECT 1 FROM course_enrollments e
      WHERE e.student_id = u.id AND NOT EXISTS (
        SELECT 1 FROM demo_courses d WHERE d.id = e.course_id
      )
    ))
);
