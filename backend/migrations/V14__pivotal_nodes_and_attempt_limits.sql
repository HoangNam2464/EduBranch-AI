-- =============================================================================
-- Migration V14: Pivotal Decision Nodes & Configurable Retry Ceiling (Spec 024)
-- =============================================================================
-- 1. Adds `is_pivotal BOOLEAN NOT NULL DEFAULT FALSE` on `case_nodes` (OPT-D C3 / D6)
--    so lecturers can mark pivotal decision nodes requiring non-empty trimmed
--    retrospective reasoning before final reflection submission.
-- 2. Adds `max_attempts INTEGER NULL CHECK (max_attempts IS NULL OR max_attempts >= 1)`
--    on `cases` (OPT-D C4) so lecturers can optionally cap new retry creation while
--    preserving 100% of historical attempts.
-- =============================================================================

ALTER TABLE case_nodes
    ADD COLUMN IF NOT EXISTS is_pivotal BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE cases
    ADD COLUMN IF NOT EXISTS max_attempts INTEGER NULL
        CONSTRAINT chk_cases_max_attempts_positive CHECK (max_attempts IS NULL OR max_attempts >= 1);
