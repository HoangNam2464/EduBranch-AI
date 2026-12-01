<# Recovery of Nguyen Duc Anh's 2403aaf QA-022 request matrix (2026-11-29).
Reuses repaired QA-021 guard/transport: raw credentials in memory, sanitized copy on disk.
Every write targets exact disposable fixture identities; no demo or API/DB fallback.
#>
[CmdletBinding()]
param([string]$ManifestPath,[string]$ApiBaseUrl,[string]$DatabaseName,[string]$RunId,[switch]$SelfTest,[switch]$DeliberateFailure)
$ErrorActionPreference='Stop'
. "$PSScriptRoot/../qa-021/run-qa021.ps1" -ManifestPath $ManifestPath -ApiBaseUrl $ApiBaseUrl -DatabaseName $DatabaseName -RunId $RunId -SelfTest:$SelfTest -DeliberateFailure:$DeliberateFailure -LibraryOnly
function Assert-Qa022EmptyPage($Response,[string]$Collection) {
  # Assignment inside each branch preserves JSON [] as an array. An if expression
  # on the RHS enumerates the empty array and turns it into $null in PowerShell.
  if($Collection -eq 'users') { $items=$Response.Json.data.users }
  elseif($Collection -eq 'logs') { $items=$Response.Json.data.logs }
  else { throw 'Unexpected empty-page collection' }
  Assert-Qa "empty $Collection page is actual array" ($items -is [array] -and $items.Count -eq 0)
}
function Test-Qa022EmptyPagesOffline {
  $accepted=0;$rejected=0
  foreach($collection in @('users','logs')) {
    $json=('{"data":{"'+$collection+'":[]}}'|ConvertFrom-Json)
    Assert-Qa022EmptyPage @{Json=$json} $collection
    $accepted++
    foreach($payload in @('{"data":{}}',('{"data":{"'+$collection+'":null}}'),('{"data":{"'+$collection+'":{}}}'),('{"data":{"'+$collection+'":[{"id":"unexpected"}]}}'))) {
      $failed=$false
      try { Assert-Qa022EmptyPage @{Json=($payload|ConvertFrom-Json)} $collection } catch { $failed=$true }
      Assert-Qa "empty $collection rejects missing/null/wrong/nonempty shape" $failed
      $rejected++
    }
  }
  return @{parsedEmptyArraysAccepted=$accepted;missingNullWrongNonemptyRejected=$rejected;networkRequests=0;databaseMutations=0}
}
if($SelfTest){try{$s=Test-QaHarnessOffline;$s['emptyPageRegression']=Test-Qa022EmptyPagesOffline;if($DeliberateFailure){Assert-QaStatus deliberate-exit @{Status=200} 403};$s|ConvertTo-Json -Depth 10;exit 0}catch{Write-Error 'QA022 offline self-test failed';exit 1}}
$m=$null;$admin=$null;$snapshot=$null;$settings=$null;$passed=$false;$failure='';$since=[DateTimeOffset]::UtcNow.ToString('o')
$taskName=if($DeliberateFailure){'QA022-deliberate'}else{'QA022'}
try {
  $m=Read-QaManifest $ManifestPath $ApiBaseUrl $DatabaseName $RunId
  Assert-QaFreshEvidence $m $taskName
  Start-QaRun $m $ApiBaseUrl
  $admin=Connect-QaAccount $m admin
  $lecturer=Connect-QaAccount $m lecturer
  $student=Connect-QaAccount $m student
  $target=$m.accounts.student.id
  # Snapshot before even forbidden writes: a broken guard must not leave fixture state changed.
  $r=Invoke-QaApi baseline-users GET '/admin/users?role=STUDENT&page=1&size=100' $admin;Assert-QaStatus baseline-users $r 200
  $snapshot=@($r.Json.data.users|Where-Object id -eq $target)[0]
  Assert-QaObject 'fixture snapshot' $snapshot
  Assert-Qa 'fixture starts active student' ($snapshot.role -eq 'STUDENT' -and $snapshot.status -eq 'ACTIVE')
  $r=Invoke-QaApi settings-before GET '/admin/settings' $admin;Assert-QaStatus settings-before $r 200;$settings=$r.Json.data
  $routes=@(
    @{n='overview';m='GET';p='/admin/overview'},
    @{n='users';m='GET';p='/admin/users?page=1&size=5'},
    @{n='lock';m='PATCH';p="/admin/users/$target/status";b=@{status='LOCKED'}},
    @{n='role';m='PATCH';p="/admin/users/$target/role";b=@{role='LECTURER'}},
    @{n='courses';m='GET';p='/admin/courses?page=1&size=5'},
    @{n='cases';m='GET';p='/admin/cases?page=1&size=5'},
    @{n='ai-service';m='GET';p='/admin/ai-service'},
    @{n='logs';m='GET';p='/admin/logs?page=1&size=5'},
    @{n='settings';m='GET';p='/admin/settings'},
    @{n='settings-write';m='PUT';p='/admin/settings';b=@{platformName="QA forbidden $RunId"}}
  )
  foreach($actor in @(@{role='lecturer';token=$lecturer},@{role='student';token=$student})){
    foreach($route in $routes){$r=Invoke-QaApi "rbac-$($actor.role)-$($route.n)" $route.m $route.p $actor.token $route.b;Assert-QaStatus "rbac-$($actor.role)-$($route.n)" $r 403}
  }
  foreach($path in @('/admin/users?role=STUDENT&status=ACTIVE&page=1&size=5','/admin/courses?status=ACTIVE&page=1&size=5','/admin/cases?status=PUBLISHED&page=1&size=5','/admin/logs?timeRange=7d&order=newest&page=1&size=5')){
    $r=Invoke-QaApi valid-filter GET $path $admin;Assert-QaStatus valid-filter $r 200;Assert-QaObject filter-data $r.Json.data
    $text=$r.Json.data|ConvertTo-Json -Depth 20
    Assert-Qa 'read models exclude detailed student work' ($text -notmatch '"(reasoning_text|reasoningText|reflection_text|student_analysis|proposed_solution|consequence|node_content)"\s*:')
  }
  foreach($path in @('/admin/users?page=999999&size=5','/admin/logs?page=999999&size=5')){$r=Invoke-QaApi empty-page GET $path $admin;Assert-QaStatus empty-page $r 200;Assert-QaObject empty-data $r.Json.data;if($path -like '/admin/users*'){Assert-Qa022EmptyPage $r users}else{Assert-Qa022EmptyPage $r logs}}
  $r=Invoke-QaApi invalid-filter GET '/admin/users?role=ROOT' $admin;Assert-QaStatus invalid-filter $r 400
  $r=Invoke-QaApi lock PATCH "/admin/users/$target/status" $admin @{status='LOCKED'};Assert-QaStatus lock $r 200
  $r=Invoke-QaApi locked-login POST '/auth/login' '' @{email=$m.accounts.student.email;password=(Get-QaEnv 'QA_STUDENT_PASSWORD')};Assert-QaStatus locked-login $r 401
  $r=Invoke-QaApi locked-issued-token GET '/users/me' $student;Assert-QaStatus locked-issued-token $r 401
  $r=Invoke-QaApi unlock PATCH "/admin/users/$target/status" $admin @{status='ACTIVE'};Assert-QaStatus unlock $r 200
  $student=Connect-QaAccount $m student
  $r=Invoke-QaApi role-change PATCH "/admin/users/$target/role" $admin @{role='LECTURER'};Assert-QaStatus role-change $r 200
  $r=Invoke-QaApi changed-role-admin GET '/admin/overview' $student;Assert-QaStatus changed-role-admin $r 403
  $r=Invoke-QaApi restore-student PATCH "/admin/users/$target/role" $admin @{role='STUDENT'};Assert-QaStatus restore-student $r 200
  $student=Connect-QaAccount $m student
  $r=Invoke-QaApi audit GET '/admin/logs?eventType=USER_LOCKED,USER_UNLOCKED,USER_ROLE_CHANGED&timeRange=today&page=1&size=100' $admin;Assert-QaStatus audit $r 200
  Assert-Qa 'audit list array' ($r.Json.data.logs -is [array])
  $audit=@(Invoke-QaDb $m audit @{targetId=$target;actorId=$m.accounts.admin.id;since=$since})
  foreach($type in @('USER_LOCKED','USER_UNLOCKED','USER_ROLE_CHANGED')){Assert-Qa "audit $type for fixture" (@($audit|Where-Object event_type -eq $type).Count -gt 0)}
  foreach($field in @('attemptId','reasoningId')){Assert-Qa "seeded $field required" ([guid]::TryParse([string]$m.fixture.$field,[ref]([guid]::Empty)))}
  foreach($path in @("/branching-attempts/$($m.fixture.attemptId)","/branching-attempts/$($m.fixture.attemptId)/reasonings","/reasoning/$($m.fixture.reasoningId)")){$r=Invoke-QaApi admin-direct-student-work GET $path $admin;Assert-QaStatus admin-direct-student-work $r 403}
  # Actual route: BranchingAttemptController.getAttemptsByCase. Service resolves a STUDENT
  # identity before its own-scoped SQL, so Admin is403 (not200/empty). No fabricated review route.
  $attemptsPath="/cases/$($m.fixture.publishedCaseId)/attempts"
  $r=Invoke-QaApi student-own-attempt-list GET $attemptsPath $student;Assert-QaStatus student-own-attempt-list $r 200
  Assert-Qa 'student attempt list is actual array' ($r.Json.data -is [array])
  Assert-Qa 'exact seeded student attempt exists' (@($r.Json.data|Where-Object id -eq $m.fixture.attemptId).Count -eq 1)
  $outsider=Connect-QaAccount $m outsider
  $r=Invoke-QaApi outsider-own-attempt-list GET $attemptsPath $outsider;Assert-QaStatus outsider-own-attempt-list $r 200
  Assert-Qa 'outsider own-scoped attempt list is empty array' ($r.Json.data -is [array] -and $r.Json.data.Count -eq 0)
  $r=Invoke-QaApi admin-student-attempt-list GET $attemptsPath $admin;Assert-QaStatus admin-student-attempt-list $r 403
  Assert-QaObject 'admin denial response' $r.Json
  Assert-Qa 'admin denial has no data payload' (-not $r.Json.PSObject.Properties['data'])
  Assert-Qa 'admin denial leaks no seeded attempt ID' (($r.Json|ConvertTo-Json -Depth 10) -notmatch [regex]::Escape([string]$m.fixture.attemptId))
  foreach($actor in @(@{role='admin';token=$admin;expected=200},@{role='lecturer';token=$lecturer;expected=200},@{role='student';token=$student;expected=403})){$r=Invoke-QaApi "shared-rubric-$($actor.role)" GET "/evaluation/rubrics?caseId=$($m.fixture.publishedCaseId)" $actor.token;Assert-QaStatus shared-rubric $r $actor.expected}
  if($DeliberateFailure){Assert-QaStatus deliberate-wrong-oracle @{Status=200} 403}
  $passed=$true
} catch {$passed=$false;$failure='QA022 assertion or infrastructure failed; inspect named checks'}
finally {
  if($m -and $admin -and $snapshot){
    try {
      $r=Invoke-QaApi finally-unlock PATCH "/admin/users/$($m.accounts.student.id)/status" $admin @{status=$snapshot.status};Assert-QaStatus finally-unlock $r 200
      $r=Invoke-QaApi finally-role PATCH "/admin/users/$($m.accounts.student.id)/role" $admin @{role=$snapshot.role};Assert-QaStatus finally-role $r 200
      $token=Connect-QaAccount $m student
      $r=Invoke-QaApi restored-profile GET '/users/me' $token;Assert-QaStatus restored-profile $r 200;Assert-Qa 'exact fixture identity restored' ($r.Json.data.id -eq $m.accounts.student.id -and $r.Json.data.role -eq $snapshot.role)
    }catch{$passed=$false;$failure='Fixture role/status restoration failed'}
  }
  if($m -and $admin -and $settings){
    try{$r=Invoke-QaApi settings-after GET '/admin/settings' $admin;Assert-QaStatus settings-after $r 200
      if(($r.Json.data|ConvertTo-Json -Depth 10 -Compress) -cne ($settings|ConvertTo-Json -Depth 10 -Compress)){
        $r=Invoke-QaApi settings-restore PUT '/admin/settings' $admin @{platformName=$settings.platformName;supportEmail=$settings.supportEmail;operatorUnit=$settings.operatorUnit;loginNotice=$settings.loginNotice;aiPolicyNote=$settings.aiPolicyNote};Assert-QaStatus settings-restore $r 200
      }
    }catch{$passed=$false;$failure='Settings restoration failed'}
  }
  if($m){try{Save-QaResult $m $taskName $passed $failure}catch{$passed=$false}}
}
if(-not $passed){Write-Error 'QA022 failed; inspect sanitized evidence; no gate or QA task is approved';exit 1}
Write-Output 'QA022 API assertions completed; browser acceptance remains separate.'
