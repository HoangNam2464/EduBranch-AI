# Quickstart Verification: `Spec 027`
1. Run `QA_LIVE=1` Backend E2E (`5` suites, `43` tests) and `QA_LIVE=true` AI Service `pytest` (`3` LLM live tests).
2. Run link checker + `node scripts/l10n-approval-check.mjs --release` (`exit 0`).
3. Verify clean-room `docker compose up -d --build` on `http://localhost:5173` + full 3-role Chrome smoke test.
