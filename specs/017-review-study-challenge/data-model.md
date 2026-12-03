# Phase 1 Data Model & State Machines: RCV-04 (`specs/017-review-study-challenge`)

**Migration Impact**: **`0` SQL migrations mới**. Toàn bộ cấu trúc dữ liệu sử dụng nguyên trạng lược đồ PostgreSQL 16 + `pgvector` từ `backend/migrations/V1__init_schema.sql` đến `V8__case_rubric_evaluations.sql`.

---

## 1. Entity Definitions & Constraints

### 1.1. `cases` (`V1` + `V2__new_flow_schema.sql:21–32`)

| Column | PostgreSQL Type | Nullability / Default | Constraints & Application Rules (`RCV-04`) |
|---|---|---|---|
| `id` | `UUID` | `PK DEFAULT uuid_generate_v4()` | Khóa khóa hàng `SELECT ... FOR UPDATE` trong cả `updateCaseStatus` và `ReviewStudyService.submit`. |
| `title` | `VARCHAR(500)` | `NOT NULL` | DTO bắt buộc trim `1..500` ký tự khi tạo (`CreateCaseDto`) và khi sửa (`UpdateCaseDto`). |
| `description` | `TEXT` | `NULL` | Mô tả ngắn tùy chọn (`<= 5000` ký tự ở DTO). |
| `course_id` | `UUID` | `NOT NULL FK -> courses(id)` | Phải thuộc quyền sở hữu của `LECTURER` và `courses.is_active = TRUE` khi tạo/sửa. Nguồn duy nhất để cô lập RAG trong Challenge Support. |
| `created_by` | `UUID` | `NOT NULL FK -> users(id)` | ID giảng viên tạo case. |
| `status` | `VARCHAR(50)` | `NOT NULL DEFAULT 'DRAFT'` | `CHECK (status IN ('DRAFT', 'REVIEWED', 'APPROVED', 'PUBLISHED'))`. |
| `learning_mode` | `VARCHAR(50)` | `NOT NULL DEFAULT 'BRANCHING_STUDY'` | `CHECK (learning_mode IN ('BRANCHING_STUDY', 'REVIEW_STUDY'))`. Với `POST /api/v1/cases` trong MVP (`D-07 → A`), chỉ nhận `'REVIEW_STUDY'`. |
| `root_node_id` | `UUID` | `NULL FK -> case_nodes(id)` | Bắt buộc `NULL` đối với mọi case `'REVIEW_STUDY'` (`0` dòng `case_nodes`/`case_options`). |
| `context_text` | `TEXT` | `NULL` | Nội dung bối cảnh & số liệu cho `REVIEW_STUDY` (`<= 20000` ký tự ở DTO). Bắt buộc khác rỗng (`btrim <> ''`) trước khi chuyển sang `REVIEWED`, `APPROVED`, hoặc `PUBLISHED`. |
| `problem_text` | `TEXT` | `NULL` | Câu hỏi / vấn đề cần phân tích cho `REVIEW_STUDY` (`<= 20000` ký tự ở DTO). Bắt buộc khác rỗng (`btrim <> ''`) trước khi chuyển sang `REVIEWED`, `APPROVED`, hoặc `PUBLISHED`. |
| `version` | `INTEGER` | `NOT NULL DEFAULT 1` | Bảo toàn nguyên trạng. |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | `updated_at` cập nhật bằng `NOW()` mỗi lần sửa nội dung hoặc đổi trạng thái. |

---

### 1.2. `review_study_submissions` (`V2__new_flow_schema.sql:115–136`)

| Column | PostgreSQL Type | Nullability / Default | Constraints & Application Rules (`RCV-04`) |
|---|---|---|---|
| `id` | `UUID` | `PK DEFAULT uuid_generate_v4()` | Định danh bài nộp, dùng làm mục tiêu `reviewSubmissionId` cho `lecturer_feedback` và `challenge_support_sessions`. |
| `student_id` | `UUID` | `NOT NULL FK -> users(id)` | `UNIQUE (student_id, case_id)` (`uq_review_submission_per_student_case`) — mỗi sinh viên nộp tối đa 1 lần/case (`409` nếu nộp trùng). |
| `case_id` | `UUID` | `NOT NULL FK -> cases(id)` | Case bắt buộc đang `PUBLISHED` và `learning_mode = 'REVIEW_STUDY'` dưới khóa `FOR UPDATE` lúc `INSERT`. |
| `student_analysis` | `TEXT` | **`NULL` (`D4-13 → A`)** | Không bắt buộc; tối đa `3000` ký tự; chuỗi rỗng/khoảng trắng chuẩn hóa thành `NULL`. |
| `proposed_solution` | `TEXT` | `NOT NULL` | Bắt buộc `10..3000` ký tự sau trim. |
| `reasoning_text` | `TEXT` | `NOT NULL` | Bắt buộc `10..3000` ký tự sau trim. |
| `submission_status` | `VARCHAR(50)` | `NOT NULL DEFAULT 'SUBMITTED'` | `CHECK (submission_status IN ('SUBMITTED', 'REVIEWED', 'REFLECTED'))`. Tiến một chiều: `SUBMITTED → REVIEWED → REFLECTED`. |
| `reflection_text` | `TEXT` | `NULL` | Nội dung phản tư (`10..3000` ký tự), chỉ được ghi một lần khi `submission_status = 'REVIEWED'`. |
| `reflection_status` | `VARCHAR(50)` | `NOT NULL DEFAULT 'NOT_STARTED'` | `CHECK (reflection_status IN ('NOT_STARTED', 'SUBMITTED'))`. |
| `reflection_submitted_at` | `TIMESTAMPTZ` | `NULL` | Thời điểm nộp phản tư. |
| `submitted_at` / `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Dấu thời gian tạo và cập nhật. |

---

### 1.3. `challenge_support_sessions` & `challenge_messages` (`V2__new_flow_schema.sql:150–184`)

#### Bảng `challenge_support_sessions`
| Column | PostgreSQL Type | Nullability / Default | Constraints & Application Rules (`RCV-04`) |
|---|---|---|---|
| `id` | `UUID` | `PK DEFAULT uuid_generate_v4()` | ID phiên phản biện trên route `/student/cases/:caseId/challenge/:sessionId`. |
| `reasoning_id` | `UUID` | `NULL UNIQUE FK -> student_reasoning(id)` | Mục tiêu của `BRANCHING_STUDY` (XOR với `review_submission_id`). |
| `review_submission_id` | `UUID` | `NULL UNIQUE FK -> review_study_submissions(id)` | Mục tiêu của `REVIEW_STUDY` (XOR với `reasoning_id`). |
| `current_round` | `INTEGER` | `NOT NULL DEFAULT 0` | `CHECK (current_round >= 0 AND current_round <= 2)`. Khởi tạo thành `1` cùng câu hỏi Vòng 1; tăng lên `2` khi nhận phản hồi Vòng 1. |
| `is_completed` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` | Đặt `TRUE` khi hoàn tất Vòng 2 **hoặc** khi sinh viên kết thúc sớm (`POST .../complete` ở `current_round = 1`). |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Ràng buộc bảng: `CONSTRAINT chk_challenge_one_target CHECK ((reasoning_id IS NOT NULL AND review_submission_id IS NULL) OR (reasoning_id IS NULL AND review_submission_id IS NOT NULL))`. |

#### Bảng `challenge_messages`
| Column | PostgreSQL Type | Nullability / Default | Constraints & Application Rules (`RCV-04`) |
|---|---|---|---|
| `id` | `UUID` | `PK DEFAULT uuid_generate_v4()` | Định danh tin nhắn. |
| `session_id` | `UUID` | `NOT NULL FK -> challenge_support_sessions(id) ON DELETE CASCADE` | Liên kết phiên. |
| `round_number` | `INTEGER` | `NOT NULL` | `CHECK (round_number >= 1 AND round_number <= 2)`. |
| `role` | `VARCHAR(50)` | `NOT NULL` | `CHECK (role IN ('CHALLENGE_SUPPORT', 'STUDENT'))`. |
| `content` | `TEXT` | `NOT NULL` | Câu hỏi phản biện Socratic của AI hoặc câu trả lời của sinh viên (`1..1000` ký tự). Không có bất kỳ cột điểm số hay đánh giá nào. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Sắp xếp `ORDER BY round_number ASC, created_at ASC`. |

---

## 2. State Transitions & Concurrency Invariants

### 2.1. Vòng đời Case `REVIEW_STUDY` (`CaseService`)
```text
[POST /api/v1/cases]
       │
       ▼
     DRAFT ──────(requires non-empty context_text & problem_text)─────► REVIEWED
       ▲                                                                   │
       │◄────────────────────────(revert allowed)──────────────────────────┤
       │                                                                   ▼
       │◄────────────────────────(revert allowed)────────────────────── APPROVED
       │                                                                   │
       │◄──(PUBLISHED → DRAFT: allowed ONLY IF review_study_submissions    ▼
            COUNT = 0 under SELECT ... FOR UPDATE; else 409 Conflict)── PUBLISHED
```

### 2.2. Vòng đời Bài nộp `REVIEW_STUDY` (`ReviewStudyService` + `LecturerFeedbackService`)
```text
(No row) ──[Student POST .../submit under cases FOR UPDATE]──► SUBMITTED (reflection_status = 'NOT_STARTED')
                                                                   │
         ┌──[Lecturer POST /api/v1/lecturer-feedback]──────────────┘
         ▼
      REVIEWED (qualitative feedback available on 06.3; 06.2 badge = "reviewed")
         │
         └──[Student POST .../reflection]──► REFLECTED (reflection_status = 'SUBMITTED'; 06.2 & 06.3 badge = "reflected")
```

### 2.3. Vòng đời Phiên AI Challenge Support (`ChallengeSupportService`)
```text
(No row)
   │  [AI Round 1 succeeds BEFORE DB transaction]
   ▼
Round 1 Active: current_round = 1, is_completed = FALSE
   │  messages: [ (round=1, role='CHALLENGE_SUPPORT', q1) ]
   ├──► [Student POST .../complete (Skip)] ──► Early Completed: current_round = 1, is_completed = TRUE
   │
   └──► [Student POST .../replies (AI Round 2 succeeds BEFORE DB transaction;
          UPDATE ... WHERE id=$1 AND current_round=1 AND is_completed=FALSE)]
          ▼
        Full Completed: current_round = 2, is_completed = TRUE
        messages: [ (1, 'CHALLENGE_SUPPORT', q1), (1, 'STUDENT', a1), (2, 'CHALLENGE_SUPPORT', q2) ]
        (Any further POST .../replies → HTTP 409 MAX_ROUNDS_REACHED)
```

### 2.4. Tính nhất quán giao dịch

Edit Review Study khóa cùng hàng cases trước khi kiểm tra lại status. Kiểm chứng hai lịch D5 và giữ feedback/reflection đã tồn tại sau 409. UNIQUE từng target bảo đảm một session và một AI message Vòng 1 đã commit dù các request đã cùng gọi AI. Reply và complete tranh cùng hàng session, trả snapshot đã commit. Complete không tạo message. V2 đủ XOR, FK, UNIQUE và round CHECK. Test riêng join đúng student/case/course/mode.

### 2.5. Ràng buộc URL 06.3 với submission

E3 ánh xạ review_study_submissions.case_id và student_id thành caseId và studentId sau khi kiểm tra owner và publication của case liên kết. 06.3 kiểm tra cặp caseId/submissionId với response này trước khi hiện feedback hoặc reflection. E4/E5 giữ kiểm tra trên quan hệ đã lưu và chỉ nhận submissionId. Không dùng caseId trên URL để thay thế FK hoặc quyền. R04-ALLOWLIST dùng schema hiện có.
