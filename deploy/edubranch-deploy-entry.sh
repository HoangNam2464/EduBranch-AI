#!/usr/bin/env bash
set -Eeuo pipefail

readonly request="${SSH_ORIGINAL_COMMAND:-}"
if [[ ! "$request" =~ ^deploy\ ([0-9a-f]{40})$ ]]; then
  echo "Only 'deploy <full-commit-sha>' is allowed for this SSH key" >&2
  exit 64
fi

readonly target_sha="${BASH_REMATCH[1]}"
readonly release_dir="/opt/edubranch-ai-release"
if [[ ! -d "$release_dir/.git" ]]; then
  git clone --branch develop --single-branch \
    https://github.com/HoangNam2464/EduBranch-AI.git "$release_dir"
fi

exec /usr/local/sbin/edubranch-deploy-vps "$target_sha"
