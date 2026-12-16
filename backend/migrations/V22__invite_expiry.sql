ALTER TABLE courses ADD COLUMN invite_expires_at timestamptz;
UPDATE courses SET invite_expires_at = CURRENT_TIMESTAMP + interval '72 hours'
 WHERE invite_code IS NOT NULL AND invite_code_active IS TRUE;
-- Imported codes also expire. A code created through NestJS always sets an explicit TTL.
ALTER TABLE courses ALTER COLUMN invite_expires_at SET DEFAULT (CURRENT_TIMESTAMP + interval '2 hours');
