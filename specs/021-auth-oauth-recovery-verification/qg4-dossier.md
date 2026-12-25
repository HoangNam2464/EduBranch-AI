# Quality Gate 4 (`QG4`) & L10N Approval Dossier — `BLOCK 03 / Spec 021` (`021-auth-oauth-recovery-verification`)

> - **Canonical Candidate SHA-256 (`67` non-spec allowlisted paths)**: `4834f02f03d76ea687a7fda6a438f653120009feebd3dc27007510f102c214c8`
> - **Phân loại QA giao diện (`Addendum §1, §2`)**: **`Agent Autonomous Browser QA (QG3): PASS`** *(KHÔNG ghi nhận là `Human UAT` hay `PO trực tiếp nghiệm thu`)*
> - **Trạng thái cổng**: `QG1-R2 PASS (8/8)` · `QG2-R2 PASS (10/10 CHK [x])` · `QG3 Live Chrome + Mailpit PASS` → **Sẵn sàng chờ PO phê duyệt `60` khóa tiếng Anh `PROPOSED` + cấp quyền `QG4 / Commit / PR / QG6 Merge`**

## 1. Tóm tắt Kiểm chứng (`QG1-R2` → `QG3`)
- **`QG1-R2`**: `l10n --strict` `0` errors; BE Unit `44/44` (`536/536`), Cold-DB PG16 E2E `19/19` (`442/442` gồm `V1..V11`, RS256 OIDC + `A4`, SMTP); FE `oxlint` `0` errors, Unit `103/103` (`389/389`), Build `0`.
- **`QG2-R2` (`dd534a37`)**: `10/10` `CHK001`–`CHK010` `[x]`, đóng sạch `5/5` findings vòng 1 (`F-QG2-01`..`F-QG2-05`).
- **`QG3` (`9d1be0af` trên Chrome thật + Mailpit)**: Đóng dứt điểm `RUN-06` (`/admin/*` -> `/admin/login`), `UI-ADM-01` (Admin Sign out -> `/admin/login`), `E1` (`ROLE_HOME.LECTURER = /lecturer/dashboard`), `FE-A02`/`A5` (`studentCode = 22IT245` + `29/29` Khoa EN), `A7` (`Remember Me` `sessionStorage`/`localStorage` + `401` thu hồi phiên tức thì), `A6` (Quên & Đặt lại mật khẩu đầu-cuối qua Mailpit + từ chối `400` khi dùng lại link), `A1` (`/lecturer/pending-verification` + `403 LECTURER_NOT_VERIFIED` + Admin `10.3` xác minh + `10.9` `"Lecturer account verified"`), `0px` overflow tại `390px` & `1024–1920px`.
- **Blocker Bên ngoài Ghi nhận Trung thực**: Đăng nhập đám mây Google/Microsoft thật (`EXT-OAUTH-CREDENTIALS`) chờ PO cấu hình `GOOGLE_CLIENT_ID`/`MICROSOFT_CLIENT_ID` (giao thức RS256 OIDC + `A4` đã kiểm chứng qua local OIDC server & giao diện `503` graceful đã kiểm chứng trên Chrome).

## 2. Bảng `60` Khóa Tiếng Anh Mới (`PROPOSED`) Của `Spec 021` Trình PO Phê duyệt

| # | Khóa i18n (`en.json`) | Bản gốc Tiếng Việt (`vi.json`) | Bản Tiếng Anh Đề xuất (`PROPOSED`) |
|---:|---|---|---|
| 1 | `authRecovery.forgot.submitting` | Đang gửi liên kết... | Sending recovery link... |
| 2 | `authRecovery.forgot.sentTitle` | Kiểm tra hộp thư của bạn | Check your inbox |
| 3 | `authRecovery.forgot.sentDescription` | Nếu {{email}} đã được đăng ký trên hệ thống, chúng tôi đã gửi liên kết đặt lại mật khẩu có hiệu lực trong 30 phút. | If {{email}} is registered on the platform, we have sent a password reset link valid for 30 minutes. |
| 4 | `authRecovery.forgot.sentHint` | Kiểm tra thêm thư mục Spam hoặc Quảng cáo nếu chưa thấy email sau vài phút. Mỗi liên kết chỉ sử dụng được một lần. | Check your Spam or Promotions folder if the email does not arrive within a few minutes. Each link can only be used once. |
| 5 | `authRecovery.forgot.tryAnotherEmail` | Nhập địa chỉ email khác | Try another email address |
| 6 | `authRecovery.reset.submitting` | Đang cập nhật mật khẩu... | Updating password... |
| 7 | `authRecovery.reset.successTitle` | Đã cập nhật mật khẩu mới | Password updated |
| 8 | `authRecovery.reset.successDescription` | Mật khẩu tài khoản đã được thay đổi và các phiên đăng nhập cũ đã được đăng xuất. Vui lòng đăng nhập lại bằng mật khẩu mới. | Your account password has been updated and previous sign-in sessions have been signed out. Please sign in with your new password. |
| 9 | `authRecovery.reset.signInNow` | Đăng nhập ngay | Sign in now |
| 10 | `authRecovery.reset.expiredTitle` | Liên kết khôi phục không còn hiệu lực | Recovery link expired or already used |
| 11 | `authRecovery.reset.expiredDescription` | Liên kết đặt lại mật khẩu này không hợp lệ, đã hết hạn sau 30 phút hoặc đã được sử dụng trước đó. Hãy yêu cầu một liên kết mới. | This password reset link is invalid, expired after 30 minutes, or was already used. Request a new link to continue. |
| 12 | `authRecovery.reset.requestNewLink` | Yêu cầu liên kết mới | Request a new link |
| 13 | `g1.oauth.providerNotConfigured` | Đăng nhập bằng {{provider}} chưa được bật trên môi trường này. Vui lòng đăng nhập bằng email và mật khẩu. | Sign-in with {{provider}} is not configured in this environment. Please sign in with your email and password. |
| 14 | `g1.oauth.verifying` | Đang xác thực tài khoản đăng nhập... | Verifying your sign-in account... |
| 15 | `g1.oauth.cancelledOrFailed` | Phiên đăng nhập đã bị hủy hoặc nhà cung cấp trả về lỗi. Vui lòng thử lại. | Sign-in was cancelled or returned an error from the provider. Please try again. |
| 16 | `g1.oauth.linkTokenExpired` | Liên kết xác nhận liên kết tài khoản không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại để thực hiện lại. | The account linking verification link is invalid or has expired. Please sign in again to retry. |
| 17 | `g1.oauth.missingCallbackParams` | Thiếu thông tin xác thực từ nhà cung cấp đăng nhập. Vui lòng quay lại trang đăng nhập và thử lại. | Missing authentication details from the sign-in provider. Please return to the sign-in page and try again. |
| 18 | `g1.oauth.exchangeFailed` | Không thể xác thực phiên đăng nhập với nhà cung cấp. Vui lòng thử lại. | Could not verify your sign-in session with the provider. Please try again. |
| 19 | `g1.oauth.onboardingTitle` | Hoàn tất thông tin tài khoản | Complete your account setup |
| 20 | `g1.oauth.onboardingSubtitle` | Xác nhận vai trò và thông tin học thuật cho {{email}} trước khi vào hệ thống. | Confirm your role and academic details for {{email}} before entering the platform. |
| 21 | `g1.oauth.completeOnboarding` | Hoàn tất & tiếp tục | Complete setup & continue |
| 22 | `g1.oauth.onboardingExpired` | Phiên thiết lập tài khoản đã hết hạn. Vui lòng quay lại trang đăng nhập và thực hiện lại. | Your onboarding session has expired. Please return to sign in and try again. |
| 23 | `g1.oauth.linkVerifyTitle` | Xác nhận liên kết tài khoản hiện có | Confirm linking to your existing account |
| 24 | `g1.oauth.linkVerifySubtitle` | Địa chỉ {{email}} đã có tài khoản trên EduBranch AI. Để bảo vệ tài khoản, hãy xác nhận quyền sở hữu trước khi liên kết với {{provider}}. | An EduBranch AI account already exists for {{email}}. To protect your account, confirm ownership before linking {{provider}}. |
| 25 | `g1.oauth.linkEmailSent` | Đã gửi liên kết xác nhận một lần tới {{email}}. Hãy mở email để hoàn tất liên kết tài khoản. | A one-time verification link has been sent to {{email}}. Open the email to finish linking your account. |
| 26 | `g1.oauth.currentPasswordLabel` | Mật khẩu hiện tại của tài khoản EduBranch AI | Current EduBranch AI account password |
| 27 | `g1.oauth.verifyPasswordAndLink` | Xác nhận mật khẩu & liên kết {{provider}} | Verify password & link {{provider}} |
| 28 | `g1.oauth.sendVerificationEmail` | Gửi liên kết xác nhận qua email | Send verification link by email |
| 29 | `g1.oauth.errorTitle` | Không thể hoàn tất đăng nhập | Unable to complete sign-in |
| 30 | `g1.pendingVerification.badgePending` | Chờ xác minh | Pending verification |
| 31 | `g1.pendingVerification.badgeRejected` | Từ chối xác minh | Verification declined |
| 32 | `g1.pendingVerification.title` | Tài khoản giảng viên đang chờ xác minh | Lecturer account awaiting verification |
| 33 | `g1.pendingVerification.description` | Tài khoản của bạn đã được tạo thành công. Quản trị viên hệ thống sẽ đối chiếu thông tin công tác trước khi mở quyền tạo khóa học, tải học liệu và biên soạn Case Study. | Your account has been created. A system administrator will verify your faculty details before unlocking course creation, material uploads, and Case Study authoring. |
| 34 | `g1.pendingVerification.rejectedTitle` | Yêu cầu xác minh giảng viên chưa được chấp thuận | Lecturer verification request was not approved |
| 35 | `g1.pendingVerification.rejectedDescription` | Quản trị viên chưa thể xác nhận thông tin giảng viên cho tài khoản này. Vui lòng liên hệ bộ phận quản trị học thuật để được kiểm tra và kích hoạt lại. | An administrator could not verify lecturer credentials for this account. Please contact academic administration to review and activate your access. |
| 36 | `g1.pendingVerification.stillPending` | Tài khoản hiện vẫn đang chờ quản trị viên phê duyệt. | Your account is still awaiting administrator approval. |
| 37 | `g1.pendingVerification.stillRejected` | Trạng thái xác minh hiện tại vẫn là chưa được chấp thuận. | Your verification status is still marked as not approved. |
| 38 | `g1.pendingVerification.checking` | Đang kiểm tra trạng thái... | Checking status... |
| 39 | `g1.pendingVerification.checkStatus` | Kiểm tra lại trạng thái | Refresh verification status |
| 40 | `g4.profile.studentCode` | Mã số sinh viên | Student ID |
| 41 | `g4.profile.department` | Khoa / Đơn vị công tác | Faculty / Department |
| 42 | `g6.users.filterVerificationAria` | Lọc theo xác minh giảng viên | Filter by lecturer verification |
| 43 | `g6.users.filterVerification.all` | Mọi trạng thái xác minh | All verification statuses |
| 44 | `g6.users.filterVerification.pending` | GV chờ xác minh | Pending lecturers |
| 45 | `g6.users.filterVerification.verified` | GV đã xác minh | Verified lecturers |
| 46 | `g6.users.filterVerification.rejected` | GV bị từ chối | Declined lecturers |
| 47 | `g6.users.verification.pending` | Chờ xác minh | Pending verification |
| 48 | `g6.users.verification.rejected` | Đã từ chối | Declined |
| 49 | `g6.users.action.verifyLecturer` | Xác minh GV | Verify lecturer |
| 50 | `g6.users.action.rejectLecturer` | Từ chối | Decline |
| 51 | `g6.users.dialog.verifyTitle` | Xác minh tài khoản giảng viên {{name}}? | Verify lecturer account {{name}}? |
| 52 | `g6.users.dialog.verifyDescription` | Sau khi xác minh, giảng viên sẽ có toàn quyền tạo khóa học, tải học liệu nguồn và biên soạn Case Study trên hệ thống. | Once verified, the lecturer will have full access to create courses, upload teaching materials, and author Case Studies. |
| 53 | `g6.users.dialog.verifyConfirm` | Xác nhận phê duyệt | Approve lecturer |
| 54 | `g6.users.dialog.rejectTitle` | Từ chối xác minh giảng viên {{name}}? | Decline lecturer verification for {{name}}? |
| 55 | `g6.users.dialog.rejectDescription` | Tài khoản sẽ chuyển sang trạng thái từ chối xác minh và không thể truy cập không gian làm việc của giảng viên cho tới khi được phê duyệt lại. | The account will be marked as declined and will remain blocked from the lecturer workspace until approved later. |
| 56 | `g6.users.dialog.rejectConfirm` | Từ chối xác minh | Decline verification |
| 57 | `g6.users.toast.verifySuccess` | Đã xác minh tài khoản giảng viên {{name}} | Verified lecturer account {{name}} |
| 58 | `g6.users.toast.rejectSuccess` | Đã từ chối xác minh giảng viên {{name}} | Declined lecturer verification for {{name}} |
| 59 | `g6.logs.events.LECTURER_VERIFIED` | Xác minh tài khoản giảng viên | Lecturer account verified |
| 60 | `g6.logs.events.LECTURER_REJECTED` | Từ chối xác minh giảng viên | Lecturer verification declined |


## QG4 & L10N Release Approval (`2026-12-07`)
- **[PO-ĐÃ-XÁC-NHẬN 2026-12-07]**: Phê duyệt `60/60` khóa tiếng Anh của `Spec 021` sang `APPROVED` (`node scripts/l10n-approval-check.mjs --release` -> `2209/2209 APPROVED, 0 errors`) và chấp thuận `QG4 PASS WITH CONDITIONS` (giữ `EXT-OAUTH-CLOUD-CREDENTIALS` cho kiểm thử Google/Microsoft Cloud OAuth khi có Client ID/Secret thật).
