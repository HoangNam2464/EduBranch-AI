# One-year local demo data

This fixture creates synthetic EduBranch AI data for local development and QA. It covers approximately the previous 12 months; it is not a claim that these are real people or real historical activity.

## Contents

- 50 students and 5 lecturers
- 10 courses across digital business, finance, supply chain, data marketing, and AI/data ethics
- 50 cases with mixed lifecycle states and both Branching Study and Review Study
- Enrollments, branching attempts, decision records, review submissions, lecturer feedback, challenge-support examples, rubric evaluations, and non-sensitive audit activity
- Deterministic IDs so rerunning the seed updates/reuses its demo records

## Demo login

All accounts use the password `12345678`.

- Lecturer: `nguyenthilan.lecturer01@edubranch.test`
- Student: `nguyenducanh.student01@edubranch.test`

`.test` is a reserved testing domain. These addresses look like normal email addresses for login testing but do not receive email. They do not impersonate or create real Gmail accounts.

## Load into a local database

Start Docker Desktop and the project stack, and wait for the Backend Gateway to finish running migrations. From the repository root in PowerShell:

```powershell
docker compose cp .\infrastructure\postgres\seeds\one_year_demo_data.sql postgres:/tmp/one_year_demo_data.sql
docker compose exec -T postgres psql -U edubranch -d edubranch_ai -v ON_ERROR_STOP=1 -f /tmp/one_year_demo_data.sql
```

If `POSTGRES_USER` or `POSTGRES_DB` is customized in `.env`, replace `edubranch` and `edubranch_ai` with those values.

This fixture is for a disposable local/QA database only. Do not load it into the production VPS or a shared database. It does not upload materials into MinIO or create document embeddings.
