-- =============================================================================
-- QA-016 Local-Only Load & RBAC Fixtures (Original Author: Nguyen Duc Anh, 13a99f9;
-- updated for V1..V15 compatibility in Spec 027).
-- Password for all QA-016 accounts: Demo@123456 (bcrypt 12 rounds).
-- Run scripts/qa-016/cleanup-load-users.sql after evidence capture.
-- =============================================================================
BEGIN;

-- 1. Owner Lecturer + Foreign Lecturer (V11 lecturer_verification_status = 'VERIFIED')
INSERT INTO users (
  id, email, password_hash, full_name, role, is_active,
  department, lecturer_verification_status, lecturer_verified_at
)
VALUES
  (
    '10000000-0000-4000-8000-000000000001',
    'lecturer.demo@edubranch.test',
    '$2b$12$38fkwcgXeFe/UPBa3VeFTOh0X3T0ccsfc3ucL/saNpUuZEm3OpuXi',
    'QA-016 Owner Lecturer',
    'LECTURER',
    TRUE,
    'Faculty of Business Administration',
    'VERIFIED',
    NOW()
  ),
  (
    'a0160000-0000-4000-8000-000000000051',
    'qa016.lecturer.foreign@load.edubranch.test',
    '$2b$12$38fkwcgXeFe/UPBa3VeFTOh0X3T0ccsfc3ucL/saNpUuZEm3OpuXi',
    'QA-016 Foreign Lecturer',
    'LECTURER',
    TRUE,
    'Faculty of Law',
    'VERIFIED',
    NOW()
  )
ON CONFLICT (email) DO UPDATE
   SET lecturer_verification_status = 'VERIFIED',
       lecturer_verified_at = COALESCE(users.lecturer_verified_at, NOW()),
       is_active = TRUE;

-- 2. 50 Concurrent Student Virtual Users (V11 student_code populated)
INSERT INTO users (
  id, email, password_hash, full_name, role, is_active,
  student_code, lecturer_verification_status
)
SELECT
  ('a0160000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
  'qa016.student.' || lpad(n::text, 2, '0') || '@load.edubranch.test',
  '$2b$12$38fkwcgXeFe/UPBa3VeFTOh0X3T0ccsfc3ucL/saNpUuZEm3OpuXi',
  'QA-016 Student ' || lpad(n::text, 2, '0'),
  'STUDENT',
  TRUE,
  'QA016-S' || lpad(n::text, 2, '0'),
  'NOT_APPLICABLE'
FROM generate_series(1, 50) AS n
ON CONFLICT (id) DO NOTHING;

-- 3. Owned Course Fixture (idempotent on clean-room or existing demo DB)
INSERT INTO courses (id, name, description, course_code, lecturer_id, is_active, invite_code, invite_code_active)
SELECT
  '20000000-0000-4000-8000-000000000001',
  'QA-016 Strategic Operations & Crisis Decision-Making',
  'Load-test course fixture for 50-student concurrent Branching Study traversal and RBAC verification.',
  'QA016-OPS',
  u.id,
  TRUE,
  'QA016INV',
  TRUE
FROM users u
WHERE u.email = 'lecturer.demo@edubranch.test'
ON CONFLICT (id) DO NOTHING;

-- 4. Published BRANCHING_STUDY Case + Unpublished DRAFT Case (INV-01 negative probe)
INSERT INTO cases (id, case_group_id, title, description, course_id, created_by, status, version, learning_mode)
SELECT
  '30000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  'QA-016 Published Branching Case: Regional Cold-Chain Outage',
  'Two-step branching decision scenario under cold-chain logistics disruption.',
  '20000000-0000-4000-8000-000000000001',
  u.id,
  'PUBLISHED',
  1,
  'BRANCHING_STUDY'
FROM users u
WHERE u.email = 'lecturer.demo@edubranch.test'
ON CONFLICT (id) DO NOTHING;

INSERT INTO cases (id, case_group_id, title, description, course_id, created_by, status, version, learning_mode)
SELECT
  '30000000-0000-4000-8000-000000000003',
  '30000000-0000-4000-8000-000000000003',
  'QA-016 Unpublished Draft Case (INV-01 Probe)',
  'Unpublished draft case that must remain strictly inaccessible (403) to students.',
  '20000000-0000-4000-8000-000000000001',
  u.id,
  'DRAFT',
  1,
  'BRANCHING_STUDY'
FROM users u
WHERE u.email = 'lecturer.demo@edubranch.test'
ON CONFLICT (id) DO NOTHING;

-- 5. Terminal A Valid Decision Tree Nodes & Options for 30000000-0000-4000-8000-000000000001
INSERT INTO case_nodes (id, case_id, situation, is_terminal, is_pivotal, node_index)
VALUES
  (
    '40000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    'A regional cold-storage hub loses backup refrigeration with 14 hours of vaccine buffer remaining. Which immediate dispatch protocol do you activate?',
    FALSE,
    TRUE,
    0
  ),
  (
    '40000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000001',
    'Reefer fleet rerouting secures 70% capacity, but hospital clinics request transparent ETA commitments within 60 minutes. How do you allocate the remaining 30%?',
    FALSE,
    FALSE,
    1
  ),
  (
    '40000000-0000-4000-8000-000000000003',
    '30000000-0000-4000-8000-000000000001',
    'OUTCOME: Zero spoilage across high-acuity clinics; transparent SLA escalation preserves cold-chain audit compliance.',
    TRUE,
    FALSE,
    2
  )
ON CONFLICT (id) DO NOTHING;

UPDATE cases
   SET root_node_id = '40000000-0000-4000-8000-000000000001'
 WHERE id = '30000000-0000-4000-8000-000000000001'
   AND root_node_id IS NULL;

INSERT INTO case_options (id, node_id, option_text, consequence, next_node_id)
VALUES
  (
    '50000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    'Activate cross-docking to insulated reefer trucks and prioritize Tier-1 hospitals.',
    'Secures 70% cold-chain continuity immediately while requiring secondary clinic allocation.',
    '40000000-0000-4000-8000-000000000002'
  ),
  (
    '50000000-0000-4000-8000-000000000002',
    '40000000-0000-4000-8000-000000000001',
    'Hold all shipments inside the sealed hub while awaiting generator replacement parts.',
    'Risks total thermal excursion if replacement parts are delayed past the 14-hour threshold.',
    '40000000-0000-4000-8000-000000000003'
  ),
  (
    '50000000-0000-4000-8000-000000000003',
    '40000000-0000-4000-8000-000000000002',
    'Publish real-time temperature telemetry and dispatch mutual-aid courier vans for remaining clinics.',
    'Preserves 100% batch integrity with +6% emergency logistics surcharge.',
    '40000000-0000-4000-8000-000000000003'
  ),
  (
    '50000000-0000-4000-8000-000000000004',
    '40000000-0000-4000-8000-000000000002',
    'Defer clinic notifications until final delivery confirmation.',
    'Creates scheduling confusion at outpatient clinics despite preserving payload temperature.',
    '40000000-0000-4000-8000-000000000003'
  )
ON CONFLICT (id) DO NOTHING;

-- 6. Enroll all 50 QA-016 Students into Course 20000000-0000-4000-8000-000000000001
INSERT INTO course_enrollments (id, course_id, student_id)
SELECT
  ('b0160000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
  '20000000-0000-4000-8000-000000000001',
  ('a0160000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
FROM generate_series(1, 50) AS n
ON CONFLICT (course_id, student_id) DO NOTHING;

COMMIT;
