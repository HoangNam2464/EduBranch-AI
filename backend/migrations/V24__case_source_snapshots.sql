-- An upload ID is immutable. A replacement upload receives a different UUID.
CREATE TABLE case_source_snapshots (
  case_id uuid NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  chunk_id uuid NOT NULL,
  material_id uuid REFERENCES teaching_materials(id) ON DELETE SET NULL,
  chunk_index integer NOT NULL,
  page_number integer,
  chunk_sha256 char(64) NOT NULL,
  excerpt text,
  provider text,
  model text,
  generated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(case_id, chunk_id),
  CHECK (material_id IS NOT NULL OR excerpt IS NULL)
);
CREATE INDEX case_source_by_material ON case_source_snapshots(material_id);

CREATE FUNCTION redact_deleted_material() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.material_id IS NULL THEN NEW.excerpt := NULL; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER redact_case_source BEFORE UPDATE OF material_id ON case_source_snapshots
  FOR EACH ROW EXECUTE FUNCTION redact_deleted_material();

-- A new version inherits the actual parent's references, never a sibling's latest event.
CREATE FUNCTION copy_parent_sources() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO case_source_snapshots
    (case_id, chunk_id, material_id, chunk_index, page_number, chunk_sha256, excerpt, provider, model, generated_at)
  SELECT NEW.id, s.chunk_id, s.material_id, s.chunk_index, s.page_number, s.chunk_sha256,
         s.excerpt, s.provider, s.model, s.generated_at
    FROM case_source_snapshots s JOIN cases p ON p.id = s.case_id
   WHERE p.id = NEW.parent_case_id AND p.course_id = NEW.course_id AND p.case_group_id = NEW.case_group_id;
  RETURN NEW;
END;
$$;
CREATE TRIGGER inherit_case_sources AFTER INSERT ON cases
  FOR EACH ROW WHEN (NEW.parent_case_id IS NOT NULL) EXECUTE FUNCTION copy_parent_sources();

-- Backfill only evidence that still exists in the original course.
INSERT INTO case_source_snapshots
  (case_id, chunk_id, material_id, chunk_index, page_number, chunk_sha256, excerpt, provider, model, generated_at)
SELECT c.id, dc.id, dc.material_id, dc.chunk_index, dc.page_number,
       encode(sha256(convert_to(dc.chunk_text, 'UTF8')), 'hex'), dc.chunk_text,
       e.meta->>'provider', e.meta->>'model', e.created_at
FROM cases c
JOIN audit_events e ON e.target_id = c.id AND e.event_type = 'CASE_GENERATED'
JOIN document_chunks dc ON dc.course_id = c.course_id AND (e.meta->'sourceChunkIds') ? dc.id::text
JOIN teaching_materials tm ON tm.id=dc.material_id AND tm.course_id=c.course_id
WHERE dc.chunk_text IS NOT NULL
ON CONFLICT DO NOTHING;
