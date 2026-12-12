#!/usr/bin/env bash
set -Eeuo pipefail

readonly APP_DIR="/opt/edubranch-ai"
readonly RELEASE_DIR="/opt/edubranch-ai-release"
readonly ENV_FILE="/opt/edubranch-ai/.env"
readonly PRODUCTION_COMPOSE="/opt/edubranch-deploy/compose.production.yml"
readonly LAST_GOOD_FILE="/opt/edubranch-deploy/last-good-commit"
readonly COMPOSE_VALIDATOR="/usr/local/sbin/edubranch-validate-compose"
readonly PUBLIC_URL="https://edubranchai.id.vn"
readonly TARGET_SHA="${1:-}"

if [[ ! "$TARGET_SHA" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Expected a full 40-character Git commit SHA" >&2
  exit 2
fi

if [[ ! -d "$APP_DIR/.git" || ! -f "$ENV_FILE" || ! -f "$PRODUCTION_COMPOSE" || ! -x "$COMPOSE_VALIDATOR" ]]; then
  echo "Production checkout, configuration, or installed Compose validator is missing" >&2
  exit 2
fi

exec 9>/opt/edubranch-deploy/deploy.lock
if ! flock -n 9; then
  echo "Another release is already in progress" >&2
  exit 5
fi

if [[ ! -d "$RELEASE_DIR/.git" ]]; then
  git clone --branch develop --single-branch \
    https://github.com/HoangNam2464/EduBranch-AI.git "$RELEASE_DIR"
fi

cd "$RELEASE_DIR"
if [[ -n "$(git status --porcelain)" ]]; then
  echo "Refusing deploy: checkout has local changes" >&2
  git status --short >&2
  exit 3
fi

git fetch --no-tags origin +refs/heads/develop:refs/remotes/origin/develop
git cat-file -e "$TARGET_SHA^{commit}"
if ! git merge-base --is-ancestor "$TARGET_SHA" origin/develop; then
  echo "Refusing deploy: target commit is not in origin/develop" >&2
  exit 4
fi

compose() {
  env RELEASE_DIR="$RELEASE_DIR" RELEASE_SHA="$release_sha" docker compose --project-name edubranch-ai \
    --project-directory "$APP_DIR" \
    --env-file "$ENV_FILE" \
    -f "$RELEASE_DIR/docker-compose.yml" \
    -f "$PRODUCTION_COMPOSE" \
    -f "$RELEASE_DIR/deploy/docker-compose.release.yml" "$@"
}

has_release_files() {
  local sha="$1" file
  for file in docker-compose.yml deploy/docker-compose.release.yml deploy/Caddyfile; do
    git cat-file -e "$sha:$file" 2>/dev/null || return 1
  done
}

if ! has_release_files "$TARGET_SHA"; then
  echo "Target lacks required release configuration. Deployment has not started" >&2
  exit 4
fi

previous_sha=""
if [[ -e "$LAST_GOOD_FILE" ]]; then
  previous_sha="$(cat "$LAST_GOOD_FILE")"
  if [[ ! "$previous_sha" =~ ^[0-9a-f]{40}$ ]] \
    || ! git merge-base --is-ancestor "$previous_sha" origin/develop \
    || ! has_release_files "$previous_sha"; then
    echo "Recorded last-good commit cannot be used for application rollback. Deployment has not started" >&2
    exit 4
  fi
else
  echo "First automated release: no previous verified application SHA is recorded" >&2
fi
readonly PREVIOUS_SHA="$previous_sha"
readonly START_SHA="$(git rev-parse HEAD)"
release_sha="$START_SHA"

if [[ -n "$PREVIOUS_SHA" ]] && ! git diff --quiet "$PREVIOUS_SHA" "$TARGET_SHA" -- backend/migrations; then
  echo "Migration files differ from last-good. The migration runner requires every applied file, so this release needs a verified database recovery plan before deployment" >&2
  exit 4
fi

checkout_release() {
  git checkout --quiet --detach "$1" || return 1
  release_sha="$1"
}

validate_compose() {
  compose config --format json | "$COMPOSE_VALIDATOR" "$RELEASE_DIR" "$APP_DIR" --check-live-volumes
}

start_release() {
  compose up --detach --no-build --no-deps ai-service backend frontend \
    && compose up --detach --no-build --force-recreate --no-deps caddy
}

inspect_service() {
  local service="$1" container
  container="$(compose ps --quiet "$service")" || return 1
  [[ -n "$container" ]] || return 1
  docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$container"
}

data_services_ready() {
  local service
  for service in postgres redis minio; do
    [[ "$(inspect_service "$service")" == healthy ]] || return 1
  done
}

services_ready() {
  local service container state revision image_id
  data_services_ready || return 1
  for service in ai-service backend frontend caddy; do
    state="$(inspect_service "$service")" || return 1
    if [[ "$service" == caddy ]]; then
      [[ "$state" == healthy || "$state" == running ]] || return 1
    else
      [[ "$state" == healthy ]] || return 1
    fi
    # Releases made before revision labels were added can still be restored.
    if grep -q 'org.opencontainers.image.revision:' "$RELEASE_DIR/deploy/docker-compose.release.yml"; then
      container="$(compose ps --quiet "$service")" || return 1
      revision="$(docker inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$container")" \
        || return 1
      [[ "$revision" == "$release_sha" ]] || return 1
      if [[ "$service" != caddy ]]; then
        image_id="$(docker inspect --format '{{.Image}}' "$container")" || return 1
        [[ "${image_id}" =~ ^sha256:[0-9a-f]{64}$ ]] || return 1
        revision="$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$image_id")" \
          || return 1
        [[ "$revision" == "$release_sha" ]] || return 1
      fi
    fi
  done
}

gateway_ready() {
  python3 -c 'import json, sys; health=json.load(sys.stdin); sys.exit(0 if health.get("status") == "UP" and all(health.get("services", {}).get(x) == "UP" for x in ("database", "redis")) else 1)' \
    2>/dev/null
}

object_storage_ready() {
  compose exec -T ai-service timeout 8s python -c \
    'import sys; from app.core.config import settings; from app.ingestion.service import _get_minio_client; sys.exit(0 if _get_minio_client().bucket_exists(settings.minio_bucket_materials) else 1)' \
    >/dev/null 2>&1
}

verify_services() {
  local deadline=$((SECONDS + 200))
  while (( SECONDS < deadline )); do
    if services_ready \
      && object_storage_ready \
      && compose exec -T backend curl -fsS --max-time 5 http://127.0.0.1:8080/api/v1/health | gateway_ready \
      && curl -fsS --max-time 5 --resolve edubranchai.id.vn:443:127.0.0.1 "$PUBLIC_URL/api/v1/health" | gateway_ready \
      && curl -fsS --max-time 8 "$PUBLIC_URL/api/v1/health" | gateway_ready \
      && curl -fsS --max-time 8 "$PUBLIC_URL/" >/dev/null; then
      return 0
    fi
    sleep 5
  done
  return 1
}

if [[ -n "$PREVIOUS_SHA" && "$PREVIOUS_SHA" != "$TARGET_SHA" ]]; then
  if ! checkout_release "$PREVIOUS_SHA" || ! validate_compose; then
    checkout_release "$START_SHA"
    echo "Last-good release configuration failed preflight. Deployment has not started" >&2
    exit 4
  fi
fi

if ! checkout_release "$TARGET_SHA" || ! validate_compose || ! data_services_ready || ! compose build; then
  checkout_release "${PREVIOUS_SHA:-$START_SHA}"
  echo "Release checkout, Compose preflight, or build failed before container cutover" >&2
  exit 1
fi

if start_release && verify_services; then
  umask 077
  marker="$(mktemp "${LAST_GOOD_FILE}.XXXXXX")"
  printf '%s\n' "$TARGET_SHA" > "$marker"
  mv -- "$marker" "$LAST_GOOD_FILE"
  echo "Deployment verified: $TARGET_SHA"
  exit 0
fi

if [[ -z "$PREVIOUS_SHA" || "$PREVIOUS_SHA" == "$TARGET_SHA" ]]; then
  echo "Startup or readiness failed. No distinct last-good application release is available for automatic rollback" >&2
  exit 1
fi

echo "Startup or readiness failed; restoring application release $PREVIOUS_SHA" >&2
if checkout_release "$PREVIOUS_SHA" && validate_compose && compose build && start_release && verify_services; then
  echo "Application release restored: $PREVIOUS_SHA. Database migrations were preserved" >&2
else
  echo "Automatic application rollback failed; operator intervention is required" >&2
fi
exit 1
