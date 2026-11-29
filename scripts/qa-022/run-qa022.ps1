$ErrorActionPreference = 'Stop'
$base = 'http://localhost:8080/api/v1'
$stamp = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$qaEmail = "qa022.$stamp@edubranch.test"
$qaPassword = 'Qa022-Temporary-Only!'
$records = [System.Collections.Generic.List[object]]::new()

function Invoke-Api([string]$Name, [string]$Method, [string]$Path, [string]$Token, $Body = $null) {
  $headers = @{}
  if ($Token) { $headers.Authorization = "Bearer $Token" }
  $args = @{ Uri = "$base/$Path"; Method = $Method; Headers = $headers; ContentType = 'application/json'; UseBasicParsing = $true }
  if ($null -ne $Body) { $args.Body = ($Body | ConvertTo-Json -Depth 12 -Compress) }
  try {
    $res = Invoke-WebRequest @args
    $bodyText = [string]$res.Content
    $code = [int]$res.StatusCode
  } catch {
    $code = 0
    $bodyText = ''
    if ($_.Exception.Response) {
      $code = [int]$_.Exception.Response.StatusCode
      try { $reader = [IO.StreamReader]::new($_.Exception.Response.GetResponseStream()); $bodyText = $reader.ReadToEnd(); $reader.Dispose() } catch {}
    } else { $bodyText = $_.Exception.Message }
  }
  # Keep response evidence useful without persisting bearer credentials.
  $bodyText = $bodyText -replace '"(accessToken|refreshToken|token)"\s*:\s*"[^"]*"', '"$1":"[REDACTED]"'
  $rec = [ordered]@{ name = $Name; method = $Method; path = "/api/v1/$Path"; status = $code; body = $bodyText }
  $records.Add($rec)
  try { return ($bodyText | ConvertFrom-Json) } catch { return $null }
}

function Login([string]$Email, [string]$Password) {
  $result = Invoke-Api "login:$Email" 'POST' 'auth/login' '' @{ email = $Email; password = $Password }
  if ($result -and $result.data.accessToken) { return $result.data.accessToken }
  return $null
}

$admin = Login 'admin.demo@edubranch.test' 'Demo@123456'
$lecturer = Login 'lecturer.demo@edubranch.test' 'Demo@123456'
$student = Login 'student.demo@edubranch.test' 'Demo@123456'
if (-not $admin -or -not $lecturer -or -not $student) { throw 'Demo login failed; see evidence for login response.' }

# Every Admin controller route is requested directly using both non-admin roles.
$target = '10000000-0000-4000-8000-000000000001'
$routes = @(
  @{ n='overview'; m='GET'; p='admin/overview' },
  @{ n='users-list'; m='GET'; p='admin/users?page=1&size=5' },
  @{ n='user-status'; m='PATCH'; p="admin/users/$target/status"; b=@{status='LOCKED'} },
  @{ n='user-role'; m='PATCH'; p="admin/users/$target/role"; b=@{role='STUDENT'} },
  @{ n='courses'; m='GET'; p='admin/courses?page=1&size=5' },
  @{ n='cases'; m='GET'; p='admin/cases?page=1&size=5' },
  @{ n='ai-service'; m='GET'; p='admin/ai-service' },
  @{ n='logs'; m='GET'; p='admin/logs?page=1&size=5' },
  @{ n='settings-get'; m='GET'; p='admin/settings' },
  @{ n='settings-put'; m='PUT'; p='admin/settings'; b=@{platformName='QA unauthorized probe'} }
)
foreach ($who in @(@{role='LECTURER'; token=$lecturer}, @{role='STUDENT'; token=$student})) {
  foreach ($r in $routes) {
    Invoke-Api "rbac:$($who.role):$($r.n)" $r.m $r.p $who.token $r.b | Out-Null
  }
}

# Admin list read models: valid filters, out-of-range page (empty), invalid filter.
$adminUsers = Invoke-Api 'admin-users-page-filter' 'GET' 'admin/users?role=STUDENT&status=ACTIVE&page=1&size=5' $admin
Invoke-Api 'admin-users-empty-page' 'GET' 'admin/users?page=999999&size=5' $admin | Out-Null
Invoke-Api 'admin-users-invalid-filter' 'GET' 'admin/users?role=ROOT' $admin | Out-Null
Invoke-Api 'admin-courses-page-filter' 'GET' 'admin/courses?status=ACTIVE&page=1&size=5' $admin | Out-Null
$caseList = Invoke-Api 'admin-cases-page-filter' 'GET' 'admin/cases?status=PUBLISHED&page=1&size=5' $admin
Invoke-Api 'admin-logs-page-filter' 'GET' 'admin/logs?timeRange=7d&order=newest&page=1&size=5' $admin | Out-Null
Invoke-Api 'admin-logs-empty-page' 'GET' 'admin/logs?page=999999&size=5' $admin | Out-Null

# Create an isolated QA student, then exercise lock/unlock and role changes through Admin APIs.
$created = Invoke-Api 'qa-user-register' 'POST' 'auth/register' '' @{email=$qaEmail; password=$qaPassword; fullName='QA-022 Temporary User'; role='STUDENT'}
$qaId = $created.data.user.id
if (-not $qaId) { throw "Could not create isolated QA account: $qaEmail" }
$qaToken = $created.data.accessToken
Invoke-Api 'qa-user-lock' 'PATCH' "admin/users/$qaId/status" $admin @{status='LOCKED'} | Out-Null
Invoke-Api 'qa-user-login-while-locked' 'POST' 'auth/login' '' @{email=$qaEmail;password=$qaPassword} | Out-Null
Invoke-Api 'qa-user-unlock' 'PATCH' "admin/users/$qaId/status" $admin @{status='ACTIVE'} | Out-Null
$qaToken = Login $qaEmail $qaPassword
Invoke-Api 'qa-user-role-to-lecturer' 'PATCH' "admin/users/$qaId/role" $admin @{role='LECTURER'} | Out-Null
Invoke-Api 'qa-token-role-isolation-after-change' 'GET' 'admin/overview' $qaToken | Out-Null
$qaToken = Login $qaEmail $qaPassword
Invoke-Api 'qa-user-role-restore-student' 'PATCH' "admin/users/$qaId/role" $admin @{role='STUDENT'} | Out-Null
Invoke-Api 'qa-user-audit-events' 'GET' 'admin/logs?eventType=USER_LOCKED,USER_UNLOCKED,USER_ROLE_CHANGED&timeRange=today&page=1&size=100' $admin | Out-Null

# Admin must not read detailed student attempt or reasoning data, including direct-ID paths.
$attemptId = '60000000-0000-4000-8000-000000000001'
Invoke-Api 'admin-direct-attempt-detail' 'GET' "branching-attempts/$attemptId" $admin | Out-Null
Invoke-Api 'admin-direct-attempt-reasonings' 'GET' "branching-attempts/$attemptId/reasonings" $admin | Out-Null
Invoke-Api 'admin-direct-reasoning-id' 'GET' 'reasoning/60000000-0000-4000-8000-000000000001' $admin | Out-Null
$publishedCase = $null
if ($caseList -and $caseList.data.cases.Count -gt 0) { $publishedCase = $caseList.data.cases[0].id }
if ($publishedCase) {
  Invoke-Api 'admin-direct-journey-review' 'GET' "cases/$publishedCase/branching-attempts/$attemptId/review" $admin | Out-Null
}

# Verify Admin read models do not reveal detailed submissions/reasonings/reflections or node/option content.
$usersText = ($records | Where-Object name -eq 'admin-users-page-filter' | Select-Object -First 1).body
$casesText = ($records | Where-Object name -eq 'admin-cases-page-filter' | Select-Object -First 1).body
$privacy = [ordered]@{
  userListHasReasoningText = $usersText -match 'reasoning_text'
  userListHasReflection = $usersText -match 'reflection(_text|Status|status)'
  caseListHasNodeContent = $casesText -match 'nodeContent|node_content|options|consequence'
  caseListHasOnlyNodeCountIndicator = $casesText -match 'nodesCount'
}

# Restore isolated account to the baseline Student/ACTIVE state before evidence is written.
Invoke-Api 'qa-user-final-unlock' 'PATCH' "admin/users/$qaId/status" $admin @{status='ACTIVE'} | Out-Null
Invoke-Api 'qa-user-final-student-role' 'PATCH' "admin/users/$qaId/role" $admin @{role='STUDENT'} | Out-Null

$summary = [ordered]@{
  task = 'QA-022 Test Suite for Admin Portal & Role Isolation'
  generatedAtUtc = [DateTimeOffset]::UtcNow.ToString('o')
  environment = @{ api = $base; frontend = 'http://localhost:5173'; stack = 'Docker Compose local' }
  qaUserEmail = $qaEmail
  qaUserId = $qaId
  privacyChecks = $privacy
  requests = $records
}
$out = Join-Path $PSScriptRoot '../../docs/qa/evidence/QA-022'
New-Item -ItemType Directory -Force -Path $out | Out-Null
$summary | ConvertTo-Json -Depth 20 | Set-Content -Encoding utf8 (Join-Path $out 'http-evidence.json')
Write-Output "Wrote $(Join-Path $out 'http-evidence.json') with $($records.Count) requests; QA user $qaId restored active/student."
