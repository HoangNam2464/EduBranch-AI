<#
.SYNOPSIS
Loads a repeatable two-year demo dataset into the local EduBranch PostgreSQL database.

.DESCRIPTION
Creates 50 Student accounts and 5 Lecturer accounts, 10 courses, sample cases in
multiple lifecycle states, enrollments, Branching Study attempts, Review Study
submissions, lecturer feedback, limited Challenge Support exchanges, rubric
evaluations, and non-sensitive audit history. The SQL is transactional and safe
to rerun. It does not create fake completed teaching materials because no source
documents or MinIO objects are included.

All generated accounts use password Demo@123456 and are local test accounts only.
#>

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$seedFile = Join-Path $repoRoot 'infrastructure\postgres\seeds\two_year_demo_data.sql'
$containerSeedFile = '/tmp/edubranch-two-year-demo-data.sql'

if (-not (Test-Path -LiteralPath $seedFile)) {
    throw "Seed file not found: $seedFile"
}

Push-Location $repoRoot
try {
    docker compose cp $seedFile "postgres:$containerSeedFile"
    if ($LASTEXITCODE -ne 0) { throw 'Could not copy the two-year seed SQL into PostgreSQL.' }

    docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f /tmp/edubranch-two-year-demo-data.sql'
    if ($LASTEXITCODE -ne 0) { throw 'Loading the demo data failed; PostgreSQL rolled back the transaction.' }

    $verificationSql = @'
SELECT role, COUNT(*) AS total FROM users GROUP BY role ORDER BY role;
SELECT COUNT(*) AS demo_courses FROM courses WHERE course_code LIKE 'DEMO2Y-%';
SELECT COUNT(*) AS demo_cases FROM cases c JOIN courses co ON co.id=c.course_id WHERE co.course_code LIKE 'DEMO2Y-%';
SELECT COUNT(*) AS demo_attempts FROM branching_attempts ba JOIN cases c ON c.id=ba.case_id JOIN courses co ON co.id=c.course_id WHERE co.course_code LIKE 'DEMO2Y-%';
SELECT COUNT(*) AS demo_review_submissions FROM review_study_submissions rs JOIN cases c ON c.id=rs.case_id JOIN courses co ON co.id=c.course_id WHERE co.course_code LIKE 'DEMO2Y-%';
'@
    $verificationSql | docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
    if ($LASTEXITCODE -ne 0) { throw 'Seed loaded, but the verification queries failed.' }

    Write-Host ''
    Write-Host 'Two-year demo data loaded successfully.' -ForegroundColor Green
    Write-Host 'Student:  demo.2y.student.001@edubranch.test through demo.2y.student.050@edubranch.test'
    Write-Host 'Lecturer: demo.2y.lecturer.01@edubranch.test through demo.2y.lecturer.05@edubranch.test'
    Write-Host 'Password for all generated accounts: Demo@123456'
    Write-Host 'Existing local admin: admin.demo@edubranch.test / Demo@123456'
    Write-Host 'Frontend: http://localhost:5173'
}
finally {
    Pop-Location
}
