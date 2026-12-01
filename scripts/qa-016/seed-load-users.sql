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
  IF EXISTS (SELECT 1 FROM users u JOIN qa016_exact_users f ON u.id=f.id OR u.email=f.email)
    OR EXISTS (SELECT 1 FROM qa016_exact_users WHERE password_hash !~ '^[$]2[aby][$]12[$]' OR password_hash IS NULL)
    THEN RAISE EXCEPTION 'Existing identity or invalid password hash'; END IF;
END $$;
INSERT INTO users(id,email,password_hash,full_name,role,is_active)
SELECT id,email,password_hash,full_name,'STUDENT',TRUE FROM qa016_exact_users;
INSERT INTO course_enrollments(id,course_id,student_id)
SELECT u.enrollment_id,g.course_id,u.id FROM qa016_exact_users u CROSS JOIN qa016_run_guard g;
COMMIT;
