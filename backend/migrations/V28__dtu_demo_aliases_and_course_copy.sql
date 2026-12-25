-- Keep demo identities separate from institutional mail, recovery and OAuth.
-- Preserve V18 login names for existing password logins, including printed rosters.
ALTER TABLE users ADD COLUMN legacy_demo_login varchar(255);
ALTER TABLE users DROP CONSTRAINT users_demo_login_format;
ALTER TABLE users ADD CONSTRAINT users_demo_login_format CHECK (
  (demo_login IS NULL AND legacy_demo_login IS NULL) OR
  (demo_login IS NOT NULL AND role IN ('STUDENT','LECTURER') AND (
    (legacy_demo_login IS NULL AND demo_login ~ '^[a-z]+@gmail[.]com$'
      AND email IN (split_part(demo_login,'@',1) || '@sv.edubranchai.id.vn',
                    split_part(demo_login,'@',1) || '@gv.edubranchai.id.vn'))
    OR
    (legacy_demo_login IS NOT NULL AND legacy_demo_login ~ '^[a-z]+@gmail[.]com$'
      AND email = split_part(legacy_demo_login,'@',1) ||
        CASE WHEN role = 'STUDENT' THEN '@sv.dtu.edubranchai.id.vn' ELSE '@gv.dtu.edubranchai.id.vn' END
      AND demo_login = email)
  ))
);
CREATE UNIQUE INDEX users_legacy_demo_login_unique ON users (legacy_demo_login)
  WHERE legacy_demo_login IS NOT NULL;

UPDATE users u
SET legacy_demo_login = demo_login,
    email = replace(email,'.edubranchai.id.vn','.dtu.edubranchai.id.vn'),
    demo_login = replace(email,'.edubranchai.id.vn','.dtu.edubranchai.id.vn'),
    updated_at = now()
WHERE demo_login IS NOT NULL AND department = 'management'
  AND NOT EXISTS (SELECT 1 FROM users r WHERE r.email =
    replace(u.email,'.edubranchai.id.vn','.dtu.edubranchai.id.vn'));

UPDATE courses
SET description = rtrim(left(description, -char_length('Dữ liệu mô phỏng.'))),
    updated_at = now()
WHERE course_code ~ '^QTKD(20[1-9]|210)$'
  AND description LIKE '% Dữ liệu mô phỏng.';

-- Historical notifications embed the course label as it was when sent.
UPDATE notifications n
SET body = replace(n.body, c.course_code || ' · [Mô phỏng] ' || c.name,
                           c.course_code || ' · ' || c.name)
FROM cases k JOIN courses c ON c.id = k.course_id
WHERE k.id = n.case_id AND c.course_code ~ '^QTKD(20[1-9]|210)$'
  AND strpos(n.body, c.course_code || ' · [Mô phỏng] ' || c.name) > 0;
