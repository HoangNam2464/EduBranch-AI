CREATE TABLE subject_catalog (
  code varchar(32) PRIMARY KEY CHECK (code = upper(btrim(code)) AND length(code) > 0),
  name varchar(200) NOT NULL CHECK (length(btrim(name)) >= 2),
  active boolean NOT NULL DEFAULT TRUE
);
-- Preserve historical rows as-is. Only use existing codes for the initial list.
INSERT INTO subject_catalog(code, name)
SELECT DISTINCT ON (upper(btrim(course_code))) upper(btrim(course_code)), btrim(name)
FROM courses
WHERE btrim(course_code) <> '' AND length(btrim(name)) BETWEEN 2 AND 200
ORDER BY upper(btrim(course_code)), is_active DESC, updated_at DESC, id;
