# VPS continuous deployment

Merges to `develop` start `.github/workflows/deploy-production.yml`. The workflow connects to the VPS with a restricted SSH key, requests deployment of the merged commit, and reports failure if the services do not become healthy. `workflow_dispatch` can deploy any full commit SHA that is already part of `develop`; use a previous SHA to restore application code.

## GitHub configuration

In **Settings → Secrets and variables → Actions**, create:

- Repository variable `DEPLOY_HOST` = `160.250.181.121`
- Repository variable `DEPLOY_USER` = `root` (the deploy key is restricted to the server-side deploy command)
- Repository secret `DEPLOY_PRIVATE_KEY` = the private key generated only for GitHub Actions
- Repository secret `DEPLOY_KNOWN_HOSTS` = the verified SSH host-key line for the VPS

The private key must never be committed, pasted into an issue/chat, or printed in CI logs. The `production` Actions environment may be configured with required reviewers if releases should wait for a human approval. Protect `develop` with pull requests and require the backend, frontend, and AI service CI checks before merge; do not give the deploy workflow write permissions to the repository.

## One-time VPS setup

1. Install a dedicated public key in `/root/.ssh/authorized_keys` with a forced command pointing to `/usr/local/sbin/edubranch-deploy-entry` and disable port forwarding, agent forwarding, X11 forwarding, and PTY for that key. Preserve existing authorized keys.
2. Install `deploy/edubranch-deploy-entry.sh` as `/usr/local/sbin/edubranch-deploy-entry` and `deploy/deploy-vps.sh` as `/usr/local/sbin/edubranch-deploy-vps`, both owned by root and mode `0755`. Add the dedicated public key to `/root/.ssh/authorized_keys` with the forced command `command="/usr/local/sbin/edubranch-deploy-entry",no-port-forwarding,no-agent-forwarding,no-X11-forwarding,no-pty`. Preserve existing authorized keys. The entry accepts only `deploy <full-commit-sha>` and dispatches to the root-owned runner.
3. Keep the current production environment at `/opt/edubranch-ai/.env`, owned by root with mode `0600`, and retain the existing production Compose overlay at `/opt/edubranch-deploy/compose.production.yml`. The deployment creates `/opt/edubranch-ai-release` as a clean Git checkout and builds from it. Compose keeps `/opt/edubranch-ai` as its project directory to preserve existing relative bind mounts, project identity, and named volumes; the tracked release overlay points build contexts and Caddy configuration at the release checkout.
4. The existing active checkout `/opt/edubranch-ai` is left intact, including its mounted Caddyfile and uncommitted local files. No stash or cleanup is run against that checkout.

`deploy-vps.sh` refuses a dirty release checkout and any SHA not in `origin/develop`. It keeps the existing Compose project and named volumes, so PostgreSQL, Redis, RustFS and Caddy data persist. It deliberately keeps the current server-side production overlay unchanged; the Compose config in this repo is validated in CI but is not used to replace that overlay. It builds before replacing running containers, waits up to 200 seconds for service health, records the last healthy commit outside the checkout, and restores the prior application commit if the health check fails. The first automated deployment has no recorded healthy code baseline, so a health-check failure then requires operator review. Database migrations are not reversed by application rollback; database changes must remain backward-compatible, and a database backup is required before a non-backward-compatible migration.

## Current VPS details

The current production host is `edubranchai.id.vn` at `160.250.181.121`. The active checkout remains `/opt/edubranch-ai`; the automated release checkout is `/opt/edubranch-ai-release`. Keep the existing production overlay and `.env` in place until a separate reviewed change replaces the overlay with the checked-in version. Never run `docker compose down -v` on production.
