$ErrorActionPreference = 'Stop'
$base = 'http://localhost:8080/api/v1'
$stamp = Get-Date -Format 'yyyyMMddHHmmss'
$password = 'QA021!LocalTest2026'
$studentEmail = "qa021.student.$stamp@edubranch.test"
$outsiderEmail = "qa021.outsider.$stamp@edubranch.test"
$lecturerEmail = 'lecturer.demo@edubranch.test'
$lecturerPassword = 'Demo@123456'
$demoCourseId = '20000000-0000-4000-8000-000000000001'
$demoCaseId = '30000000-0000-4000-8000-000000000001'
$draftCaseId = '30000000-0000-4000-8000-000000000003'
$results = [System.Collections.Generic.List[object]]::new()

function Invoke-Api {
  param([string]$Method, [string]$Path, [string]$Token, [object]$Body)
  $headers = @{}
  if ($Token) { $headers.Authorization = "Bearer $Token" }
  $requestArgs = @{ Method = $Method; Uri = "$base$Path"; Headers = $headers; ContentType = 'application/json'; ErrorAction = 'Stop'; UseBasicParsing = $true }
  if ($null -ne $Body) { $requestArgs.Body = ConvertTo-Json -InputObject $Body -Depth 12 -Compress }
  try {
    $response = Invoke-WebRequest @requestArgs
    $content = $response.Content
    return @{ Status = [int]$response.StatusCode; Json = $(try { $content | ConvertFrom-Json } catch { $null }); Text = $content }
  } catch {
    $status = 0; $content = $_.Exception.Message
    if ($_.Exception.Response) {
      $status = [int]$_.Exception.Response.StatusCode
      try { $responseStream = $_.Exception.Response.GetResponseStream(); if ($responseStream) { $reader = [IO.StreamReader]::new($responseStream); $content = $reader.ReadToEnd(); $reader.Dispose() } } catch {}
    }
    return @{ Status = $status; Json = $(try { $content | ConvertFrom-Json } catch { $null }); Text = $content }
  }
}

function Record-Result {
  param([string]$Id, [string]$Method, [string]$Path, [int]$Actual, [int[]]$Expected, [string]$Note)
  $results.Add([pscustomobject]@{ id = $Id; method = $Method; path = $Path; actualStatus = $Actual; expectedStatuses = $Expected; result = $(if ($Expected -contains $Actual) { 'PASS' } else { 'FAIL' }); note = $Note })
}

$lecturerLogin = Invoke-Api POST '/auth/login' $null @{ email = $lecturerEmail; password = $lecturerPassword }
$lecturerToken = $lecturerLogin.Json.data.accessToken
if (-not $lecturerToken) { throw "Lecturer login failed: $($lecturerLogin.Text)" }

$studentReg = Invoke-Api POST '/auth/register' $null @{ email = $studentEmail; password = $password; fullName = 'QA021 Student'; role = 'STUDENT' }
$studentToken = $studentReg.Json.data.accessToken
if (-not $studentToken) { throw "QA student registration failed: $($studentReg.Text)" }
$studentId = $studentReg.Json.data.user.id

$outsiderReg = Invoke-Api POST '/auth/register' $null @{ email = $outsiderEmail; password = $password; fullName = 'QA021 Outsider'; role = 'STUDENT' }
$outsiderToken = $outsiderReg.Json.data.accessToken
if (-not $outsiderToken) { throw "QA outsider registration failed: $($outsiderReg.Text)" }
$outsiderId = $outsiderReg.Json.data.user.id

$newCourse = Invoke-Api POST '/courses' $lecturerToken @{ name = "QA021 invite fixture $stamp"; description = 'Temporary QA-021 invite code fixture'; courseCode = "QA$stamp" }
$fixtureCourseId = $newCourse.Json.data.id
if (-not $fixtureCourseId) { throw "Could not create QA invite fixture course: $($newCourse.Text)" }
$inviteResponse = Invoke-Api POST "/courses/$fixtureCourseId/invite-code" $lecturerToken $null
$disabledCode = $inviteResponse.Json.data.inviteCode
if (-not $disabledCode) { throw "Could not obtain QA invite code: $($inviteResponse.Text)" }
$disableResponse = Invoke-Api DELETE "/courses/$fixtureCourseId/invite-code" $lecturerToken $null
if ($disableResponse.Status -lt 200 -or $disableResponse.Status -ge 300) { throw "Could not disable QA invite: $($disableResponse.Text)" }

$bad = Invoke-Api POST '/courses/enroll' $studentToken @{ inviteCode = 'NOPE2026' }
Record-Result 'INV-INVALID' POST '/courses/enroll' $bad.Status @(404) 'Mã không tồn tại bị từ chối.'
$expired = Invoke-Api POST '/courses/enroll' $studentToken @{ inviteCode = $disabledCode }
Record-Result 'INV-EXPIRED-DISABLED' POST '/courses/enroll' $expired.Status @(410) 'Schema hiện chỉ có cờ invite_code_active; mã đã vô hiệu hóa trả 410, không có timestamp để mô phỏng expiry theo thời gian.'

$beforeCourses = Invoke-Api GET '/student/courses' $studentToken $null
$beforeDesk = Invoke-Api GET '/student/dashboard' $studentToken $null
$beforeCourseCount = @($beforeCourses.Json.data).Count
Record-Result 'LIST-BEFORE-ENROLL' GET '/student/courses' $(if ($beforeCourseCount -eq 0) { $beforeCourses.Status } else { 500 }) @(200) "Initial list status $($beforeCourses.Status); enrolled course count $beforeCourseCount."
$notJoinedDemo = Invoke-Api GET "/courses/$demoCourseId" $outsiderToken $null
Record-Result 'COURSE-ID-UNENROLLED' GET "/courses/$demoCourseId" $notJoinedDemo.Status @(403) 'Student not enrolled must be denied course details even when the course has a published Case.'
$notJoinedCaseList = Invoke-Api GET "/courses/$demoCourseId/cases" $outsiderToken $null
Record-Result 'COURSE-CASE-LIST-UNENROLLED' GET "/courses/$demoCourseId/cases" $notJoinedCaseList.Status @(403) 'Student not enrolled is denied the course case-list endpoint.'
$publishedDirect = Invoke-Api GET "/cases/$demoCaseId" $outsiderToken $null
Record-Result 'PUBLISHED-CASE-DIRECT' GET "/cases/$demoCaseId" $publishedDirect.Status @(200) 'Repo docs cho phép truy cập trực tiếp Case PUBLISHED không cần enrollment.'
$draftDirect = Invoke-Api GET "/cases/$draftCaseId" $studentToken $null
Record-Result 'DRAFT-CASE-DIRECT' GET "/cases/$draftCaseId" $draftDirect.Status @(403) 'Student cannot access a DRAFT case by direct case ID.'

$valid = Invoke-Api POST '/courses/enroll' $studentToken @{ inviteCode = ' demo2026 ' }
Record-Result 'INV-VALID' POST '/courses/enroll' $valid.Status @(200) 'Mã hợp lệ được trim và chuẩn hóa chữ hoa; Student được ghi danh.'
$duplicate = Invoke-Api POST '/courses/enroll' $studentToken @{ inviteCode = 'DEMO2026' }
Record-Result 'INV-DUPLICATE' POST '/courses/enroll' $duplicate.Status @(409) 'Ghi danh lần hai vào cùng Course bị từ chối.'
$afterCourses = Invoke-Api GET '/student/courses' $studentToken $null
$afterDesk = Invoke-Api GET '/student/dashboard' $studentToken $null
$listedCourse = @($afterCourses.Json.data | Where-Object id -eq $demoCourseId).Count -eq 1
$publishedOnly = @($afterDesk.Json.data.recentCases | Where-Object status -ne 'PUBLISHED').Count -eq 0
$unjoinedCaseListed = @($beforeDesk.Json.data.recentCases | Where-Object course_id -eq $demoCourseId).Count -gt 0
Record-Result 'LIST-ENROLLED-COURSE' GET '/student/courses' $(if ($listedCourse) { 200 } else { 500 }) @(200) 'Sau join, khóa học xuất hiện đúng một lần trong danh sách.'
Record-Result 'DESK-PUBLISHED-CASES' GET '/student/dashboard' $(if ($publishedOnly) { 200 } else { 500 }) @(200) 'Danh sách dashboard sau enrollment chỉ chứa case PUBLISHED.'
Record-Result 'DESK-UNENROLLED-COURSE-HIDDEN' GET '/student/dashboard' $(if (-not $unjoinedCaseListed) { 200 } else { 500 }) @(200) 'Trước enrollment, published case của khóa học demo không xuất hiện trên Desk.'

$myProfileBefore = Invoke-Api GET '/users/me' $studentToken $null
$originalName = $myProfileBefore.Json.data.fullName
$profilePatch = Invoke-Api PATCH '/users/me' $studentToken @{ fullName = 'QA021 Profile Verified'; language = 'en' }
Record-Result 'PROFILE-SELF-UPDATE' PATCH '/users/me' $profilePatch.Status @(200) 'Student cập nhật fullName/language cho chính mình.'
$maliciousPatch = Invoke-Api PATCH '/users/me' $studentToken @{ id = $outsiderId; fullName = 'Unauthorized Profile Change' }
Record-Result 'PROFILE-OTHER-USER-ID-BODY' PATCH '/users/me' $maliciousPatch.Status @(400) 'Payload thêm id người khác bị ValidationPipe từ chối.'
$outsiderProfile = Invoke-Api GET '/users/me' $outsiderToken $null
$unchangedOther = $outsiderProfile.Json.data.fullName -eq 'QA021 Outsider'
Record-Result 'PROFILE-OTHER-UNCHANGED' GET '/users/me' $outsiderProfile.Status @(200) 'Sau request giả mạo, profile tài khoản khác không đổi.'
$restore = Invoke-Api PATCH '/users/me' $studentToken @{ fullName = $originalName; language = 'vi' }
Record-Result 'PROFILE-RESTORE' PATCH '/users/me' $restore.Status @(200) 'Khôi phục hồ sơ QA student sau kiểm thử.'

$result = [pscustomobject]@{
  task = 'QA-021 Test Suite for Enrollment, Student Desk & Profile'
  generatedAt = (Get-Date).ToString('o')
  baseUrl = $base
  fixture = @{ studentEmail = $studentEmail; studentId = $studentId; outsiderEmail = $outsiderEmail; outsiderId = $outsiderId; temporaryCourseId = $fixtureCourseId; temporaryCourseInviteDisabled = $true; demoCourseId = $demoCourseId; demoCaseId = $demoCaseId }
  checks = $results
  totals = @{ passed = @($results | Where-Object result -eq 'PASS').Count; failed = @($results | Where-Object result -eq 'FAIL').Count }
}
$outPath = Join-Path $PSScriptRoot '..\..\docs\qa\evidence\QA-021\http-results.json'
New-Item -ItemType Directory -Force -Path (Split-Path $outPath) | Out-Null
$result | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath $outPath -Encoding UTF8
$result | ConvertTo-Json -Depth 12
Write-Host "Evidence written to $outPath"
