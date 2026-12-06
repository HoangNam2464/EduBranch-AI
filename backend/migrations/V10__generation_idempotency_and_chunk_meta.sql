-- V10: Persistent Case Generation Idempotency & Document Chunk Token/Model Metadata (Spec 020)

CREATE TABLE IF NOT EXISTS case_generation_requests (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lecturer_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id           UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    idempotency_key     VARCHAR(128) NOT NULL,
    learning_mode       VARCHAR(50) NOT NULL
                        CHECK (learning_mode IN ('BRANCHING_STUDY', 'REVIEW_STUDY')),
    request_fingerprint VARCHAR(64) NOT NULL,
    status              VARCHAR(30) NOT NULL
                        CHECK (status IN ('IN_PROGRESS', 'COMPLETED', 'FAILED')),
    case_id             UUID REFERENCES cases(id) ON DELETE SET NULL,
    error_code          VARCHAR(64),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at          TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
    CONSTRAINT uq_case_gen_req_lecturer_key UNIQUE (lecturer_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_case_gen_req_expires_at
    ON case_generation_requests (expires_at);

CREATE INDEX IF NOT EXISTS idx_case_gen_req_case_id
    ON case_generation_requests (case_id)
    WHERE case_id IS NOT NULL;

ALTER TABLE document_chunks
    ADD COLUMN IF NOT EXISTS token_count INTEGER
        CHECK (token_count IS NULL OR token_count >= 0),
    ADD COLUMN IF NOT EXISTS embedding_model VARCHAR(100) NOT NULL
        DEFAULT 'gemini-embedding-001';

UPDATE document_chunks
   SET token_count = GREATEST(1, CEIL(CHAR_LENGTH(chunk_text) / 4.0)::INTEGER)
 WHERE token_count IS NULL;

CREATE INDEX IF NOT EXISTS idx_document_chunks_course_model
    ON document_chunks (course_id, embedding_model);
