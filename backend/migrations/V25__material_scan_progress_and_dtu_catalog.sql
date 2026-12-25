-- V25: Real-time material scan/OCR stage progress, post-scan lecture summary,.

ALTER TABLE teaching_materials
  ADD COLUMN IF NOT EXISTS processing_stage varchar(40),
  ADD COLUMN IF NOT EXISTS processing_progress smallint NOT NULL DEFAULT 0
    CHECK (processing_progress BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS ocr_page_current integer
    CHECK (ocr_page_current IS NULL OR ocr_page_current >= 0),
  ADD COLUMN IF NOT EXISTS ocr_page_total integer
    CHECK (ocr_page_total IS NULL OR ocr_page_total >= 0),
  ADD COLUMN IF NOT EXISTS scan_summary jsonb;

UPDATE teaching_materials
   SET processing_stage = CASE
         WHEN processing_status = 'COMPLETED' THEN 'COMPLETED'
         WHEN processing_status = 'FAILED' THEN 'FAILED'
         WHEN processing_status = 'PROCESSING' THEN 'PARSING_TEXT'
         ELSE 'QUEUED'
       END,
       processing_progress = CASE
         WHEN processing_status = 'COMPLETED' THEN 100
         ELSE 0
       END
 WHERE processing_stage IS NULL;
