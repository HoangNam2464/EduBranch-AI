# Implementation Plan: RCV-04 — Review Study Lifecycle Closure & Dual-Mode AI Challenge Support

**Baseline**: `origin/develop` `04292b4faa6ca7e518fd9c3cdc519b95ad17cdcc`
**Planned Worktree (tạo tại G7)**: `D:/CAPSTONE_2026/EduBranch-AI-rcv04-candidate`
**Planned Branch (tạo tại G7)**: `fix/review-study-challenge` (tuân thủ `FND §7.2`, không chứa mã task)
**Date**: `2026-12-02` | **Spec**: [spec.md](spec.md) | **Research**: [research.md](research.md) | **Data Model**: [data-model.md](data-model.md) | **Contract**: [contracts/review-study-challenge.md](contracts/review-study-challenge.md)
**Status**: G0 APPROVED theo handoff. Delta Analyze hoàn tất, sẵn sàng trình PO duyệt batch G1–G6. G7 chưa cấp quyền.

---

## 1. Summary

Khép kín trọn vẹn hai mảnh ghép nghiệp vụ cốt lõi của gói **`RCV-04`** trên nền `origin/develop` (`04292b4faa6ca7e518fd9c3cdc519b95ad17cdcc`) với **`0` SQL migrations mới** và **`0` khóa L10N mới bắt buộc (`L10N-B`)**:
1. **Review Study End-to-End (`D-07 → A`, `D4-13 → A`, `ReviewStudy D5 → A`)**:
   - Bổ sung authoring thủ công cho giảng viên (`POST /api/v1/cases` + `UpdateCaseDto` trên `PUT /api/v1/cases/:id` + chế độ thủ công ở `AiStudioPage` `07.6` + mở biên tập `contextText`/`problemText` và sửa raw key tại `CaseReviewPage` `03.5`; ghi nhận minh bạch AI-generated `REVIEW_STUDY` thuộc Post-MVP).
   - Thực thi khóa đồng thời `SELECT ... FROM cases WHERE id = $1 FOR UPDATE` giữa `ReviewStudyService.submit` và `CaseService.updateCaseStatus` (`PUBLISHED → DRAFT` trả `409 Conflict` khi có `>= 1` bài nộp).
   - Khép kín giao diện sinh viên `ReviewStudyPage` (`06.1`/`06.2`) với huy hiệu trạng thái động (`SUBMITTED`/`REVIEWED`/`REFLECTED`), nút chuyển sang màn nhận xét & phản tư (`06.3`), và mở khóa mục `"Phản hồi"` trên sidebar qua `ShellTitleContext`.
2. **Dual-Mode AI Challenge Support (`OPD-005 → A`, `BE-027`, `FE-021`, `QA-015`)**:
   - Sửa lỗi runtime P0 `provider.generate(...)` sang `provider.generate_text(...)` trong `ai-service` kèm unit test `create_autospec(BaseLLMProvider, instance=True)`.
   - Hỗ trợ đầy đủ `reasoningId` XOR `reviewSubmissionId` xuyên suốt FE, NestJS Gateway, FastAPI và PostgreSQL; kiểm tra quyền sở hữu trước trạng thái `PUBLISHED`, giới hạn cứng 2 vòng, hỗ trợ kết thúc sớm (`completeSession`), và đảm bảo `0` bản ghi DB dở dang khi AI lỗi.
   - Cô lập truy xuất ngữ cảnh khóa học theo đúng `cases.course_id` (`processing_status = 'COMPLETED'`, hoạt động mượt với `retrieved_context = ""` khi khóa học không có tài liệu, fail-closed `503` → `502` khi hạ tầng lỗi), khử thẻ biên trên mọi dữ liệu chưa tin cậy và áp dụng bộ lọc hậu nghiệm chống chấm điểm (post-LLM zero-grading guard).
   - Nâng cấp trang chuyên biệt `/student/cases/:caseId/challenge/:sessionId` (`ChallengeSupportPage`) thành giao diện tương tác đầy đủ cho cả hai chế độ học (giữ modal `05.5`/`05.6` ở trạng thái `HOLD`).

---

## 2. Technical Context

- **Backend Gateway**: Node.js 20 LTS, NestJS 10, TypeScript, raw parameterized SQL (`pg`), `class-validator` (`whitelist: true, transform: true, forbidNonWhitelisted: true`).
- **Internal AI Service**: Python 3.12, FastAPI, Pydantic v2, `asyncpg`, `pgvector`, `BaseLLMProvider` (`gemini-3.5-flash` + `gemini-embedding-001` @ `768` dims qua `app/providers/factory.py`).
- **Frontend SPA**: React 19, Vite 8, TypeScript 6, TailwindCSS v4, React Router v7, i18next (`2047` khóa `APPROVED`).
- **Database & Storage**: PostgreSQL 16 + `pgvector` (`V1`–`V8` nguyên trạng, **`0` migrations mới**).

---

## 3. Constitution Check (đối chiếu trên `04292b4faa6ca7e518fd9c3cdc519b95ad17cdcc`)

- **Kiến trúc & Cô lập Dịch vụ (`FND §3`, `AGENTS.md` Rule 7)**: **Yêu cầu triển khai** — Frontend chỉ gọi `/api/v1/*`; mọi truy xuất `pgvector` và gọi LLM của Challenge Support diễn ra nội bộ trong `ai-service` qua `X-Internal-API-Key`; toàn bộ dữ liệu phiên/tin nhắn lưu độc quyền bởi Backend Gateway.
- **Vòng đời Case & `INV-01` (`FND §4–§5`, `ReviewStudy D5 → A`)**: **Yêu cầu triển khai** — Case thủ công luôn khởi tạo `DRAFT`; chặn duyệt/xuất bản `REVIEW_STUDY` thiếu `context_text`/`problem_text`; khóa hàng `cases` `FOR UPDATE` đảm bảo sinh viên không bao giờ tương tác với case ngoài `PUBLISHED`; giữ nguyên 100% logic `RCV-01 DEC-01 A`, `RCV-02 Terminal A`, `RCV-03 OPD-001 A`.
- **An toàn AI & Không chấm điểm (`FND §6.1`)**: **Yêu cầu triển khai** — Giới hạn cứng 2 vòng ở cả DB/Gateway/FastAPI; dữ liệu tài liệu, bối cảnh case, bài nộp và lịch sử vòng trước được bọc thẻ biên đã khử thoát hiểm; cấm external search/tools; áp dụng cả chỉ thị hệ thống lẫn hậu kiểm không chấm điểm.
- **UI, Figma & Đơn ngữ (`AGENTS.md` Rules 9 & 12, `R01`, `OPD-005 → A`)**: **R04-DESIGN APPROVED**. Mở rộng có giới hạn bằng Design System hiện hành theo §9–10.
- **Phạm vi & Attribution (`AGENTS.md` Rules 5, 8, 10; Policy §6–§10)**: **Yêu cầu triển khai** — Ghi nhận minh bạch scope deviation `D-07 → A` (AI-generated `REVIEW_STUDY` sang Post-MVP, không bao giờ gắn nhãn `PASS`), bảo toàn đóng góp và phân biệt rõ Jira Assignee với Git Author.

---

## 4. Exact File Allowlist (`52` explicit files + `specs/017/**` + non-PNG evidence)

> **Quy tắc cứng (Workflow §4.8 & Policy §7, §10)**: Implementer tại `G7` chỉ được tạo/sửa đúng các đường dẫn trong bảng dưới đây. Nếu phát sinh bất kỳ nhu cầu sửa file ngoài allowlist hoặc cần migration SQL mới, bắt buộc **DỪNG NGAY** và trình PO. Mọi ảnh chụp màn hình `.png` lưu **ngoài Git** tại `D:/CAPSTONE_2026/rcv04-evidence/<run>/`.

| Tier | Exact Paths | Số file | Nội dung thay đổi được phép & Ràng buộc bảo vệ |
|---|---|:---:|---|
| **BE Case & Review Study** | `backend/src/modules/case/dto/create-case.dto.ts` *(mới)*<br>`backend/src/modules/case/dto/update-case.dto.ts` *(mới)*<br>`backend/src/modules/case/case.controller.ts` *(shared RCV-01)*<br>`backend/src/modules/case/case.service.ts` *(shared RCV-01/02/03)*<br>`backend/src/modules/case/case.service.spec.ts` *(shared RCV-01/02)*<br>`backend/src/modules/case/case.service.audit.spec.ts` *(shared RCV-01)*<br>`backend/src/modules/review-study/review-study.service.ts`<br>`backend/src/modules/review-study/review-study.service.spec.ts` | `8` | Thêm `POST /api/v1/cases` (`createCase` cho `REVIEW_STUDY`), `UpdateCaseDto` (`contextText`/`problemText` + bảo toàn `nodes` legacy), chặn `REVIEWED`/`APPROVED`/`PUBLISHED` khi `REVIEW_STUDY` thiếu `context_text`/`problem_text`, khóa `ReviewStudy D5` (`PUBLISHED → DRAFT` `409` + `FOR UPDATE` trong `ReviewStudyService.submit`). **CẤM sửa** `generateCase`, `find*TreeViolation`, `getCasesByCourse`. |
| **BE Challenge & AI Client** | `backend/src/modules/challenge-support/dto/create-session.dto.ts`<br>`backend/src/modules/challenge-support/challenge-support.controller.ts`<br>`backend/src/modules/challenge-support/challenge-support.controller.spec.ts`<br>`backend/src/modules/challenge-support/challenge-support.service.ts`<br>`backend/src/modules/challenge-support/challenge-support.service.spec.ts`<br>`backend/src/common/ai-client/ai-client.service.ts` *(shared RCV-01)*<br>`backend/src/common/ai-client/ai-client.service.spec.ts` *(shared RCV-01)* | `7` | Ràng buộc XOR `reasoningId` / `reviewSubmissionId` (+ `caseId?`); mở rộng cả 4 phương thức `ChallengeSupportService` cho cả 2 chế độ học; truyền `course_id` sang `AiClientService.generateChallenge` (chỉ sửa payload, phân loại lỗi/retry và xác minh response Challenge, **CẤM sửa** `generateCase` trong `ai-client.service.ts`); bổ sung additive fields `caseId`, `learningMode`, `attemptId`, `contextSummary`; bảo toàn toàn bộ test suites PR `#76`. |
| **BE QA (Unit/Supertest/PG16)** | `backend/test/auth-matrix.spec.ts` *(shared RCV-01)*<br>`backend/test/challenge-support.e2e-spec.ts`<br>`backend/test/review-study-challenge.integration.e2e-spec.ts` *(mới)* | `3` | Thêm kiểm tra RBAC cho `POST /api/v1/cases`; thêm test XOR & `reviewSubmissionId` trên `challenge-support.e2e-spec.ts`; tạo suite tích hợp PostgreSQL 16 thật kiểm chứng toàn bộ lifecycle `REVIEW_STUDY`, concurrent race `submit` vs `revert`, và dual-mode Challenge Support. |
| **AI Service & `pytest`** | `ai-service/app/challenge_support/schemas/requests.py`<br>`ai-service/app/challenge_support/assistant/service.py`<br>`ai-service/app/challenge_support/router.py`<br>`ai-service/tests/test_challenge_support/test_schemas.py`<br>`ai-service/tests/test_challenge_support/test_service.py`<br>`ai-service/tests/test_challenge_support/test_challenge_retrieval_db.py` *(mới)*<br>`ai-service/tests/test_challenge_support/test_live_qa015.py` *(mới)* | `7` | Sửa `provider.generate_text(...)`, `@model_validator` XOR, truy xuất `VectorRetriever` cô lập theo `course_id` (`COMPLETED` chunks, graceful `""` khi `0` chunks, fail-closed `503` khi lỗi hạ tầng), khử thẻ biên untrusted data, post-LLM zero-grading guard, unit test với `create_autospec(BaseLLMProvider, instance=True)`, test DB cô lập `course_id`, và kịch bản Live Gemini `QA-015` (`skipif QA_LIVE != "true"` để an toàn trên CI offline). |
| **Gemini Structured JSON** | `ai-service/app/providers/gemini_provider.py`<br>`ai-service/tests/test_providers/test_gemini_provider.py` | `2` | [PO-ĐÃ-XÁC-NHẬN 03/12/2026] Bổ sung tùy chọn JSON cho lời gọi `generate_text` của Challenge và kiểm thử trực tiếp adapter. Dùng nguyên văn text parts, một lần gọi Gemini và strict validation tại Challenge. Các đường sinh văn bản, sinh case và embedding hiện hữu tiếp tục dùng cấu hình của chúng. |
| **Frontend & Browser QA** | `frontend/src/services/caseService.ts`<br>`frontend/src/services/challengeSupportService.ts`<br>`frontend/src/services/challengeSupportService.spec.ts`<br>`frontend/src/services/mappers/challengeSupport.ts`<br>`frontend/src/services/mappers/challengeSupport.spec.ts`<br>`frontend/src/layouts/shell/ShellTitleContext.tsx`<br>`frontend/src/layouts/shell/AppShell.tsx`<br>`frontend/src/layouts/shell/shellRoutes.ts`<br>`frontend/src/layouts/shell/shellRoutes.spec.ts`<br>`frontend/src/pages/cases/AiStudioPage.tsx` *(shared RCV-01)*<br>`frontend/src/pages/cases/AiStudioPage.spec.ts` *(shared RCV-01)*<br>`frontend/src/pages/cases/CaseReviewPage.tsx`<br>`frontend/src/pages/branching/BranchingReviewPage.tsx`<br>`frontend/src/pages/review-study/ReviewStudyPage.tsx`<br>`frontend/src/pages/review-study/ReviewStudyPage.spec.ts` *(mới)*<br>`frontend/src/pages/challenge/ChallengeSupportPage.tsx`<br>`frontend/src/pages/challenge/ChallengeSupportPage.spec.ts`<br>`frontend/package.json` *(shared RCV-01)*<br>`frontend/tests/e2e/review-study-challenge.spec.ts` *(mới)* | `19` | Thêm `caseService.createCase` + mở rộng `UpdateCaseRequest`; mở chế độ thủ công `C` trên `AiStudioPage` (**giữ nguyên 100%** kiểm tra tài liệu `DEC-01 → A` của chế độ `A` và giữ chế độ `B` `disabled`); mở biên tập `contextText`/`problemText` + sửa raw key tại `CaseReviewPage`; cập nhật huy hiệu động + nút xem phản hồi + mở phản biện AI trên `ReviewStudyPage`; điều hướng sang trang chuyên biệt Challenge từ cả `05.4` và `06.2`; hoàn thiện `ChallengeSupportPage` (Vòng 1, Vòng 2, Bỏ qua, Lỗi, Quay lại); đồng bộ sidebar qua `ShellNavContext`; nối `ReviewStudyPage.spec.ts` vào `package.json`; thêm Playwright `review-study-challenge.spec.ts`. |
| **FE 06.3 direct link** | `frontend/src/pages/feedback/ReviewFeedbackPage.tsx`<br>`frontend/src/pages/feedback/ReviewFeedbackPage.spec.ts` | `2` | Chỉ sửa guard route/bài nộp và test liên quan theo R04-ALLOWLIST. T012; T021 phủ flow thật. |
| **Rules & Docs** | `.agents/rules/feature-review-study.md`<br>`.agents/rules/feature-challenge-support.md`<br>`docs/mvp-scope/PO-SCOPE-DECISIONS.md`<br>`docs/mvp-scope/MVP-FIGMA-REGISTER.md` | `4` | Đồng bộ 4 quyết định PO ngày `2026-12-02` (`D4-13 → A`, `ReviewStudy D5 → A`, `OPD-005 → A`, `D-07 → A`), cô lập `course_id` và post-LLM zero-grading guard; không tự đóng bất kỳ quyết định `OPEN` nào ngoài phạm vi `RCV-04`. |

*(Tổng cộng `8 + 7 + 3 + 7 + 2 + 19 + 2 + 4 = 52` files tường minh [`45` file hiện hữu + `7` file tạo mới], cộng với hồ sơ `specs/017-review-study-challenge/**` [`10` files] và biên bản bằng chứng JSON/MD không chứa `.png` tại `docs/qa/evidence/recovery-review-challenge/<run>/`.)*

### Danh sách đường dẫn CẤM CHẠM TUYỆT ĐỐI (`0` diff)
- `backend/migrations/**` (`0` SQL migrations), `.github/workflows/**` (`CI-PROP-2` giữ nguyên `100%`), `.specify/memory/constitution.md`
- `ai-service/app/generation/**`, `ai-service/app/ingestion/**`, `ai-service/app/retrieval/retriever.py`, mọi tệp trong `ai-service/app/providers/**` ngoài `ai-service/app/providers/gemini_provider.py` theo dòng Gemini Structured JSON
- `backend/src/modules/case/case-tree.validator.ts`, `backend/src/modules/case/dto/generate-case.dto.ts`, `backend/src/modules/branching-attempt/**`, `backend/src/modules/course/**`, `backend/src/modules/lecturer-feedback/**`, `backend/src/common/audit/**`
- `frontend/src/locales/vi.json`, `frontend/src/locales/en.json`, `docs/l10n/shared-copy-review.md` (theo `L10N-B` `0` khóa mới; nếu phát sinh khóa mới bắt buộc dừng xin phép PO trước khi chạm)
- Figma (`6CtSgJPKo4jCIbB7WwCaWw`) và toàn bộ worktree khác (`EduBranch-AI` main checkout, `EduBranch-AI-rcv02-candidate`, `EduBranch-AI-rcv03-candidate`, `EduBranch-AI-rcv01-reanalyze`).

---

### 4.1. R04-ALLOWLIST và evidence

PO Nguyễn Hoàng Nam duyệt hai đường dẫn Modify cho 06.3 ngày 02/12/2026. Chúng vắng trong 48 candidate paths trước đó, nên bảng cuối có 50 đường dẫn tường minh. ReviewFeedbackPage và test chỉ thêm guard khớp route với dữ liệu E3/E2 thật, giữ E4/E5 và kiểm tra state khi đổi route. Đối chiếu baseline xác nhận contract Backend đủ, xem contract §3.5. T020 ghi regression bằng các HTTP endpoint hiện có trên PG16, T021 xác minh đường dẫn thực trong trình duyệt. Nếu phát hiện cần file Backend ngoài footprint trong khi triển khai, trình PO trước.

Mười tệp Spec Kit phải khớp manifest. Evidence chỉ tạo mới tại docs/qa/evidence/recovery-review-challenge/<run>/ với bốn tên fixture-manifest.json, verification-summary.json, qa015-review.md và png-manifest.json. PNG nằm ngoài mọi Git worktree. Scope deviation Proposal và trace rows 19/23/24 ghi trong record.md.

Phê duyệt bổ sung ngày 03/12/2026 nối hai đường dẫn Gemini Structured JSON vào bộ 50 đường dẫn G6. T014/T015 kiểm transport và guard. T022 chạy lại QA-015 với Gemini thật. Phạm vi bổ sung và SHA từng tệp được ghi trong record.md và manifest triển khai. Manifest G6 tiếp tục là hồ sơ của lần phê duyệt gốc. [Phạm vi bổ sung](../../../rcv04-evidence/2026-12-03-structured-json-01a23c37/allowlist.json)

## 5. Baseline SHA256 Locks trên `04292b4faa6ca7e518fd9c3cdc519b95ad17cdcc` (`45` existing files + `7` new files = `52`)

SHA256 từ byte gốc của Git blob. So candidate HEAD và đường dẫn sạch để tránh nhiễu CRLF. File Create phải vắng ở baseline.

| Path (`origin/develop` `04292b4`) | Baseline SHA256 | Action |
|---|---|---|
| `ai-service/app/providers/gemini_provider.py` | `d939dca1fac40bed00d6df45250ceaa260e414e7a1a81aac96f9a105f53ef41d` | Modify |
| `ai-service/tests/test_providers/test_gemini_provider.py` | `bb5a8f9f304f487cc1543bd61a527eadfbf5fa38de2a10230dd79524f8dc9713` | Modify |
| `backend/src/modules/case/dto/create-case.dto.ts` | *(NEW FILE)* | Create |
| `backend/src/modules/case/dto/update-case.dto.ts` | *(NEW FILE)* | Create |
| `backend/src/modules/case/case.controller.ts` | `300520ea0658a4d188141f5e7d256f9b96ca11285fee367590c2ef11ff0db54f` | Modify |
| `backend/src/modules/case/case.service.ts` | `1e011e4b5505e8a7e28e6f76601ec83afc7a046828ec847f3075564ddcf59ad5` | Modify |
| `backend/src/modules/case/case.service.spec.ts` | `85c96938bb52ea962fd385e915e5d9c9c75de08b9a1c75d609c2086e3f777183` | Modify |
| `backend/src/modules/case/case.service.audit.spec.ts` | `08f253bdf4a3a1e1a8b21fb78aee6c5cda8791af0a0ffd624fe681574ca75c45` | Modify |
| `backend/src/modules/review-study/review-study.service.ts` | `bce86389648b1d3b085d1a23d93692ebaf5f39714081e60830b29d50cdd0e2e8` | Modify |
| `backend/src/modules/review-study/review-study.service.spec.ts` | `391980b0d859a079c54237b10dc017116172b387c15ac99ffef91b902f5735c8` | Modify |
| `backend/src/modules/challenge-support/dto/create-session.dto.ts` | `c02a6a04dbe63498a1d4362ce4e8391bd15c6fdf93cbb65fe60f02c2a8183da0` | Modify |
| `backend/src/modules/challenge-support/challenge-support.controller.ts` | `53f45de1d0b3f553e52b79c41d1d0a131eeb89c90997f2efc4ba90de7ae699fe` | Modify |
| `backend/src/modules/challenge-support/challenge-support.controller.spec.ts` | `60aa2ed013ee6b4b8359123ddb2cf236e4d894757bab4b86c2bd2125027a52a1` | Modify |
| `backend/src/modules/challenge-support/challenge-support.service.ts` | `2bf25f73e700816eecf3d61aae17662c816abaffc355f1b73171ad503b1bd586` | Modify |
| `backend/src/modules/challenge-support/challenge-support.service.spec.ts` | `5c251b05b1696076c617d23041ffb9d55048ad1ba29b220a43cdc21bc2bcf5a2` | Modify |
| `backend/src/common/ai-client/ai-client.service.ts` | `da468e03ab0f42f9352fbda996a18011b226606a79454aa22af57b205e37187a` | Modify |
| `backend/src/common/ai-client/ai-client.service.spec.ts` | `107908dfe372d375c59ef57e734e3466a4a7f933881437d542ea96a769e5c1a9` | Modify |
| `backend/test/auth-matrix.spec.ts` | `c92f212c40147a46bf502b29b62989bedb6b6b7b67a68302410cdaea3ca71b17` | Modify |
| `backend/test/challenge-support.e2e-spec.ts` | `371d8bdb50dd3364943d672c4c852940ca14890810ffb44e8f2346cab9d6dce7` | Modify |
| `backend/test/review-study-challenge.integration.e2e-spec.ts` | *(NEW FILE)* | Create |
| `ai-service/app/challenge_support/schemas/requests.py` | `6a92257a92b63856dbc86072cdb8e587d78c66cfae69d7e02fe70c1b38a15578` | Modify |
| `ai-service/app/challenge_support/assistant/service.py` | `8ef94e946b935518328c04b574b2094217b4b3db12fb1631fe5a05b971b03237` | Modify |
| `ai-service/app/challenge_support/router.py` | `77a0d06c56adde62bd4b377f15920641e9f0e564b63aecd752d1a59f61a2a827` | Modify |
| `ai-service/tests/test_challenge_support/test_schemas.py` | `efccc9134c85d59e0760f228776f1e074cda061455f3a9085bc96762917a41a9` | Modify |
| `ai-service/tests/test_challenge_support/test_service.py` | `850b2a4e94669a876f6e33263bf1b6327b75d21d71018f109578b8db704199e1` | Modify |
| `ai-service/tests/test_challenge_support/test_challenge_retrieval_db.py` | *(NEW FILE)* | Create |
| `ai-service/tests/test_challenge_support/test_live_qa015.py` | *(NEW FILE)* | Create |
| `frontend/src/services/caseService.ts` | `35c052c2a7d686201db4656e11671fb386f0d49ea3f92904562f8048d90b324c` | Modify |
| `frontend/src/services/challengeSupportService.ts` | `74b6a35635a6a11704f7366923c9f1cb9833d7b3f427a7c427203b14a36feeb0` | Modify |
| `frontend/src/services/challengeSupportService.spec.ts` | `eade2c39b8460dac84512347532b24c15911272354f6cceb321d227e6aeb9a3d` | Modify |
| `frontend/src/services/mappers/challengeSupport.ts` | `d33811573862ff326438f4932bf1d241bd058e61a85f853c63f4a0dee0fbba81` | Modify |
| `frontend/src/services/mappers/challengeSupport.spec.ts` | `cc9c1c3009de8534373c0ff2315d0e73eb48931458b6ed9d626c38f8c5f50b23` | Modify |
| `frontend/src/layouts/shell/ShellTitleContext.tsx` | `70642fb803604f593aa796a40fdbb73944acbb4d2f0d599a3c17cd23c51f9239` | Modify |
| `frontend/src/layouts/shell/AppShell.tsx` | `5107eb86190ad280b396965176245b0da4395b05115d6a3651de374327a63f70` | Modify |
| `frontend/src/layouts/shell/shellRoutes.ts` | `d5f5c828aa201fcf06fb8fb0d5ae802eb092b95fd4edf7b9a36049d54d4f5e08` | Modify |
| `frontend/src/layouts/shell/shellRoutes.spec.ts` | `bfa400bf0b6848d2686df46a558b036c57b0914d6e9cfecdb1bda4cc338bfee0` | Modify |
| `frontend/src/pages/cases/AiStudioPage.tsx` | `07fb73c3b8e9bc9f280566a72a906eb2bca370cb3850b339efc4f64cb4f54a8f` | Modify |
| `frontend/src/pages/cases/AiStudioPage.spec.ts` | `284a754ce025f68d7f2b6b323785fba0540084769d74541f7df9f3fffd0b565c` | Modify |
| `frontend/src/pages/cases/CaseReviewPage.tsx` | `d905ed22d9ea854cc0f15fbb83dab732174474f9a848c0f19fdedffdf9f33566` | Modify |
| `frontend/src/pages/branching/BranchingReviewPage.tsx` | `01afd96d44a463c2db0d08aa8130935974e1cef09528336bb75a61336db59ff9` | Modify |
| `frontend/src/pages/review-study/ReviewStudyPage.tsx` | `0a926dc0af1652281b015209c04f38a1b24828dae1f73fd39dbf986af3ea0ef8` | Modify |
| `frontend/src/pages/review-study/ReviewStudyPage.spec.ts` | *(NEW FILE)* | Create |
| `frontend/src/pages/challenge/ChallengeSupportPage.tsx` | `750139c690564d1fbabebe5be8a459af73c3c33877d60bd1801e9ccee1e6a58b` | Modify |
| `frontend/src/pages/challenge/ChallengeSupportPage.spec.ts` | `251532dac25c74ed9730b9a271fed8aafcff27bb0a4e3f6f07372df808724b0f` | Modify |
| `frontend/src/pages/feedback/ReviewFeedbackPage.tsx` | `7becf45cd99e98e9cc62ded2c6fe897382cd437dde875ef5e9f19a07363b99f1` | Modify |
| `frontend/src/pages/feedback/ReviewFeedbackPage.spec.ts` | `a642e0eb76c091904ec424977fc574107b94ddf54887e86fada8fc590a65f59a` | Modify |
| `frontend/package.json` | `aa91c0f04e9a5a7fb7806cc5cf7588cee3d3498d793dabb9ecddf639bddf258a` | Modify |
| `frontend/tests/e2e/review-study-challenge.spec.ts` | *(NEW FILE)* | Create |
| `.agents/rules/feature-review-study.md` | `3a632bfd98d152cf7a2915c670c6ce3f45c95edb597892c3247106f3c3c74b31` | Modify |
| `.agents/rules/feature-challenge-support.md` | `093aaca907504d068dff42d4b9bc9d3fe53741be47341abfdef3653b5c6ecd01` | Modify |
| `docs/mvp-scope/PO-SCOPE-DECISIONS.md` | `051be17b908400042689100877ca4163aab6c8851b88c31ee42da01715f6de1b` | Modify |
| `docs/mvp-scope/MVP-FIGMA-REGISTER.md` | `85ac351eabd73de97e7c8bec732f8ee33da263ff021c6a9997bdbbaa404012f3` | Modify |

---

## 6. Implementation Order & One-Writer Execution Waves

1. **Wave 0 — Worktree Setup & Baseline Hash Verification (`T001`–`T002`)**: Tạo worktree sạch `D:/CAPSTONE_2026/EduBranch-AI-rcv04-candidate` trên nhánh `fix/review-study-challenge` từ đúng `04292b4faa6ca7e518fd9c3cdc519b95ad17cdcc`; copy `specs/017-review-study-challenge/**` sang candidate và đối chiếu khớp 100% cả `43` SHA256 baseline trước khi sửa bất kỳ dòng code nào.
2. **Wave 1A**. T003 FE shell và T004 Gateway client độc lập. T005 → T006 → T007 khóa case/lifecycle, rồi T008. T009 → T010/T011 theo contract theo R04-DESIGN.
3. **Wave 2**. T012 sau T003/T007. T012 hoàn thành trước T019 vì dùng chung ReviewStudyPage.
4. **Wave 3**. T013 → T014 → T015. T016 sau T004 và T013, rồi T017. T018 có thể chạy khi shape đã chốt. T019 sau T003/T012/T016/T018 theo R04-DESIGN.
5. **Wave 4**. T020 sau nhánh BE/AI. T021 sau UI/T020. T022 sau T020 với Gateway/AI thật. T023 trước T024. T024 tổng hợp QG1, L10N release và bằng chứng để reviewer độc lập đánh giá QG2–QG4.

---

## 7. Quality Gates (`QG1`–`QG7`)

- **QG1 (Developer Gate)**: L10N dev + `26/26` tests, AI `pytest` offline + PG16 (`0` fail, `0` DB skip), BE build + unit + PG16 E2E (`0` PG skip) + DB-absent guard (`exit 1`), FE `lint` + `test` + `build`.
- **QG2 (Independent Technical Review — New Separate Conversation)**: Kiểm tra diff khớp 100% allowlist `52` files + `specs/017/**` + non-PNG evidence, kiểm tra `autospec`, `FOR UPDATE` lock order, XOR, course isolation, zero-grading guard, attribution, và tự chạy lại bộ test trọng yếu.
- **QG3 (Independent Visual & Browser QA — New Separate Conversation)**: Kiểm tra bộ ảnh Playwright ngoài Git (`1024/1280/1440/1920` × `VI/EN` × `3` rounds) trên `07.6`, `03.5`, `06.1`, `06.2`, `06.3`, `05.4`, và `/student/cases/:caseId/challenge/:sessionId` (`0` JS/page errors, `0` overflow, đơn ngữ tuyệt đối).
- **QG4 (Release & L10N Gate)**: `node scripts/l10n-approval-check.mjs --release` `exit 0`; Live Gemini `QA-015` có biên bản đầy đủ; các AC thuộc Post-MVP (`D-07 → A` AI-generated `REVIEW_STUDY`) ghi rõ `DEFERRED (Post-MVP per D-07 → A)`, tuyệt đối không gắn `PASS`.
- **QG5–QG7**: GitHub Actions PR checks (`Backend CI`, `AI Service CI`, `Frontend CI`) `SUCCESS` trên PR head → PO phê duyệt `QG6` / lệnh merge tường minh → hậu kiểm `QG7` trên `origin/develop` trước khi cập nhật Jira.

---

## 8. G6 Binding Implementation Constraints (added at G6 Analyze, `2026-12-02`)

1. **Test preservation (F-02)**: "Bảo toàn test PR `#76` / RCV-01/02/03" nghĩa là **giữ nguyên mọi test case và ý nghĩa khẳng định (assertion intent)**; được phép bổ sung field vào fixture/mock (ví dụ `learning_mode`, `course_id`, `case_id`) để khớp truy vấn mới. **Cấm** xóa, `skip`, nới lỏng assertion hoặc đổi mã HTTP kỳ vọng của test hiện hữu. Mọi thay đổi fixture được liệt kê trong báo cáo QG1.
2. **DTO không có giá trị mặc định (F-06)**: `UpdateCaseDto` / `CreateCaseDto` không được gán default (ví dụ `nodes = []`), vì `backend/test/security.e2e-spec.ts:254–262` (ngoài allowlist) khẳng định `updateCase` nhận đúng `{ title: 'Tampered Title' }`.
3. **Challenge upstream error (F-04)**: Gateway luôn trả `502` `code: "AI_SERVICE_UNAVAILABLE"` cho mọi lỗi AI/timeout của Challenge Support (không đổi sang `504`), giữ nguyên hợp đồng `AiClientService.generateChallenge` và `ChallengeSupportService`.
4. **Zero-grading guard false positives (F-08)**: Bộ test bắt buộc gồm ca từ chối output rỗng, câu trần thuật, nhiều câu hỏi, grading/xếp loại/đáp án, và ít nhất 2 câu phản biện hợp lệ có số liệu (ví dụ "giảm 15% trong quý tới?", "trong 30 ngày?") phải **không** bị chặn; chỉ chặn mẫu chấm điểm tường minh.
5. **Non-allowlisted dependency check (đã xác minh tại G6)**: `feedback-stats.e2e-spec.ts`, `security-regression.spec.ts`, `security.e2e-spec.ts`, `case.controller.spec.ts`, `review-study.controller.spec.ts` dùng service mock → không bị ảnh hưởng bởi thay đổi transaction; các suite PG16 thật (`learning-flow-http`, `mvp-completion`, `case-lifecycle-http`, `attempt-publish-lock`) chèn case `REVIEW_STUDY` trực tiếp ở `PUBLISHED` và không gọi chuyển trạng thái `REVIEW_STUDY` → phải xanh mà không sửa. Nếu bất kỳ suite ngoài allowlist đỏ → **DỪNG, trình PO**, không sửa.
6. **CI limitation (F-10)**: `ai-service-ci.yml` không có PostgreSQL → `test_challenge_retrieval_db.py` skip trên GitHub CI (giống `test_retrieval_boundary.py`); bắt buộc chạy `0` skip tại local PG16 và ghi riêng (không tính `PASS` từ CI). Nợ thuộc `RCV-06/QA-020`.

## 9. L10N-B Key Mapping (bắt buộc — F-03)

Mọi chuỗi mới trên giao diện chỉ được lấy từ khóa `APPROVED` dưới đây. Nếu implementer cần chuỗi không có trong bảng → **DỪNG phần UI đó**, đề xuất khóa `PROPOSED` (`L10N-A`) và chờ PO duyệt tại `QG4`. Cấm dùng chuỗi đặc thù Branching trên màn Review Study.

| Vị trí | Branching Study | Review Study |
|---|---|---|
| Challenge page — tiêu đề / mô tả | `g5.challenge.title`, `g5.challenge.description` chỉ khi Round 1 đang mở | Cùng khóa |
| Challenge — bối cảnh | `g5.review.chose` với option text thật, hiện situation và reasoning từ contextSummary | `g5.reviewStudy.problem`, `g5.reviewStudy.submittedSolutionTitle`, `g5.reviewStudy.submittedReasoningTitle`, `g5.reviewStudy.submittedAnalysisTitle` nếu có |
| Challenge — câu hỏi / trả lời | `g5.challenge.counterQuestionLabel`, `g5.challenge.r1Question`, `g5.challenge.r1Answer`, `g5.challenge.r2Question`, `g5.challenge.replyLabel`, `g5.challenge.send` (round=1), `g5.challenge.skip`, `g5.challenge.sending`, `g5.challenge.loading`, `g5.challenge.retry` | Cùng khóa. Bỏ placeholder đặc thù quyết định. |
| Challenge — hoàn tất | `g5.challenge.completedBanner` và `g5.challenge.completedFooter` khi round=2 | Cùng khóa. Kết thúc sớm giữ transcript Vòng 1 và Back. |
| Challenge — nút quay lại | `g5.challenge.backToReview` | `g5.feedback.backToWork` |
| Challenge — lỗi | `g5.challenge.errorTitle`, `g5.challenge.errors.notFound`, `g5.challenge.errors.forbidden`, `g5.challenge.errors.aiUnavailable`, `g5.challenge.errors.generic`, `g5.challenge.errors.maxRoundsReached` | Cùng khóa |
| 05.4 / 06.2 — CTA phản biện | `g5.review.challengeNote`, `g5.review.openChallenge` | như Branching |
| 06.2 — huy hiệu | — | `g5.reviewStudy.submittedBadge` / `g5.feedback.reviewedBadge` / `g5.feedback.reflectedBadge` |
| 06.2 — nút sang 06.3 | — | `g4.queue.actions.viewFeedback` |
| 06.3 — từ chối truy cập | — | `g5.feedback.unauthorizedTitle`, `g5.feedback.unauthorizedBody`, `g5.feedback.notFoundTitle`, `g5.feedback.notFoundBody`, `g5.feedback.backToDesk` và `states.loading.label` trong các state sẵn có |
| 07.6 — chế độ thủ công | — | thẻ `g3.studio.modeManual`; ô tiêu đề `caseReview.review.title`; dòng cấu hình `g3.studio.configMode` = `g3.mode.REVIEW_STUDY`; nút chính `g3.studio.next`; **ẩn** `AiDraftNote` (`g3.aiDraft`) và các bước 2–3 trong chế độ thủ công |
| 03.5 — thẻ "Sinh viên sẽ nộp" | — | `g3.editor.submitAnalysis`, `g3.editor.submitSolution`, `g3.editor.submitReasoning` |
| 03.5 — lỗi thiếu bối cảnh/vấn đề | — | `caseReview.validation.title` + `caseReview.publishModal.checkContext`  và `caseReview.review.problem` (dạng "chưa đạt": `caseReview.publishModal.checkFailed`) |

## 10. Figma live và R04-DESIGN

Metadata Screens 483:9634 đọc ngày 2026-12-02. ID cũ trong Register không resolve. Frame hiện hành: 03.5 483:13667, 04.2b 517:6602, 05.4 483:11955, 05.5 483:12093 HOLD, 05.6 483:12250 HOLD, 06.1 483:13266, 06.2 483:13135, 06.3 483:13362, 07.6 483:16515. 07.6 có ba Option Card (C 483:16551), chưa có state sau khi chọn C. 06.2 chưa có CTA dedicated. Screens chỉ có frame Challenge dạng modal.

**R04-DESIGN APPROVED**, PO Nguyễn Hoàng Nam ngày 02/12/2026. T010 dùng DS hiện có cho Field tiêu đề và thao tác Manual Draft 07.6. T012/T019 đặt CTA feedback/reflection và mở Challenge tại 06.2. T019 dùng DS hiện có cho dedicated Challenge Round 1/2, reply, complete/skip, lỗi và Back theo learning mode. Giữ typography, color tokens, spacing, components, responsive layout và L10N. Các frame Figma đã có tiếp tục áp dụng, modal 05.5/05.6 giữ HOLD. T021 kiểm chứng visual theo frame hiện hành và phần mở rộng đã duyệt. T023 ghi nguồn PO và ba design extension cần đồng bộ vào RCV-05 trong Register. Không tạo frame giả hoặc cập nhật Figma trong RCV-04.
