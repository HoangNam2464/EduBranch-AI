-- Recovery of 13a99f9 / Nguyen Duc Anh, 2026-11-28. NOT EXECUTED in RCV-03.
-- Future authorized use: psql variables database_name, run_id, course_id, course_code,
-- fixture_users_json: exact 50 {id,email,password_hash,full_name,enrollment_id} records.
\set ON_ERROR_STOP on
\if :{?database_name}
\else
  \echo 'Explicit isolated database_name required'
  \quit 3
\endif
BEGIN;
CREATE TEMP TABLE qa016_run_guard ON COMMIT DROP AS
SELECT :'database_name'::text db, :'run_id'::text run_id,
       :'course_id'::uuid course_id, :'course_code'::text course_code;
CREATE TEMP TABLE qa016_exact_users ON COMMIT DROP AS
SELECT * FROM jsonb_to_recordset(:'fixture_users_json'::jsonb)
AS u(id uuid,email text,password_hash text,full_name text,enrollment_id uuid);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM qa016_run_guard g JOIN courses c ON c.id=g.course_id
    WHERE current_database()=g.db AND g.db ~ '^rcv03_[a-z0-9_]{6,80}$'
      AND g.run_id ~ '^[A-Za-z0-9_-]{6,80}$' AND c.course_code=g.course_code
      AND g.course_code='RCV03-'||g.run_id)
    OR (SELECT count(*) FROM qa016_exact_users) <> 50
    OR (SELECT count(DISTINCT id) FROM qa016_exact_users) <> 50
    OR (SELECT count(DISTINCT enrollment_id) FROM qa016_exact_users) <> 50
    OR EXISTS (SELECT 1 FROM qa016_exact_users f CROSS JOIN qa016_run_guard g
      WHERE left(f.email,length('qa016.'||g.run_id||'.')) <> 'qa016.'||g.run_id||'.'
      OR f.email !~ '@[A-Za-z0-9.-]*edubranch[.]test$')
    THEN RAISE EXCEPTION 'Isolated exact fixture ownership/target mismatch'; END IF;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM users u JOIN qa016_exact_users f ON u.id=f.id WHERE u.email<>f.email OR u.role<>'STUDENT')
    THEN RAISE EXCEPTION 'Exact cleanup identity mismatch'; END IF;
END $$;
DELETE FROM branching_attempts a USING qa016_exact_users f,users u
WHERE a.student_id=f.id AND u.id=f.id AND u.email=f.email;
DELETE FROM course_enrollments e USING qa016_exact_users f,qa016_run_guard g
WHERE e.id=f.enrollment_id AND e.student_id=f.id AND e.course_id=g.course_id;
DELETE FROM users u USING qa016_exact_users f WHERE u.id=f.id AND u.email=f.email AND u.role='STUDENT';
COMMIT;
