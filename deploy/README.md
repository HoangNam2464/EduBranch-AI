# VPS continuous deployment

Merges to `develop` start `.github/workflows/deploy-production.yml`. The workflow runs the backend, AI Service and frontend gates against the exact deployment commit before opening the restricted SSH connection. `workflow_dispatch` on `develop` can redeploy a full SHA in the branch history when it passes the same checks and contains the release configuration.

## GitHub configuration

In **Settings → Secrets and variables → Actions**, create:

- Repository variable `DEPLOY_HOST` = `160.250.181.121`
- Repository variable `DEPLOY_USER` = `root` (the deploy key is restricted to the server-side deploy command)
- Repository secret `DEPLOY_PRIVATE_KEY` = the private key generated only for GitHub Actions
- Repository secret `DEPLOY_KNOWN_HOSTS` = the verified SSH host-key line for the VPS

The private key must never be committed, pasted into an issue/chat, or printed in CI logs. The `production` Actions environment may be configured with required reviewers if releases should wait for a human approval. Protect `develop` with pull requests and require the backend, frontend, and AI service CI checks before merge; do not give the deploy workflow write permissions to the repository.

## One-time VPS setup

1. Install a dedicated public key in `/root/.ssh/authorized_keys` with a forced command pointing to `/usr/local/sbin/edubranch-deploy-entry` and disable port forwarding, agent forwarding, X11 forwarding, and PTY for that key. Preserve existing authorized keys.
2. Install `deploy/edubranch-deploy-entry.sh` as `/usr/local/sbin/edubranch-deploy-entry`, `deploy/deploy-vps.sh` as `/usr/local/sbin/edubranch-deploy-vps` and `deploy/validate-compose.py` as `/usr/local/sbin/edubranch-validate-compose`, owned by root with mode `0755`. The entry accepts only `deploy <full-commit-sha>` and dispatches to the installed runner.
3. Keep the current production environment at `/opt/edubranch-ai/.env`, owned by root with mode `0600`, and retain the existing production Compose overlay at `/opt/edubranch-deploy/compose.production.yml`. The deployment creates `/opt/edubranch-ai-release` as a clean Git checkout and builds from it. Compose keeps `/opt/edubranch-ai` as its project directory to preserve existing relative bind mounts, project identity, and named volumes; the tracked release overlay points build contexts and Caddy configuration at the release checkout.
4. The existing active checkout `/opt/edubranch-ai` is left intact, including its mounted Caddyfile and uncommitted local files. No stash or cleanup is run against that checkout.

`deploy-vps.sh` validates the resolved Compose project, binds, ports and volume identities against the installed production overlay. It requires PostgreSQL, Redis and S3 to be available before replacing application containers. The release verification checks service health, the revision labels on both the running containers and their application image IDs, S3 bucket access and the local and public HTTPS routes. It records the last verified application SHA and attempts to restore it when a later release fails readiness.

The first automated deployment needs a verified operational recovery point because its last-good marker may be absent. A release with migration files different from last-good stops before cutover. The migration integrity check requires every applied migration file at application startup, so such a release needs a separately verified database backup and recovery plan. An application rollback leaves the database schema in place.

## Current VPS details

The current production host is `edubranchai.id.vn` at `160.250.181.121`. The active checkout remains `/opt/edubranch-ai`; the automated release checkout is `/opt/edubranch-ai-release`. Keep the existing production overlay and `.env` in place until a separate reviewed change replaces the overlay with the checked-in version. Never run `docker compose down -v` on production.
