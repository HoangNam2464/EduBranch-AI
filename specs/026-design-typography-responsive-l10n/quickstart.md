# Quickstart Verification: `Spec 026`
1. `cd frontend && npm run lint && npm test && npm run build`
2. `node scripts/l10n-approval-check.mjs --strict` (`0` errors, `0` stale warnings)
3. Open `http://127.0.0.1:55175` in Chrome across `390x844` (`/`, `/login`, `/register`, `/admin/login`) and `1024/1280/1440/1920px` (`VI` & `EN`) to verify `Plus Jakarta Sans` + `Inter`, `0px` overflow on `07.2` EN `1024px`, and `/500` error boundary recovery.
