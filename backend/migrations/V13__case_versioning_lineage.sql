-- ==============================================================================
-- V13__case_versioning_lineage.sql
-- BLOCK 04 / SLICE-05 (Spec 023 — OPT-D #10, D1–D4, C6):
--   1. Add lineage columns case_group_id and parent_case_id on cases while
--      preserving the strict 4-state lifecycle CHECK
--      (status IN ('DRAFT', 'REVIEWED', 'APPROVED', 'PUBLISHED')).
--   2. Backfill existing pre-V13 cases with case_group_id = id and enforce
--      NOT NULL + BEFORE INSERT compatibility trigger so root cases always
--      default case_group_id to their own id when omitted.
--   3. Add uq_cases_group_version (case_group_id, version) and composite index
--      idx_cases_course_group_status for version history & student routing.
-- ==============================================================================

ALTER TABLE cases
    ADD COLUMN IF NOT EXISTS case_group_id UUID,
    ADD COLUMN IF NOT EXISTS parent_case_id UUID REFERENCES cases(id) ON DELETE SET NULL;

UPDATE cases
   SET case_group_id = id
 WHERE case_group_id IS NULL;

CREATE OR REPLACE FUNCTION fn_cases_default_case_group_id()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.id IS NULL THEN
        NEW.id := uuid_generate_v4();
    END IF;
    IF NEW.case_group_id IS NULL THEN
        NEW.case_group_id := NEW.id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_cases_default_case_group_id ON cases;
CREATE TRIGGER trg_cases_default_case_group_id
    BEFORE INSERT ON cases
    FOR EACH ROW
    EXECUTE FUNCTION fn_cases_default_case_group_id();

ALTER TABLE cases
    ALTER COLUMN case_group_id SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_cases_group_version
    ON cases (case_group_id, version);

CREATE INDEX IF NOT EXISTS idx_cases_course_group_status
    ON cases (course_id, case_group_id, status, version DESC);
