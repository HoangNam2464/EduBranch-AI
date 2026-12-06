# Reviewer Checklist: Final QA, Governance & Release Readiness (`Spec 027`)
- [ ] CHK001 — `43` Backend `QA_LIVE` + `3` AI `QA_LIVE` tests executed with `0` failures and `0` skips?
- [ ] CHK002 — `0` broken links across `README.md` and `docs/**`, and `l10n-approval-check.mjs --release` exits `0`?
- [ ] CHK003 — Clean-room `docker compose up -d --build` on `localhost:5173` and DB backup/restore drill verified?
