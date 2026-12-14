# Feature: Course Context & Teaching Materials

> - **Document Class**: `[LIVING FEATURE SPEC]`

> **Authoritative Traceability**: Items 4, 5, 6 (Proposal Section 2 p. 6, Section 4 p. 7, Section 11 p. 16)
> **Target Package / Module**: Backend `course/`, `material/` · Frontend `pages/courses/`, `pages/materials/` · Storage MinIO (`edubranch-materials`)

---

## 1. Purpose
Enables university lecturers to organize their teaching domains by establishing **Course Contexts** and uploading authentic **Teaching Materials** (lecture slides, syllabi, case notes in PDF or DOCX format). Teaching materials are securely archived in MinIO object storage and linked to specific courses as the foundational knowledge base for RAG retrieval and branching case study generation.

---

## 2. Actors
- **Lecturer**: Creates and manages courses; uploads, inspects, and deletes teaching materials.
- **Backend Gateway**: Validates file metadata, writes binary blobs to MinIO, tracks processing status.
- **AI Service**: Ingests files from MinIO for parsing and vector indexing.

---

## 3. Scope
- Course CRUD operations (restricted to course-owning lecturer).
- Teaching material file upload (PDF, DOCX) bound to a course.
- MinIO object storage integration with UUID-based object keys.
- Tracking material ingestion status (`PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`).
- Material listing and deletion.

---

## 4. Functional Requirements
- **FR-MAT-01**: The system shall allow a lecturer to create a course specifying title, course code, and description.
- **FR-MAT-02**: The system shall restrict course updates and material uploads strictly to the course owner.
- **FR-MAT-03**: The system shall accept material uploads in **PDF** (`application/pdf`) and **DOCX** (`application/vnd.openxmlformats-officedocument.wordprocessingml.document`) formats.
- **FR-MAT-04**: The system shall enforce a configurable maximum upload file size (default 50 MB).
- **FR-MAT-05**: The system shall store raw document binaries in MinIO under bucket `edubranch-materials` using non-guessable object keys.
- **FR-MAT-06**: The system shall record material metadata in PostgreSQL table `teaching_materials` and initiate document processing.

---

## 5. Main Flow
1. Lecturer creates or selects a course from `/lecturer/courses`.
2. Lecturer opens the course materials view at `/lecturer/courses/:courseId/materials`.
3. Lecturer selects a local PDF or DOCX file and submits the upload form.
4. Frontend issues `POST /api/v1/courses/{courseId}/materials` (multipart/form-data) with JWT auth.
5. Backend verifies that the authenticated user is the owner of the course.
6. Backend validates file MIME type, extension, and file size limits.
7. Backend streams the binary data to MinIO object storage.
8. Backend records an entry in `teaching_materials` with `processing_status='PENDING'`.
9. Backend notifies the internal AI Service via `POST /internal/v1/ingestion/process`.
10. Lecturer sees the material listed with a status indicator ("Processing" → "Completed").

---

## 6. Inputs
- Course creation requires `name` and `courseCode`. The description is optional.
- Course creation and editing accept `academicYear`, the integer starting year (1900–9998). For example, 2026 displays as 2026–2027. Omit it on update to keep the existing year or send null to clear it. Course responses expose `academic_year`. Older courses remain unassigned until edited.
- Material upload: `file` (binary, required), `courseId` (UUID, path parameter).

---

## 7. Outputs
- Course creation: HTTP 201 with Course DTO (`id`, `name`, `courseCode`, `lecturerId`, `createdAt`).
- Material upload: HTTP 201 with Material DTO (`id`, `originalFilename`, `mimeType`, `sizeBytes`, `processingStatus`, `uploadedAt`).

---

## 8. Business Rules
- **BR-MAT-01**: Only PDF and DOCX file types are allowed; executable, archive, image, or generic text formats must be rejected.
- **BR-MAT-02**: Teaching materials belong strictly to the course they were uploaded to; cross-course material sharing is not permitted in MVP.
- **BR-MAT-03**: Courses are archived, never hard-deleted (OPD-014, PO decision 2026-11-16, C1-B). Archiving sets `courses.is_active = false` through `PATCH /courses/:courseId/archive` (owner lecturer only); associated materials, pgvector chunks, MinIO objects and cases are kept. An archived course leaves the lecturer's active course list and rejects new material uploads and case generation (HTTP 409). There is no `DELETE /courses/:courseId`. Restore has no task (PO Q4, 2026-11-15: no restore flow without a source).
- **BR-MAT-04**: If document processing in the AI Service fails, `processing_status` must be set to `FAILED` and `processing_error` populated.

---

## 9. Permissions
- Role `LECTURER`: Full CRUD on courses and materials owned by the lecturer.
- Role `STUDENT`: Course details and course case lists require enrollment; student lists include joined courses and PUBLISHED cases only. A direct link to a PUBLISHED case remains accessible without enrollment (OPD-001 → A; FND §1). No direct access to raw teaching materials.

---

## 10. Dependencies
- PostgreSQL `courses` and `teaching_materials` tables.
- MinIO Object Storage (`edubranch-materials` bucket).
- Internal AI Service ingestion endpoint.

---

## 11. Data Involved
- **Table `courses`**:
  - `id`: UUID (PK)
  - `name`: VARCHAR(255) NOT NULL
  - `description`: TEXT
  - `course_code`: VARCHAR(100)
  - `lecturer_id`: UUID NOT NULL REFERENCES users(id)
  - `is_active`: BOOLEAN DEFAULT TRUE
- **Table `teaching_materials`**:
  - `id`: UUID (PK)
  - `original_filename`: VARCHAR(500) NOT NULL
  - `stored_object_key`: VARCHAR(1000) NOT NULL
  - `mime_type`: VARCHAR(100) NOT NULL
  - `size_bytes`: BIGINT
  - `course_id`: UUID NOT NULL REFERENCES courses(id)
  - `uploaded_by`: UUID NOT NULL REFERENCES users(id)
  - `processing_status`: VARCHAR(50) DEFAULT 'PENDING' (`PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`)
  - `chunk_count`: INTEGER — current number of rows in `document_chunks` for this material; reset atomically to `0` together with chunk cleanup on any `FAILED` transition (PO Option 1, 2026-11-28)
  - `processing_error`: TEXT

---

## 12. Error / Edge Cases
- File exceeds size limit: Return HTTP 413 Payload Too Large.
- Unsupported file type: Return HTTP 415 Unsupported Media Type.
- Unauthorized lecturer attempting upload to another's course: Return HTTP 403 Forbidden.
- MinIO service outage: Return HTTP 503 Service Unavailable with retry guidance.

---

## 13. Out of Scope
- Direct in-browser document editing (Google Docs / Word Online style).
- Document version branching / git-style file history.
- Scanned OCR processing for non-text PDFs (MVP expects text-extractable PDFs).
- LMS (Canvas/Blackboard) file synchronization.

---

## 14. Related Documentation
- [`docs/requirements/REQUIREMENT-TRACEABILITY.md`](../requirements/REQUIREMENT-TRACEABILITY.md) (Items 4, 5, 6)
- [`docs/architecture/DATA-FLOW.md`](../architecture/DATA-FLOW.md) (Flow 1)
- [`docs/features/FEATURE-DOCUMENT-PROCESSING-AND-RAG.md`](FEATURE-DOCUMENT-PROCESSING-AND-RAG.md)

---

## 15. Implementation Status
**Implemented** *(PR `#100` `62821c4` và PR `#101` `832daba` đã **MERGED** trên `develop`)*
*(Course CRUD, soft archive `PATCH /courses/:courseId/archive` (`OPD-014`), invite-code student enrollment (`V5__course_enrollments.sql`, `BE-029`), material PDF/DOCX validation, MinIO object upload, RAG source inspector UI, và async AI ingestion trigger đã có trên `develop`. `FE-003`/`FE-004`/`FE-005`/`FE-026` PASS Visual QA Round 4 và đã merge qua PR `#101` (`832daba`), còn chờ `npm run test:visual`, duyệt copy EN `APPROVED` (`QA-024`), và chốt `C1–C3` với PO. Riêng `FE-006` (`EBA-17` — sửa responsive `1024px`) đang **OPEN** tại PR `#104`, và đề xuất backend `BE-PROP-1` (`GET /materials/:id/chunks`) vẫn `WAITING PO`; xem [`FE-QUALITY-REPORT.md`](../qa/FE-QUALITY-REPORT.md).)*
