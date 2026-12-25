[CmdletBinding()]
param([Parameter(Mandatory)][string]$ManifestPath,[Parameter(Mandatory)][string]$ApiBaseUrl,[Parameter(Mandatory)][string]$DatabaseName,[Parameter(Mandatory)][string]$RunId,[Parameter(Mandatory)][string]$CleanupManifestPath)
$ErrorActionPreference='Stop'
. "$PSScriptRoot/run-qa021.ps1" -ManifestPath $ManifestPath -ApiBaseUrl $ApiBaseUrl -DatabaseName $DatabaseName -RunId $RunId -LibraryOnly
$m=Read-QaManifest $ManifestPath $ApiBaseUrl $DatabaseName $RunId
Start-QaRun $m $ApiBaseUrl
$c=Get-Content -LiteralPath $CleanupManifestPath -Raw|ConvertFrom-Json
if($c.runId -cne $RunId -or $c.studentId -ne $m.accounts.student.id -or $c.lecturerId -ne $m.accounts.lecturer.id -or $c.createdCourseCode -cne (Get-QaCourseCode $RunId)){throw 'Cleanup ownership manifest mismatch'}
foreach($id in @($c.enrollmentIds)+@($c.courseIds)){if(-not [guid]::TryParse([string]$id,[ref]([guid]::Empty))){throw 'Cleanup exact ID missing'}}
$null=Invoke-QaDb $m cleanup $c
if($c.profileSnapshot){
  $token=Connect-QaAccount $m student
  $r=Invoke-QaApi profile-restore PATCH '/users/me' $token @{fullName=$c.profileSnapshot.fullName;language=$c.profileSnapshot.language}
  Assert-QaStatus profile-restore $r 200
  Assert-Qa 'restored exact profile' ($r.Json.data.fullName -ceq $c.profileSnapshot.fullName -and $r.Json.data.language -ceq $c.profileSnapshot.language)
}
Write-Output 'Exact run fixtures cleaned; no wildcard deletion.'
