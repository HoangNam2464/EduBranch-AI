ALTER TABLE courses
  ADD COLUMN section_code VARCHAR(32) CHECK (section_code ~ '^[A-Z0-9][A-Z0-9._-]{0,31}$'),
  ADD COLUMN semester SMALLINT CHECK (semester BETWEEN 1 AND 3),
  ADD CONSTRAINT courses_offering_complete CHECK (
    (section_code IS NULL AND semester IS NULL) OR
    (section_code IS NOT NULL AND semester IS NOT NULL AND academic_year IS NOT NULL)
  );

-- Legacy offerings have no section or term. Two missing values still count as equal.
CREATE UNIQUE INDEX courses_active_offering_uq ON courses (
  lecturer_id, upper(regexp_replace(course_code, '[[:space:]]+', '', 'g')),
  section_code, semester, academic_year
) NULLS NOT DISTINCT WHERE is_active AND course_code IS NOT NULL;
