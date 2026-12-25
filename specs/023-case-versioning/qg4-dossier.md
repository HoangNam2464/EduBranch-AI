# Quality Gate 4 (`QG4`) & L10N Approval Dossier — `BLOCK 04 / Spec 023` (`023-case-versioning`)

> - **Canonical Candidate SHA-256 (`25` non-spec allowlisted paths)**: `91f4588426ddbed93384378669a00b563cabaed27c979d65ddf1f2457d4f179a`
> - **Phân loại QA giao diện (`Addendum §1, §2`)**: **`Agent Autonomous Browser QA (QG3-R2): PASS`** *(KHÔNG ghi nhận là `Human UAT` hay `PO trực tiếp nghiệm thu`)*
> - **Trạng thái cổng**: `QG1-R3 PASS` · `QG2-R3 PASS (4/4 CHK [x])` · `QG3-R2 Live Chrome PASS` → **Sẵn sàng chờ PO phê duyệt `17` khóa tiếng Anh `PROPOSED` + cấp quyền `QG4 / Commit / PR / QG6 Merge`**

## 1. Tóm tắt Kiểm chứng (`QG1` → `QG3-R2`)
- **`QG1-R3`**: `l10n --strict` `0` errors; BE Unit `45/45` (`560/560`), Cold-DB PG16 E2E `20/20` (`449/449` gồm `V1..V13` & concurrent `[201, 409]`); FE `oxlint` `0` errors, Unit `105/105` (`395/395`), Build `0`.
- **`QG2-R3` (`dd534a37`)**: `4/4` `CHK001`–`CHK004` `[x]`, đóng sạch `F-QG2-01` (`19/19` concurrent race probes `[201, 409]` / `[201, 201]`, `0` `40P01` deadlocks) và `F-QG2-02` (`409` chặn lùi `v1` khi đã phân nhánh `v2`), xác nhận delta 3 tệp UI.
- **`QG3-R2` (`9d1be0af` trên Chrome thật)**: Nhân bản và xuất bản `v1 -> v2 -> v3` (`Branching Study`) và `rv1 -> rv2` (`Review Study`) giữ đúng 4 trạng thái chuẩn; định tuyến Sinh viên A (`v1`) vs Sinh viên B (`v2`) trên cả Bàn học và Khóa học; `C6` chặn `409 ALREADY_SUBMITTED_IN_CASE_GROUP`; đóng dứt điểm `FE-A04` (`REVIEWED -> DRAFT` nhận click `100%` ở `1440x900`), `RUN-04` (`0` nút icon thiếu `aria-label`), đồng bộ `versionHistory` tức thì không cần `F5`, và `0px` overflow tại `1024/1280/1440/1920px`.

## 2. Bảng `17` Khóa Tiếng Anh Mới (`PROPOSED`) Của `Spec 023` Trình PO Phê duyệt

| # | Khóa i18n (`en.json`) | Bản gốc Tiếng Việt (`vi.json`) | Bản Tiếng Anh Đề xuất (`PROPOSED`) |
|---:|---|---|---|
| 1 | `caseReview.branching.deleteOptionN` | Xóa phương án {{n}} | Delete option {{n}} |
| 2 | `caseReview.bar.createNewVersion` | Tạo phiên bản mới (v{{version}}) | Create new version (v{{version}}) |
| 3 | `caseReview.bar.openDraftVersion` | Mở bản nháp đang biên soạn | Open in-progress draft |
| 4 | `caseReview.versioning.switcherLabel` | Lịch sử phiên bản | Version history |
| 5 | `caseReview.versioning.optionBranching` | v{{version}} · {{status}} · {{count}} lượt làm | v{{version}} · {{status}} · {{count}} attempts |
| 6 | `caseReview.versioning.optionReview` | v{{version}} · {{status}} · {{count}} bài nộp | v{{version}} · {{status}} · {{count}} submissions |
| 7 | `caseReview.versioning.lockedByStudentsNotice` | Phiên bản v{{version}} đã có sinh viên tham gia nên được khóa bất biến để bảo toàn lịch sử học tập. Hãy tạo phiên bản mới để cập nhật nội dung. | Version v{{version}} already has student activity and is locked to preserve learning history. Create a new version to update the content. |
| 8 | `caseReview.versioning.supersededNotice` | Bạn đang xem phiên bản cũ v{{version}}. Sinh viên mới sẽ tự động học trên phiên bản xuất bản mới nhất (v{{latest}}), còn sinh viên đã làm trên v{{version}} vẫn được giữ nguyên hành trình. | You are viewing an older version (v{{version}}). New students are routed to the latest published version (v{{latest}}), while existing v{{version}} participants keep their progress. |
| 9 | `caseReview.versioning.draftExistsNotice` | Tình huống này đang có một bản nháp phiên bản mới chưa xuất bản. Hãy mở bản nháp đó để tiếp tục biên soạn và duyệt xuất bản. | An unpublished draft version already exists for this case. Open that draft to continue editing and publishing. |
| 10 | `caseReview.versioning.cloneDialog.title` | Tạo phiên bản mới (v{{nextVersion}})? | Create new version (v{{nextVersion}})? |
| 11 | `caseReview.versioning.cloneDialog.description` | Hệ thống sẽ nhân bản nguyên vẹn nội dung của v{{currentVersion}} sang bản nháp mới v{{nextVersion}} để bạn chỉnh sửa và duyệt 4 bước độc lập. Mọi bài làm của sinh viên trên v{{currentVersion}} được bảo toàn tuyệt đối. | The system will clone v{{currentVersion}} into a new draft (v{{nextVersion}}) for independent 4-step review and publishing. Existing student work on v{{currentVersion}} remains untouched. |
| 12 | `caseReview.versioning.cloneDialog.cancel` | Hủy bỏ | Cancel |
| 13 | `caseReview.versioning.cloneDialog.confirm` | Tạo bản nháp v{{nextVersion}} | Create draft v{{nextVersion}} |
| 14 | `caseReview.versioning.cloneDialog.creating` | Đang nhân bản… | Creating draft… |
| 15 | `caseReview.versioning.toast.createFailedTitle` | Không tạo được phiên bản mới | Could not create a new version |
| 16 | `g3.list.versionBadge` | v{{version}} | v{{version}} |
| 17 | `g3.list.supersededBadge` | Bản cũ | Superseded |

---

## PO QG4 Approval Record (2026-12-07)
- **PO L10N Approval**: Approved all 17 Spec 023 English keys (APPROVED | Nguyễn Hoàng Nam | 2026-12-07 | Spec 023).
- **PO QG4 Verdict**: PASS WITH CONDITIONS (consolidated batch authorization on 2026-12-07; Figma live comparison remains BLOCKED on workspace quota; Agent Autonomous Browser QA is strictly recorded separately from Team QA and Human UAT).