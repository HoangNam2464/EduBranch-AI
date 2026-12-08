-- ==============================================================================
-- V16: Allow per-admin alert acknowledgement tracking keys in system_settings
-- Preserves the 5 platform setting keys while permitting `admin_alert_acks:<uuid>`
-- keys (up to 100 chars) for persisted operational alert triage.
-- ==============================================================================
ALTER TABLE system_settings DROP CONSTRAINT IF EXISTS system_settings_key_check;

ALTER TABLE system_settings ALTER COLUMN key TYPE VARCHAR(100);

ALTER TABLE system_settings
  ADD CONSTRAINT system_settings_key_check CHECK (
    key IN ('platformName', 'operatorUnit', 'loginNotice', 'supportEmail', 'aiPolicyNote')
    OR key LIKE 'admin_alert_acks:%'
  );
