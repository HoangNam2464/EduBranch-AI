-- ==============================================================================
-- V12__course_audit_event_types.sql
-- BLOCK 03 / SLICE-04 (Spec 022 — OPT-D B1, B5, B6):
--   Widen audit_events_event_type_check to allow COURSE_ARCHIVED and
--   COURSE_RESTORED events emitted when an Administrator archives or restores
--   a course on 10.5. Historical courses.course_code remains nullable in SQL
--   so legacy records without a course code are preserved without fake codes.
-- ==============================================================================

ALTER TABLE audit_events
    DROP CONSTRAINT IF EXISTS audit_events_event_type_check;

ALTER TABLE audit_events
    ADD CONSTRAINT audit_events_event_type_check CHECK (
        event_type IN (
            'LOGIN_SUCCEEDED',
            'LOGIN_FAILED',
            'USER_LOCKED',
            'USER_UNLOCKED',
            'USER_ROLE_CHANGED',
            'LECTURER_VERIFIED',
            'LECTURER_REJECTED',
            'COURSE_ARCHIVED',
            'COURSE_RESTORED',
            'CASE_GENERATED',
            'CASE_GENERATION_FAILED',
            'CASE_STATUS_CHANGED',
            'MATERIAL_UPLOADED',
            'SETTINGS_UPDATED'
        )
    );
