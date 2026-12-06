-- =============================================================================
-- Removes QA-016 disposable load identities, sessions, attempts, reasonings,
-- challenge sessions, audit logs, and enrollments cleanly under V1..V15 FK rules.
-- (Original Author: Nguyen Duc Anh, 13a99f9; extended for V11..V15 in Spec 027)
-- =============================================================================
BEGIN;

DELETE FROM challenge_support_sessions
WHERE reasoning_id IN (
  SELECT sr.id
  FROM student_reasoning sr
  JOIN branching_attempts ba ON ba.id = sr.attempt_id
  WHERE ba.student_id IN (
    SELECT id FROM users WHERE email LIKE 'qa016.student.%@load.edubranch.test'
  )
);

DELETE FROM lecturer_feedback
WHERE branching_attempt_id IN (
  SELECT id FROM branching_attempts
  WHERE student_id IN (
    SELECT id FROM users WHERE email LIKE 'qa016.student.%@load.edubranch.test'
  )
);

DELETE FROM student_reasoning
WHERE attempt_id IN (
  SELECT id FROM branching_attempts
  WHERE student_id IN (
    SELECT id FROM users WHERE email LIKE 'qa016.student.%@load.edubranch.test'
  )
);

DELETE FROM branching_attempts
WHERE student_id IN (
  SELECT id FROM users WHERE email LIKE 'qa016.student.%@load.edubranch.test'
);

DELETE FROM course_enrollments
WHERE student_id IN (
  SELECT id FROM users WHERE email LIKE 'qa016.student.%@load.edubranch.test'
);

DELETE FROM auth_sessions
WHERE user_id IN (
  SELECT id FROM users
  WHERE email LIKE 'qa016.student.%@load.edubranch.test'
     OR email = 'qa016.lecturer.foreign@load.edubranch.test'
);

DELETE FROM audit_events
WHERE actor_id IN (
  SELECT id FROM users
  WHERE email LIKE 'qa016.student.%@load.edubranch.test'
     OR email = 'qa016.lecturer.foreign@load.edubranch.test'
);

DELETE FROM users
WHERE email LIKE 'qa016.student.%@load.edubranch.test'
   OR email = 'qa016.lecturer.foreign@load.edubranch.test';

COMMIT;
