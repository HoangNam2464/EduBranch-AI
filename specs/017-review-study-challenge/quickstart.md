# Phase 1 Verification Quickstart: RCV-04 (`specs/017-review-study-challenge`)

> **Lưu ý**: Chỉ thực thi các lệnh dưới đây trên worktree `D:/CAPSTONE_2026/EduBranch-AI-rcv04-candidate` **sau khi PO phê duyệt `G7`**. Tuyệt đối không in giá trị biến bí mật (`GEMINI_API_KEY`, `JWT_SECRET`, `POSTGRES_PASSWORD`) ra log hoặc báo cáo.

---

## 1. L10N Gate (`QG1` & `QG4`)

```powershell
cd D:/CAPSTONE_2026/EduBranch-AI-rcv04-candidate
node scripts/l10n-approval-check.mjs
node scripts/l10n-approval-check.mjs --release
node --test scripts/l10n-approval-check.test.mjs
```
- **Kỳ vọng**: Cả 3 lệnh `exit 0` (`2047/2047 APPROVED` khi giữ `L10N-B`, `26/26` checker tests PASS).

---

## 2. Internal AI Service (`pytest` Unit, `autospec`, Injection, Zero-Grading & PG16 Retrieval Isolation)

Khởi chạy PostgreSQL 16 + pgvector tạm thời và nạp migrations V1..V8 vào DB rcv04_qg1_ai

Dùng instance QA đã xác nhận và cấu hình POSTGRES_* cho riêng run.

```powershell
cd D:/CAPSTONE_2026/EduBranch-AI-rcv04-candidate/ai-service
$env:POSTGRES_DB = "rcv04_qg1_ai"
pytest --ignore=tests/test_generation/test_live_flow2.py `
       --ignore=tests/test_ingestion/test_live_flow1.py `
       --ignore=tests/test_ingestion/test_ingestion_edge_live.py `
       --ignore=tests/test_challenge_support/test_live_qa015.py -v
```
- **Kỳ vọng**: 0 failed, không skip suite PostgreSQL mục tiêu ở local (QA_LIVE tắt và ghi riêng trong lượt offline) (bao gồm `test_schemas.py`, `test_service.py` dùng `create_autospec(BaseLLMProvider, instance=True)`, prompt-injection probes, post-LLM zero-grading guard, và `test_challenge_retrieval_db.py` kiểm chứng cô lập `course_id` trên PostgreSQL 16 thật).

---

## 3. Backend Gateway (Build, Unit & Real PostgreSQL 16 HTTP E2E + Race Condition)

```powershell
cd D:/CAPSTONE_2026/EduBranch-AI-rcv04-candidate/backend
npm run build
npm test -- --runInBand
```

Real PostgreSQL 16 E2E (gồm suite mới review-study-challenge.integration.e2e-spec.ts)

```powershell
$env:CI = "true"
$env:POSTGRES_DB = "rcv04_qg1_be"
npm run test:e2e -- --runInBand
```

Kiểm chứng anti-skip fail-closed khi DB vắng mặt (phải exit != 0)

```powershell
$rcv04PgPort = $env:POSTGRES_PORT
try {
  $env:POSTGRES_PORT = "59999"
  npm run test:e2e -- test/review-study-challenge.integration.e2e-spec.ts --runInBand
} finally {
  $env:POSTGRES_PORT = $rcv04PgPort
}
```
- **Kỳ vọng**: Build & Unit `exit 0`; E2E trên PG16 thật `exit 0` (`0` PG suites skipped, kiểm chứng đầy đủ manual `REVIEW_STUDY` authoring, concurrent race `submit` vs `PUBLISHED → DRAFT` dưới khóa `FOR UPDATE`, dual-mode Challenge XOR, ownership, `PUBLISHED`, 2-round cap, skip/complete, và `502` zero-partial-writes); lệnh kiểm tra DB-absent trả `exit 1`.

---

## 4. Frontend Lint, Unit, Build & Playwright Visual QA (`QG1` & `QG3`)

```powershell
cd D:/CAPSTONE_2026/EduBranch-AI-rcv04-candidate/frontend
npm run lint
npm test
$env:VITE_API_BASE_URL = "http://localhost:8080/api"
npm run build
```

Playwright E2E + Visual Matrix: 4 widths (1024, 1280, 1440, 1920) × VI/EN × 3 rounds

Gán `$rcv04EvidenceDir` tới `D:/CAPSTONE_2026/rcv04-evidence/<run>/` trước khi chạy.

```powershell
npm run test:e2e -- review-study-challenge.spec.ts --repeat-each=3 --output=$rcv04EvidenceDir
```
- **Kỳ vọng**: `0` lỗi lint/type/build/unit; Playwright `100%` PASS qua 3 vòng × 4 độ rộng × 2 ngôn ngữ (`0` console/page errors, `0` tràn ngang, đơn ngữ tuyệt đối trên `07.6`, `03.5`, `06.1`, `06.2`, `06.3`, `05.4` và trang chuyên biệt `/student/cases/:caseId/challenge/:sessionId`).

---

## 5. Live Gemini Verification (`QA-015`, ZERO Mocks)

Yêu cầu stack thật: PostgreSQL 16 (rcv04_live_qa015) + MinIO + FastAPI ai-service + NestJS backend

Cấu hình từ .env thật: AI_PROVIDER=gemini, GEMINI_MODEL=gemini-3.5-flash, GEMINI_EMBEDDING_MODEL=gemini-embedding-001

```powershell
cd D:/CAPSTONE_2026/EduBranch-AI-rcv04-candidate/ai-service
$env:QA_LIVE = "true"
$env:POSTGRES_DB = "rcv04_live_qa015"
pytest tests/test_challenge_support/test_live_qa015.py -v
```
- **Kỳ vọng**: Kiểm chứng trực tiếp trên Gemini thật cho **cả hai** chế độ `BRANCHING_STUDY` (có tài liệu khóa học đã embed `768` chiều) và `REVIEW_STUDY` (cả khóa học có tài liệu và khóa học manual `0` tài liệu): Vòng 1 → Sinh viên trả lời → Vòng 2 hoàn tất (`is_completed = true`), kết thúc sớm (`complete`), câu hỏi kết thúc bằng `?`, không chấm điểm / không đưa đáp án. Xuất biên bản JSON/MD đã redact secret vào `docs/qa/evidence/recovery-review-challenge/<run>/`.

## 6. Điều kiện thực thi G8/QG

- T020 dùng DB riêng, xác nhận PG16, pgvector, V1–V8. Thiếu DB exit khác 0 ở lane bắt buộc. Dùng hai kết nối và barrier để ép cả hai lịch D5. Thu HTTP outcomes, DB rows sau commit và kiểm tra edit/approve.
- T021 dùng đối tượng QA riêng và tạo case Review qua UI/HTTP thật. Phủ 24 tổ hợp width × ngôn ngữ × lượt review, mỗi state và hai mode. Ghi before/after PNG ngoài Git, console/overflow, direct link, sidebar, phản hồi, phản tư và raw key.
- T022 đi qua Gateway/FastAPI/Gemini/DB thật. Branching có nguồn, Review có nguồn và Review không nguồn. Kiểm chứng Round 1–2 và complete sớm. T015/T017/T020 dùng lỗi/timeout có kiểm soát để chứng minh guard, retry, rollback. Ca skip không tính PASS.
- T024 chạy regression RCV-01 grounded readiness và lỗi, RCV-02 Terminal A/lifecycle, RCV-03 enrollment và PUBLISHED direct link khi course metadata trả 403. So protected hashes, dev/release checker, locale theo state và không raw API error. Dùng cùng SHA cho QG2–QG4.

## 7. Matrix delta R04-DESIGN và R04-ALLOWLIST

T020 tạo dữ liệu riêng trên PG16 và xác minh E3/E4/E5. T021 dùng cùng kiểu dữ liệu qua sản phẩm thật và route thật. Dùng hai case Review Study PUBLISHED A/B và hai tài khoản sinh viên. Dữ liệu feedback/reflection mỗi case có marker khác nhau để phát hiện lẫn dữ liệu. Với case unpublished, tạo fixture riêng để xác minh INV-01 mà không sửa trạng thái qua đường vòng trong ca test luồng authoring hoặc D5.

| Ca 06.3 | HTTP/DB và UI mong đợi |
|---|---|
| Đúng owner, đúng case PUBLISHED | E3 trả id/caseId/studentId khớp bản ghi. E5 trả feedback của chính bài này. Form E4 chỉ mở khi đủ điều kiện, REFLECTED hiện read-only. |
| Đúng owner, sai case PUBLISHED | E3 có thể 200 vì submissionId hợp lệ. UI chặn do caseId khác. Không E5/E4 từ trang, không nội dung/form sai case. |
| Sai owner, case PUBLISHED | E3/E4/E5 từ chối theo contract owner. UI từ chối và không hiện feedback/reflection. |
| Case trên URL chưa PUBLISHED | Case API từ chối theo INV-01 ngay cả khi submissionId của case PUBLISHED khác. UI không hiển thị nội dung. |
| Case thực của bài nộp chưa PUBLISHED | E3/E4/E5 trả 404 cho sinh viên theo INV-01. UI từ chối, không feedback/reflection. |
| Đổi URL hợp lệ sang sai hoặc đổi user khi request đang chạy | Ready state bị vô hiệu hóa ngay. Response cũ không hiển thị dữ liệu và không mở lại E5/E4. |

T012 bổ sung unit test guard. T021 kiểm tra ba design extension với typography, color tokens, components, spacing, responsive layout và L10N hiện hành, ở 24 tổ hợp trong §4. Giữ Figma read-only. T023 ghi các extension cần đồng bộ vào RCV-05. G6 không xác nhận visual QA hay runtime của implementation.
