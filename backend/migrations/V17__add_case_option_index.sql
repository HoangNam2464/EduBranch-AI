-- ==============================================================================
-- V17: Add deterministic business option_index to case_options
-- - Nullable for pre-existing historical rows whose original order was not persisted
--   (zero backfill via UUID or ctid; zero modifications to IDs or historical attempts).
-- - Non-negative integer check (0..N-1) when populated.
-- - Deferrable UNIQUE (node_id, option_index) constraint so multi-option reordering
--   within a transaction avoids transient uniqueness collisions while permitting
--   multiple historical NULL rows per node.
-- ==============================================================================
ALTER TABLE case_options
  ADD COLUMN IF NOT EXISTS option_index INTEGER;

ALTER TABLE case_options
  DROP CONSTRAINT IF EXISTS chk_case_options_option_index_nonneg;

ALTER TABLE case_options
  ADD CONSTRAINT chk_case_options_option_index_nonneg
  CHECK (option_index IS NULL OR option_index >= 0);

ALTER TABLE case_options
  DROP CONSTRAINT IF EXISTS uq_case_options_node_option_index;

ALTER TABLE case_options
  ADD CONSTRAINT uq_case_options_node_option_index
  UNIQUE (node_id, option_index)
  DEFERRABLE INITIALLY DEFERRED;
