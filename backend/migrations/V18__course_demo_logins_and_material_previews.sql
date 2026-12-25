-- A demo login is never a contact address, recovery destination or OAuth identity.
ALTER TABLE users ADD COLUMN demo_login varchar(255);
ALTER TABLE users ADD CONSTRAINT users_demo_login_format CHECK (
    demo_login IS NULL OR (
        role IN ('STUDENT', 'LECTURER')
        AND demo_login ~ '^[a-z]+@gmail[.]com$'
        AND email IN (split_part(demo_login, '@', 1) || '@sv.edubranchai.id.vn',
                      split_part(demo_login, '@', 1) || '@gv.edubranchai.id.vn')
    )
);
CREATE UNIQUE INDEX users_demo_login_unique ON users (demo_login) WHERE demo_login IS NOT NULL;

-- A readable excerpt of the source file is independent of model ingestion.
ALTER TABLE teaching_materials ADD COLUMN preview_text text
    CHECK (char_length(preview_text) <= 50000);
