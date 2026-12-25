-- ==============================================================================
-- EduBranch AI — V9 Legacy V1 Skeleton Cleanup & Lecturer Feedback Uniqueness
-- Source of Truth: Spec 019 (SLICE-01, PO Option D Directive T6, 2026-12-06)
-- ==============================================================================
-- 1. Verifies zero rows exist in the 4 retired V1 skeleton tables carrying
--    forbidden terminology (debate_messages, debate_sessions, student_arguments,
--    simulation_sessions) before dropping them in reverse FK dependency order.
--    Halts via RAISE EXCEPTION (rolling back the transaction) if any legacy table
--    is non-empty — never deletes user or historical data silently.
-- 2. Verifies zero duplicate target references exist in lecturer_feedback before
--    replacing non-unique partial indexes with physical UNIQUE partial indexes
--    (uq_feedback_branching_attempt, uq_feedback_review_submission).
-- ==============================================================================

DO $$
DECLARE
    v_tbl TEXT;
    v_cnt BIGINT;
    v_dup_attempts BIGINT;
    v_dup_submissions BIGINT;
BEGIN
    -- Step 1: Fail-closed empty check across all 4 retired V1 skeleton tables
    FOREACH v_tbl IN ARRAY ARRAY[
        'debate_messages',
        'debate_sessions',
        'student_arguments',
        'simulation_sessions'
    ]
    LOOP
        IF to_regclass('public.' || v_tbl) IS NOT NULL THEN
            EXECUTE format('SELECT COUNT(*) FROM public.%I', v_tbl) INTO v_cnt;
            IF v_cnt > 0 THEN
                RAISE EXCEPTION
                    'V9 legacy cleanup aborted: table public.% contains % row(s); manual inspection required before dropping.',
                    v_tbl, v_cnt;
            END IF;
        END IF;
    END LOOP;

    -- Drop retired empty tables in strict reverse foreign-key order
    DROP TABLE IF EXISTS public.debate_messages;
    DROP TABLE IF EXISTS public.debate_sessions;
    DROP TABLE IF EXISTS public.student_arguments;
    DROP TABLE IF EXISTS public.simulation_sessions;

    -- Step 2: Fail-closed duplicate target check on lecturer_feedback before adding UNIQUE indexes
    SELECT COUNT(*) INTO v_dup_attempts
    FROM (
        SELECT branching_attempt_id
        FROM public.lecturer_feedback
        WHERE branching_attempt_id IS NOT NULL
        GROUP BY branching_attempt_id
        HAVING COUNT(*) > 1
    ) dup_a;

    IF v_dup_attempts > 0 THEN
        RAISE EXCEPTION
            'V9 constraint upgrade aborted: public.lecturer_feedback has % duplicate branching_attempt_id target(s).',
            v_dup_attempts;
    END IF;

    SELECT COUNT(*) INTO v_dup_submissions
    FROM (
        SELECT review_submission_id
        FROM public.lecturer_feedback
        WHERE review_submission_id IS NOT NULL
        GROUP BY review_submission_id
        HAVING COUNT(*) > 1
    ) dup_s;

    IF v_dup_submissions > 0 THEN
        RAISE EXCEPTION
            'V9 constraint upgrade aborted: public.lecturer_feedback has % duplicate review_submission_id target(s).',
            v_dup_submissions;
    END IF;
END $$;

DROP INDEX IF EXISTS public.idx_feedback_attempt_id;
DROP INDEX IF EXISTS public.idx_feedback_submission_id;

CREATE UNIQUE INDEX IF NOT EXISTS uq_feedback_branching_attempt
    ON public.lecturer_feedback(branching_attempt_id)
    WHERE branching_attempt_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_feedback_review_submission
    ON public.lecturer_feedback(review_submission_id)
    WHERE review_submission_id IS NOT NULL;
