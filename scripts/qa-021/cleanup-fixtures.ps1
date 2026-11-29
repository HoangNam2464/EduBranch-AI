$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)

$cleanupSql = @"
BEGIN;
DELETE FROM course_enrollments
WHERE student_id IN (SELECT id FROM users WHERE email LIKE 'qa021.%@edubranch.test');
DELETE FROM courses WHERE name LIKE 'QA021 invite fixture %';
DELETE FROM users WHERE email LIKE 'qa021.%@edubranch.test';
COMMIT;
"@

Push-Location $repoRoot
try {
  docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U edubranch -d edubranch_ai -c $cleanupSql
  if ($LASTEXITCODE -ne 0) { throw 'QA-021 fixture cleanup failed.' }
  Write-Host 'QA-021 temporary Students, enrollments, and invite fixture courses were removed.' -ForegroundColor Green
}
finally {
  Pop-Location
}
