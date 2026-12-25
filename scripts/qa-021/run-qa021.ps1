<#
Enrollment and profile checks with per-run evidence.
PowerShell 7 + Node + backend pg dependency; explicit isolated fixture only.
Dot-source -LibraryOnly to reuse guard/transport/assertions in QA-022 and cleanup.
#>
[CmdletBinding()]
param(
  [string]$ManifestPath, [string]$ApiBaseUrl, [string]$DatabaseName, [string]$RunId,
  [switch]$LibraryOnly, [switch]$SelfTest, [switch]$DeliberateFailure
)
$ErrorActionPreference = 'Stop'
$script:QaRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$script:QaChecks = [System.Collections.Generic.List[object]]::new()
$script:QaRequests = [System.Collections.Generic.List[object]]::new()

function Assert-Qa([string]$Name, [bool]$Condition) {
  $script:QaChecks.Add([pscustomobject]@{ name=$Name; passed=$Condition })
  if (-not $Condition) { throw "Assertion failed: $Name" }
}
function Get-QaEnv([string]$Name) {
  $value = [Environment]::GetEnvironmentVariable($Name)
  if ([string]::IsNullOrWhiteSpace($value)) { throw "Required environment variable: $Name" }
  return $value
}
function Get-QaCourseCode([string]$Run) {
  $digest=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($Run)))
  return "QA021-$($digest.Substring(0,12))" # Existing CreateCourseDto max length 20.
}
function Protect-QaEvidence($Value) {
  if ($null -eq $Value) { return $null }
  if ($Value -is [string] -or $Value -is [ValueType]) { return $Value }
  if ($Value -is [System.Collections.IDictionary]) { $keys = @($Value.Keys) }
  elseif ($Value -is [array]) { return ,@($Value | ForEach-Object { Protect-QaEvidence $_ }) }
  else { $keys = @($Value.PSObject.Properties.Name) }
  $copy = [ordered]@{}
  foreach ($key in $keys) {
    if ($key -match '(?i)token|password|authorization|secret') { $copy[$key]='[REDACTED]' }
    else { $copy[$key] = Protect-QaEvidence $Value.$key }
  }
  return $copy
}
function Read-QaManifest([string]$Path, [string]$Api, [string]$Db, [string]$Run) {
  # This guard performs no network or database calls, including on malformed input.
  if (-not $Path -or -not (Test-Path -LiteralPath $Path -PathType Leaf)) { throw 'Missing run manifest' }
  $m = Get-Content -LiteralPath $Path -Raw | ConvertFrom-Json
  Test-QaManifest $m $Api $Db $Run
  return $m
}
function Test-QaManifest($M, [string]$Api, [string]$Db, [string]$Run) {
  if ($M.schemaVersion -ne 1 -or $M.isolated -ne $true -or $M.template -eq $true) { throw 'Manifest is not a seeded isolated run' }
  if (-not $Run -or $Run -notmatch '^[A-Za-z0-9_-]{6,80}$' -or $M.runId -cne $Run) { throw 'Run identity mismatch' }
  if (-not $Db -or $Db -notmatch '^rcv03_[a-z0-9_]{6,80}$' -or $M.databaseName -cne $Db) { throw 'Database target mismatch' }
  if (-not $Api -or $M.apiBaseUrl -cne $Api -or $Api -notmatch '^http://(127\.0\.0\.1|localhost):[0-9]+/api/v1$') { throw 'Explicit local API target mismatch' }
  if (-not $M.frontendBaseUrl -or $M.frontendBaseUrl -notmatch '^http://(127\.0\.0\.1|localhost):[0-9]+$') { throw 'Frontend target missing' }
  if ($M.fixture.courseCode -cne "RCV03-$Run") { throw 'Sentinel course marker mismatch' }
  foreach ($field in @('courseId','publishedCaseId','draftCaseId')) {
    $parsed = [guid]::Empty
    if (-not [guid]::TryParse([string]$M.fixture.$field,[ref]$parsed) -or $parsed -eq [guid]::Empty) { throw "Invalid fixture $field" }
  }
  $seen = [System.Collections.Generic.HashSet[string]]::new()
  foreach ($role in @('admin','lecturer','student','outsider','foreignLecturer')) {
    $account = $M.accounts.$role
    $parsed = [guid]::Empty
    if (-not [guid]::TryParse([string]$account.id,[ref]$parsed) -or -not $seen.Add([string]$account.id)) { throw "Invalid account identity: $role" }
    if ($account.email -notmatch '@[A-Za-z0-9.-]*edubranch\.test$' -or $account.email -match '(?i)\.demo@') { throw "Invalid disposable account: $role" }
  }
}
function Invoke-QaDb($Manifest, [string]$Action, $ArgsObject=@{}) {
  # SQL is fixed below. Credentials stay in environment/stdin, never command text or artifacts.
  foreach ($name in @('QA_DB_HOST','QA_DB_PORT','QA_DB_USER','QA_DB_PASSWORD')) { $null=Get-QaEnv $name }
  $js = @'
const fs=require('node:fs'), path=require('node:path');
const {Client}=require(path.join(process.cwd(),'backend/node_modules/pg'));
const p=JSON.parse(fs.readFileSync(0,'utf8'));
const c=new Client({host:process.env.QA_DB_HOST,port:Number(process.env.QA_DB_PORT),user:process.env.QA_DB_USER,password:process.env.QA_DB_PASSWORD,database:p.db});
(async()=>{await c.connect(); const d=await c.query('SELECT current_database() AS name'); if(d.rows[0].name!==p.db||!/^rcv03_[a-z0-9_]+$/.test(p.db))throw Error('DB guard');
const sentinel=await c.query('SELECT id,course_code FROM courses WHERE id=$1',[p.course]); if(sentinel.rows[0]?.course_code!==p.code)throw Error('DB sentinel');
let r;
if(p.action==='preflight')r={databaseName:d.rows[0].name,course:sentinel.rows[0]};
else if(p.action==='enrollment')r=(await c.query('SELECT id FROM course_enrollments WHERE course_id=$1 AND student_id=$2',[p.course,p.args.studentId])).rows;
else if(p.action==='createdCourses')r=(await c.query('SELECT id FROM courses WHERE lecturer_id=$1 AND course_code=$2',[p.args.lecturerId,p.args.createdCourseCode])).rows;
else if(p.action==='audit')r=(await c.query('SELECT event_type FROM audit_events WHERE target_id=$1 AND actor_id=$2 AND created_at >= $3',[p.args.targetId,p.args.actorId,p.args.since])).rows;
else if(p.action==='cleanup') { await c.query('BEGIN');
 for(const id of p.args.enrollmentIds||[]) await c.query('DELETE FROM course_enrollments WHERE id=$1 AND course_id=$2 AND student_id=$3',[id,p.course,p.args.studentId]);
 for(const id of p.args.courseIds||[]) {if(id===p.course)throw Error('Cannot delete sentinel'); await c.query('DELETE FROM courses WHERE id=$1 AND lecturer_id=$2 AND course_code=$3',[id,p.args.lecturerId,p.args.createdCourseCode]);}
 await c.query('COMMIT'); r={cleanup:true};
} else throw Error('Unknown QA DB action');
console.log(JSON.stringify(r)); await c.end();})().catch(async()=>{await c.end().catch(()=>{});console.error('QA database action failed');process.exitCode=1;});
'@
  $payload = @{db=$Manifest.databaseName;course=$Manifest.fixture.courseId;code=$Manifest.fixture.courseCode;action=$Action;args=$ArgsObject} | ConvertTo-Json -Depth 10 -Compress
  Push-Location $script:QaRoot
  try {
    $output = $payload | & node -e $js
    if ($LASTEXITCODE -ne 0) { throw 'QA database action failed; no secrets logged' }
    return ($output | ConvertFrom-Json)
  } finally { Pop-Location }
}
function Invoke-QaApi([string]$Name,[string]$Method,[string]$Path,[string]$Token,$Body=$null) {
  if ($Path -notmatch '^/[a-zA-Z0-9/?=&,_-]+$') { throw 'Unexpected API path' }
  $headers=@{}; if ($Token) {$headers.Authorization="Bearer $Token"}
  $request=@{Uri="$script:QaBase$Path";Method=$Method;Headers=$headers;ContentType='application/json';SkipHttpErrorCheck=$true;TimeoutSec=30}
  if ($null -ne $Body) {$request.Body=$Body|ConvertTo-Json -Depth 12 -Compress}
  $code=0; $json=$null
  try {
    $response=Invoke-WebRequest @request
    $code=[int]$response.StatusCode
    try {$json=$response.Content|ConvertFrom-Json} catch {}
  } catch { $code=0 } # Do not print request/body/headers/credentials on connection errors.
  $script:QaRequests.Add([pscustomobject]@{name=$Name;method=$Method;path=$Path;status=$code;response=(Protect-QaEvidence $json)})
  return @{Status=$code;Json=$json}
}
function Assert-QaStatus([string]$Name,$Response,[int]$Expected) { Assert-Qa "$Name status $Expected" ($Response.Status -eq $Expected) }
function Assert-QaObject([string]$Name,$Value) { Assert-Qa "$Name object" ($null -ne $Value -and $Value -isnot [string] -and $Value -isnot [array]) }
function Connect-QaAccount($Manifest,[string]$Role) {
  $key=($Role -creplace '([a-z])([A-Z])','$1_$2').ToUpperInvariant()
  $password=Get-QaEnv "QA_${key}_PASSWORD"
  if ($Role -eq 'admin') {
    $r=Invoke-QaApi "login-$Role" POST '/auth/admin/login' '' @{username='admin';password=$password}
  } else {
    $r=Invoke-QaApi "login-$Role" POST '/auth/login' '' @{email=$Manifest.accounts.$Role.email;password=$password}
  }
  Assert-QaStatus "login-$Role" $r 200
  Assert-Qa "login-$Role identity" ($r.Json.data.user.id -eq $Manifest.accounts.$Role.id)
  Assert-Qa "login-$Role token usable" ($r.Json.data.accessToken -is [string] -and $r.Json.data.accessToken -match '^[^.]+\.[^.]+\.[^.]+$')
  return $r.Json.data.accessToken
}
function Start-QaRun($Manifest,[string]$Api) {
  $script:QaBase=$Api
  $d=Invoke-QaDb $Manifest preflight
  Assert-Qa 'DB sentinel exact target' ($d.databaseName -ceq $Manifest.databaseName -and $d.course.id -eq $Manifest.fixture.courseId)
  $r=Invoke-QaApi preflight GET "/courses/$($Manifest.fixture.courseId)" (Get-QaEnv 'QA_PREFLIGHT_TOKEN')
  Assert-QaStatus preflight $r 200
  Assert-Qa 'API sentinel exact DB marker' ($r.Json.data.id -eq $Manifest.fixture.courseId -and $r.Json.data.course_code -ceq $Manifest.fixture.courseCode)
}
function Save-QaResult($Manifest,[string]$Task,[bool]$Completed,[string]$Failure='') {
  $dir=Join-Path $script:QaRoot "docs/qa/evidence/recovery-enrollment/$($Manifest.runId)"
  New-Item -ItemType Directory -Force -Path $dir|Out-Null
  $target=Join-Path $dir "$Task-results.json"
  if (Test-Path -LiteralPath $target) {throw 'Evidence exists; use a fresh run directory rather than overwrite'}
  $result=@{task=$Task;runId=$Manifest.runId;generatedAtUtc=[DateTimeOffset]::UtcNow.ToString('o');head=(& git -C $script:QaRoot rev-parse HEAD);completed=$Completed;failure=$Failure;checks=@($script:QaChecks.ToArray());requests=@($script:QaRequests.ToArray());limits=@('API proof only; UI needs separate browser evidence','Disabled invite is not time expiry','QGs and whole QA tasks are not approved by this runner')}
  $result|ConvertTo-Json -Depth 30|Set-Content -LiteralPath $target -Encoding utf8
  Write-Output "Sanitized evidence: $target"
}
function Assert-QaFreshEvidence($Manifest,[string]$Task) {
  $target=Join-Path $script:QaRoot "docs/qa/evidence/recovery-enrollment/$($Manifest.runId)/$Task-results.json"
  if(Test-Path -LiteralPath $target){throw 'Result already exists; use fresh run identity before any mutation'}
}
function Save-QaCleanup($Manifest,$State) {
  $dir=Join-Path $script:QaRoot "docs/qa/evidence/recovery-enrollment/$($Manifest.runId)"
  New-Item -ItemType Directory -Force -Path $dir|Out-Null
  # Recovery-only state; exact IDs/profile snapshots, never passwords or tokens.
  @{runId=$Manifest.runId;studentId=$State.studentId;lecturerId=$State.lecturerId;enrollmentIds=$State.enrollmentIds;courseIds=$State.courseIds;createdCourseCode=$State.createdCourseCode;profileSnapshot=$State.profileSnapshot}|ConvertTo-Json -Depth 12|Set-Content -LiteralPath (Join-Path $dir 'QA021-cleanup.json') -Encoding utf8
}
function Test-QaHarnessOffline {
  $m=[pscustomobject]@{schemaVersion=1;isolated=$true;runId='offline-guard';apiBaseUrl='http://127.0.0.1:18999/api/v1';frontendBaseUrl='http://127.0.0.1:15999';databaseName='rcv03_offline_guard';fixture=@{courseId=[guid]::NewGuid().ToString();courseCode='RCV03-offline-guard';publishedCaseId=[guid]::NewGuid().ToString();draftCaseId=[guid]::NewGuid().ToString()};accounts=@{}}
  foreach($role in @('admin','lecturer','student','outsider','foreignLecturer')){$m.accounts[$role]=@{id=[guid]::NewGuid().ToString();email="$role.offline@isolated.edubranch.test"}}
  $mutations=0
  $stub={param($method) if($method -in @('POST','PUT','PATCH','DELETE')){$script:OfflineMutations++};return @{Status=200}}
  $script:OfflineMutations=0
  $tests=@(
    @{name='missing manifest';run={Read-QaManifest '' $m.apiBaseUrl $m.databaseName $m.runId}},
    @{name='API mismatch';run={Test-QaManifest $m 'http://127.0.0.1:18998/api/v1' $m.databaseName $m.runId; & $stub POST}},
    @{name='DB mismatch';run={Test-QaManifest $m $m.apiBaseUrl 'rcv03_wrong_target' $m.runId; & $stub PATCH}},
    @{name='different run';run={Test-QaManifest $m $m.apiBaseUrl $m.databaseName 'other-run'; & $stub DELETE}}
  )
  foreach($case in $tests){$rejected=$false;try{& $case.run|Out-Null}catch{$rejected=$true};Assert-Qa "$($case.name) rejected" $rejected}
  Assert-Qa 'guard stub zero mutation requests' ($script:OfflineMutations -eq 0)
  Test-QaManifest $m $m.apiBaseUrl $m.databaseName $m.runId
  $raw=@{data=@{accessToken='header.payload.signature';password='offline-only';nested=@{refreshToken='secret'}}}
  $safe=Protect-QaEvidence $raw
  Assert-Qa 'raw token remains usable' ($raw.data.accessToken -eq 'header.payload.signature')
  Assert-Qa 'sanitized copy has no token or password' (($safe|ConvertTo-Json -Depth 10) -notmatch 'header.payload.signature|offline-only|"secret"')
  Assert-QaStatus positive @{Status=200} 200
  foreach($bad in @(@{Status=0},@{Status=500})){ $failed=$false;try{Assert-QaStatus deliberate $bad 200}catch{$failed=$true};Assert-Qa 'wrong status detected' $failed }
  $failed=$false;try{Assert-QaObject deliberate-null $null}catch{$failed=$true};Assert-Qa 'null payload detected' $failed
  $other=@{fullName='changed'};$failed=$false;try{Assert-Qa 'other profile unchanged' ($other.fullName -eq 'original')}catch{$failed=$true};Assert-Qa 'wrong profile detected' $failed
  # Deliberately failing assertions above are expected tests, not a successful live run.
  return @{mode='offline-self-test';guardMutations=$script:OfflineMutations;negativeCases=4;positiveAssertions=$true;deliberateStatusShapeContentFailuresDetected=$true;liveApi='NOT VERIFIED'}
}
if ($LibraryOnly) { return }
if ($SelfTest) {
  try {$summary=Test-QaHarnessOffline; if($DeliberateFailure){Assert-QaStatus deliberate-exit @{Status=200} 403}; $summary|ConvertTo-Json -Depth 10; exit 0}
  catch {Write-Error 'Offline QA harness self-test failed';exit 1}
}

$manifest=$null; $passed=$false; $failure=''; $studentToken=$null; $profile=$null;$joinAttempted=$false
$taskName=if($DeliberateFailure){'QA021-deliberate'}else{'QA021'}
$cleanup=@{studentId='';enrollmentIds=@();courseIds=@();lecturerId='';createdCourseCode='';profileSnapshot=$null}
try {
  $manifest=Read-QaManifest $ManifestPath $ApiBaseUrl $DatabaseName $RunId
  Assert-QaFreshEvidence $manifest $taskName
  Start-QaRun $manifest $ApiBaseUrl
  $lecturer=Connect-QaAccount $manifest lecturer
  $studentToken=Connect-QaAccount $manifest student
  $outsider=Connect-QaAccount $manifest outsider
  $course=$manifest.fixture.courseId; $sid=$manifest.accounts.student.id
  $cleanup.studentId=$sid; $cleanup.lecturerId=$manifest.accounts.lecturer.id
  $initial=@(Invoke-QaDb $manifest enrollment @{studentId=$sid})
  Assert-Qa 'student starts unjoined' ($initial.Count -eq 0)
  $r=Invoke-QaApi invalid-invite POST '/courses/enroll' $studentToken @{inviteCode="INVALID-$RunId"};Assert-QaStatus invalid-invite $r 404
  $cleanup.createdCourseCode=Get-QaCourseCode $RunId
  $r=Invoke-QaApi create-disabled-fixture POST '/courses' $lecturer @{name="QA021 $RunId";description='Disposable recovery fixture';courseCode=$cleanup.createdCourseCode};Assert-QaStatus create-course $r 201
  $created=$r.Json.data.id;Assert-Qa 'created course has UUID' ([guid]::TryParse([string]$created,[ref]([guid]::Empty)))
  $cleanup.courseIds=@($created)
  Save-QaCleanup $manifest $cleanup
  $r=Invoke-QaApi invite POST "/courses/$created/invite-code" $lecturer;Assert-QaStatus invite $r 201
  $disabled=$r.Json.data.inviteCode;Assert-Qa 'invite string' ($disabled -is [string] -and $disabled.Length -gt 0)
  $r=Invoke-QaApi disable DELETE "/courses/$created/invite-code" $lecturer;Assert-QaStatus disable $r 200
  $r=Invoke-QaApi disabled-invite POST '/courses/enroll' $studentToken @{inviteCode=$disabled};Assert-QaStatus disabled-invite $r 410
  foreach($path in @("/courses/$course","/courses/$course/cases")){$r=Invoke-QaApi unenrolled GET $path $outsider;Assert-QaStatus unenrolled $r 403}
  $r=Invoke-QaApi direct-published GET "/cases/$($manifest.fixture.publishedCaseId)" $outsider;Assert-QaStatus direct-published $r 200;Assert-Qa 'published actual case' ($r.Json.data.id -eq $manifest.fixture.publishedCaseId)
  $r=Invoke-QaApi direct-draft GET "/cases/$($manifest.fixture.draftCaseId)" $outsider;Assert-QaStatus direct-draft $r 403
  $r=Invoke-QaApi before-courses GET '/student/courses' $studentToken;Assert-QaStatus before-courses $r 200;Assert-Qa 'courses payload array' ($r.Json.data -is [array]);Assert-Qa 'unjoined course absent' (@($r.Json.data|Where-Object id -eq $course).Count -eq 0)
  $r=Invoke-QaApi before-desk GET '/student/dashboard' $studentToken;Assert-QaStatus before-desk $r 200;Assert-QaObject desk $r.Json.data;Assert-Qa 'desk cases array' ($r.Json.data.recentCases -is [array]);Assert-Qa 'unjoined case absent' (@($r.Json.data.recentCases|Where-Object id -eq $manifest.fixture.publishedCaseId).Count -eq 0)
  $r=Invoke-QaApi active-invite GET "/courses/$course/invite-code" $lecturer;Assert-QaStatus active-invite $r 200;Assert-Qa 'active invite' ($r.Json.data.isActive -eq $true)
  $joinAttempted=$true
  $r=Invoke-QaApi join POST '/courses/enroll' $studentToken @{inviteCode=$r.Json.data.inviteCode};Assert-QaStatus join $r 200
  $cleanup.enrollmentIds=@((Invoke-QaDb $manifest enrollment @{studentId=$sid})|ForEach-Object id);Assert-Qa 'one new enrollment' ($cleanup.enrollmentIds.Count -eq 1)
  Save-QaCleanup $manifest $cleanup
  $r=Invoke-QaApi active-invite GET "/courses/$course/invite-code" $lecturer
  $r=Invoke-QaApi duplicate POST '/courses/enroll' $studentToken @{inviteCode=$r.Json.data.inviteCode};Assert-QaStatus duplicate $r 409
  $r=Invoke-QaApi enrolled-course GET "/courses/$course" $studentToken;Assert-QaStatus enrolled-course $r 200;Assert-Qa 'safe course projection' ($r.Json.data.id -eq $course -and -not $r.Json.data.PSObject.Properties['lecturer_id'] -and -not $r.Json.data.PSObject.Properties['invite_code'])
  $r=Invoke-QaApi after-courses GET '/student/courses' $studentToken;Assert-QaStatus after-courses $r 200;Assert-Qa 'joined course once' (@($r.Json.data|Where-Object id -eq $course).Count -eq 1)
  $r=Invoke-QaApi after-desk GET '/student/dashboard' $studentToken;Assert-QaStatus after-desk $r 200;Assert-Qa 'desk cases array' ($r.Json.data.recentCases -is [array]);Assert-Qa 'only published' (@($r.Json.data.recentCases|Where-Object status -ne 'PUBLISHED').Count -eq 0);Assert-Qa 'published case present' (@($r.Json.data.recentCases|Where-Object id -eq $manifest.fixture.publishedCaseId).Count -eq 1)
  $r=Invoke-QaApi profile-before GET '/users/me' $studentToken;Assert-QaStatus profile-before $r 200;$profile=$r.Json.data
  $cleanup.profileSnapshot=@{fullName=$profile.fullName;language=$profile.language};Save-QaCleanup $manifest $cleanup
  $r=Invoke-QaApi other-before GET '/users/me' $outsider;Assert-QaStatus other-before $r 200;$otherBefore=$r.Json.data
  $r=Invoke-QaApi profile-update PATCH '/users/me' $studentToken @{fullName="QA021 $RunId";language='en'};Assert-QaStatus profile-update $r 200;Assert-Qa 'updated self fields' ($r.Json.data.fullName -ceq "QA021 $RunId" -and $r.Json.data.language -eq 'en')
  $r=Invoke-QaApi profile-spoof PATCH '/users/me' $studentToken @{id=$manifest.accounts.outsider.id;fullName='Unauthorized'};Assert-QaStatus profile-spoof $r 400
  $r=Invoke-QaApi other-after GET '/users/me' $outsider;Assert-QaStatus other-after $r 200;Assert-Qa 'other profile unchanged' ($r.Json.data.fullName -ceq $otherBefore.fullName -and $r.Json.data.language -ceq $otherBefore.language)
  if($DeliberateFailure){Assert-QaStatus deliberate-wrong-oracle @{Status=200} 403}
  $passed=$true
} catch {$failure='QA021 assertion or infrastructure failed; inspect named checks';$passed=$false}
finally {
  if($manifest -and $studentToken -and $profile){try{$r=Invoke-QaApi profile-restore PATCH '/users/me' $studentToken @{fullName=$profile.fullName;language=$profile.language};Assert-QaStatus profile-restore $r 200;Assert-Qa 'profile restored' ($r.Json.data.fullName -ceq $profile.fullName -and $r.Json.data.language -ceq $profile.language)}catch{$passed=$false;$failure='Profile restoration failed'}}
  if($manifest -and $cleanup.createdCourseCode){try{
    # Also recover exact rows when a successful server write had a lost HTTP response.
    $cleanup.courseIds=@((Invoke-QaDb $manifest createdCourses $cleanup)|ForEach-Object id)
    if($joinAttempted){$cleanup.enrollmentIds=@((Invoke-QaDb $manifest enrollment @{studentId=$cleanup.studentId})|ForEach-Object id)}
    Save-QaCleanup $manifest $cleanup
    $null=Invoke-QaDb $manifest cleanup $cleanup
    $left=@(Invoke-QaDb $manifest enrollment @{studentId=$cleanup.studentId});Assert-Qa 'enrollment restored empty' ($left.Count -eq 0)
  }catch{$passed=$false;$failure='Exact fixture cleanup failed'}}
  if($manifest){try{Save-QaResult $manifest $taskName $passed $failure}catch{$passed=$false}}
}
if(-not $passed){Write-Error 'QA021 failed; no gate or QA task is approved';exit 1}
Write-Output 'QA021 API assertions completed; UI and expiry remain separate.'
