# RCV-01 Live Gemini Verification & Semantic Grounding Report (`T014`)

- **Run Timestamp**: `2026-12-01`
- **Branch**: `fix/grounded-generation-rebased` (base `origin/develop` `6b0076856071c57af0073cc058c8199e1c23af40`)
- **Isolated Stack**: PostgreSQL 16 + `pgvector` (disposable DBs `rcv01_live_20261201` / `rcv01_live_api_20261201`), real Docker MinIO, real FastAPI AI Service, real NestJS Backend Gateway, real Vite Frontend
- **Pinned Live Models (ZERO mocks)**:
  - Embedding: `gemini-embedding-001` (`768` dims) — verified `AVAILABLE=True` via live Gemini API
  - Generation: `gemini-3.5-flash` — verified `AVAILABLE=True` via live Gemini API
- **Raw Machine Output**: [`live-t014-results.json`](live-t014-results.json) (secrets redacted)
- **Live Screenshots (Outside Git)**: `D:/CAPSTONE_2026/EduBranch-AI-recovery-audit/docs/recovery/rcv01-evidence/live/` (`LIVE-PNG-INDEX.md`)

---

## 1. Test Execution Summary

| # | Test Case | Expected | Actual Result | Status |
|---|---|---|---|---|
| 1 | **Real DOCX Upload & Live Embedding** (`POST /api/v1/courses/:courseId/materials`) | MinIO upload → `COMPLETED`, `chunk_count >= 1`, `vector_dims = 768` | HTTP `201` (`5,317 ms`), `processing_status = COMPLETED`, `chunk_count = 3`, `db_chunks = 3`, `vector_dims = 768` | **PASS** |
| 2 | **Negative Readiness — `COMPLETED` with `0` chunks** (`POST /api/v1/cases/generate`) | BE blocks `422` before AI Service, `0` rows in `cases` | HTTP `422` (`Selected teaching materials have no indexed chunks available for retrieval`), `casesPersisted = 0` | **PASS** |
| 3 | **Negative Retrieval — Live AI Service empty DB retrieval** (`POST /internal/v1/generation/generate-case`) | AI blocks `422 INSUFFICIENT_SOURCE_CONTEXT`, `provider_calls = 0` | HTTP `422`, `detail.code = INSUFFICIENT_SOURCE_CONTEXT` | **PASS** |
| 4a | **Live API Grounded Generation (Cold-Start Attempt #1)** | Real Gemini structured output or honest timeout without partial DB write | HTTP `504 Gateway Timeout` (`90,040 ms`), `0` partial DB rows persisted — demonstrates Gateway timeout safety & rollback under live latency spike | **OBSERVED (`504`)** |
| 4b | **Live API Grounded Generation (Attempt #2)** | HTTP `201 DRAFT`, Terminal A valid, verified `source_chunks` in audit, semantically grounded | HTTP `201` (`31,730 ms`), `status = DRAFT`, **`8` nodes (`4` decisions, `4` terminal outcomes)**, `terminalAValid = true`, `auditMeta.sourceChunksCount = 3`, **`17` distinct source facts matched** | **PASS** |
| 5 | **Live Browser UI Flow (`07.6 → 07.5 → 07.7 → 03.2 → 03.4`)** | Real Chrome against live stack; `03.2` shows `stepRetrieve` (`count = 1`), NOT `stepRetrieveNone`; opens live `03.4 DRAFT` | HTTP `201` (`24,971 ms`), `03.2` live dialog captured showing `"Truy xuất đoạn trích liên quan từ 1 tài liệu đã chọn"`, `stepRetrieveNone` absent, live `03.4` DRAFT editor rendered (`10` nodes: `4` situations, `6` outcomes, `0` structural errors) | **PASS** |

---

## 2. Semantic Grounding Comparison Table (Uploaded Source DOCX vs Live Gemini Output)

Source document uploaded: `danang-port-sla-case-material.docx` (`3` indexed chunks in `document_chunks`, `768`-dim Gemini embeddings).

| Source Document Fact (Uploaded DOCX) | Live Gemini Output (Attempt #2, `node_index`) | Grounding Verdict |
|---|---|---|
| Cảng Tiên Sa Phân khu B4 tiếp nhận `620 TEU/ngày`; bão số 7 tháng `10/2026` làm gián đoạn cẩu giàn `2` & `3` trong `5 ngày`, giảm `45%` công suất | `node 0`: *"Sau bão số 7 tháng 10/2026, hệ thống cẩu giàn số 2 và số 3 tại Phân khu B4 Cảng Tiên Sa bị gián đoạn 5 ngày, làm giảm 45% công suất bốc xếp container xuất khẩu (mức tiếp nhận trung bình 620 TEU/ngày)."* | **EXACT MATCH** |
| Khách hàng `CMT-42`: `240 TEU` hàng dệt may mùa đông, `SLA 72 giờ`, phạt `420 USD/TEU/ngày`, nguy cơ mất hợp đồng 2027 trị giá `18 tỷ VND` | `node 0`, `node 4`, `node 7`: trích dẫn chính xác `CMT-42`, `240 TEU`, `72 giờ`, `420 USD/TEU/ngày`, `18 tỷ VND` | **EXACT MATCH** |
| Tuyến trung chuyển đường sắt Liên Chiểu: `180 TEU/ngày`, chi phí `115 USD/TEU`, giảm `70%` nguy cơ phạt SLA, điều chuyển `12 xe đầu kéo` | `node 0 (opt 1)`, `node 1`, `node 4`: giữ nguyên `180 TEU/ngày`, `115 USD/TEU`, giảm `70%`, `12 xe đầu kéo` | **EXACT MATCH** |
| Thuê ngoài cảng phụ Chân Mây: `140 TEU/ngày`, thêm `14 giờ` qua đèo Hải Vân, `Quy chuẩn Hải quan số 19/2026-HQDN`, quỹ dự phòng Q4 `3.4 tỷ VND` | `node 0 (opt 2)`, `node 2`, `node 5`, `node 6`: giữ nguyên `140 TEU/ngày`, `14 giờ`, `đèo Hải Vân`, `19/2026-HQDN`, `3.4 tỷ VND` | **EXACT MATCH** |
| Quy định An toàn Cảng biển nội bộ không tăng ca quá `12 giờ/ca`; ép cẩu giàn số `1` lên `130%` trong gió giật cấp `7` → nguy cơ đình trệ `48 giờ` | `node 0 (opt 3)`, `node 3`, `node 7`: giữ nguyên `12 giờ/ca`, `cẩu giàn số 1`, `130%`, `gió giật cấp 7`, đình trệ `48 giờ` | **EXACT MATCH** |
| **Hallucination / External Fact Check** | Không phát sinh số liệu, quy chuẩn pháp lý, tên cảng hay hợp đồng ngoài `<sources>` trên toàn bộ 8 nút | **PASS (0 external fabrications)** |

---

## 3. Resolution of L10N PR `#107` Runtime Obligation (`03.2 / stepRetrieveNone`)

- **Live `03.2` Runtime Capture**: `live-03.2-generation-dialog-vi-1440.png` (captured while real `gemini-3.5-flash` was running over `24.97 s`) proves `GenerationDialog` renders `g3.generation.stepRetrieve` (`"Truy xuất đoạn trích liên quan từ 1 tài liệu đã chọn"`).
- **`stepRetrieveNone` Reachability under `DEC-01 → A`**: Because `AiStudioPage` blocks Step 2 → Step 3 and Step 3 → Generate whenever `selectedReadyIds.length === 0`, `materialCount` handed to `GenerationDialog` is strictly `>= 1`; `g3.generation.stepRetrieveNone` is verified unreachable from the UI (`dialogContainsStepRetrieveNone = false` across both live T014 and all 24 Playwright E2E runs).
- **Missing-Source & Generation Error Visual Evidence**: Captured across 3 rounds × 4 widths (`1024/1280/1440/1920`) × `VI/EN` (`192` PNGs outside Git, `pngManifestSha = d2f3a3b2c7ab9c03aa7a2e8236a0b88d145e88cf24aca2b70d174290eb46960d`), covering empty course (`07.5`), unready/zero-chunk materials (`07.5`), `03.2 GenerationDialog`, and strictly single-language `03.3` error Toast (`422` insufficient source context).
