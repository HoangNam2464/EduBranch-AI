-- Only mapped subjects are restricted. Existing unscoped catalogs stay usable.
CREATE TABLE subject_programs (
  subject_code varchar(32) NOT NULL REFERENCES subject_catalog(code),
  department varchar(255) NOT NULL CHECK (btrim(department) <> ''),
  major text NOT NULL CHECK (btrim(major) <> ''),
  PRIMARY KEY(subject_code, department, major)
);

CREATE FUNCTION subject_available_to(subject varchar, teacher uuid)
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT NOT EXISTS (SELECT 1 FROM subject_programs WHERE subject_code = subject)
    OR EXISTS (
      SELECT 1 FROM subject_programs p JOIN users u ON u.department = p.department
      WHERE p.subject_code = subject AND u.id = teacher AND u.role = 'LECTURER'
    )
$$;
