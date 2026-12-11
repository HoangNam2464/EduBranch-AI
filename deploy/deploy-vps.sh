#!/usr/bin/env bash
set -Eeuo pipefail

readonly APP_DIR="/opt/edubranch-ai"
readonly RELEASE_DIR="/opt/edubranch-ai-release"
readonly ENV_FILE="/opt/edubranch-ai/.env"
readonly PRODUCTION_COMPOSE="/opt/edubranch-deploy/compose.production.yml"
readonly LAST_GOOD_FILE="/opt/edubranch-deploy/last-good-commit"
readonly TARGET_SHA="${1:-}"

if [[ ! "$TARGET_SHA" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Expected a full 40-character Git commit SHA" >&2
  exit 2
fi

if [[ ! -d "$APP_DIR/.git" || ! -d "$RELEASE_DIR/.git" || ! -f "$ENV_FILE" || ! -f "$PRODUCTION_COMPOSE" ]]; then
  echo "Deployment checkout or production environment file is missing" >&2
  exit 2
fi

cd "$RELEASE_DIR"
if [[ -n "$(git status --porcelain)" ]]; then
  echo "Refusing deploy: checkout has local changes" >&2
  git status --short >&2
  exit 3
fi

git fetch --no-tags origin develop
git cat-file -e "$TARGET_SHA^{commit}"
if ! git merge-base --is-ancestor "$TARGET_SHA" origin/develop; then
  echo "Refusing deploy: target commit is not in origin/develop" >&2
  exit 4
fi

previous_sha=""
if [[ -s "$LAST_GOOD_FILE" ]]; then
  previous_sha="$(cat "$LAST_GOOD_FILE")"
fi
if [[ ! "$previous_sha" =~ ^[0-9a-f]{40}$ ]] || ! git cat-file -e "$previous_sha^{commit}" 2>/dev/null; then
  previous_sha=""
fi
readonly PREVIOUS_SHA="$previous_sha"
compose() {
  RELEASE_DIR="$RELEASE_DIR" docker compose --project-name edubranch-ai \
    --project-directory "$APP_DIR" \
    --env-file "$ENV_FILE" \
    -f docker-compose.yml \
    -f "$PRODUCTION_COMPOSE" \
    -f deploy/docker-compose.release.yml "$@"
}

verify_services() {
  local attempt name state
  for attempt in {1..40}; do
    local ready=true
    for name in edubranch_postgres edubranch_redis edubranch_minio edubranch_ai_service edubranch_backend edubranch_frontend edubranch_caddy; do
      state="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$name" 2>/dev/null || true)"
      if [[ "$state" != healthy && "$state" != running ]]; then
        ready=false
        break
      fi
    done
    if [[ "$ready" == true ]] \
      && docker exec edubranch_backend curl -fsS http://127.0.0.1:8080/api/v1/health >/dev/null \
      && curl --connect-timeout 5 --max-time 15 -fsS https://edubranchai.id.vn/api/v1/health >/dev/null; then
      return 0
    fi
    sleep 5
  done
  return 1
}

git checkout --detach "$TARGET_SHA"
if compose build && compose up --detach --remove-orphans && verify_services; then
  printf '%s\n' "$TARGET_SHA" > "$LAST_GOOD_FILE"
  chmod 600 "$LAST_GOOD_FILE"
  echo "Deployment verified: $(git rev-parse --short HEAD)"
  exit 0
fi

if [[ -z "$PREVIOUS_SHA" ]]; then
  echo "Deployment health check failed and no clean previous source baseline is recorded; operator intervention is required" >&2
  exit 1
fi

echo "Deployment health check failed; restoring application code at $PREVIOUS_SHA" >&2
git checkout --detach "$PREVIOUS_SHA"
if compose build && compose up --detach --remove-orphans && verify_services; then
  echo "Application code restored to $(git rev-parse --short HEAD); database migrations, if any, are unchanged" >&2
else
  echo "Automatic application rollback failed; operator intervention is required" >&2
fi
exit 1
