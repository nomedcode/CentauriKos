# Shared helpers for the deployment scripts. Source it; don't run it.
# shellcheck shell=bash

set -euo pipefail

REPO_ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
# shellcheck disable=SC2034 # used by bootstrap.sh
BOOTSTRAP_DIR="$REPO_ROOT/infra/bootstrap"
APP_DIR="$REPO_ROOT/infra/application"

export AWS_REGION="${AWS_REGION:-ap-southeast-3}"
export AWS_DEFAULT_REGION="$AWS_REGION"
export AWS_PAGER=""
export TF_IN_AUTOMATION=1
export TF_INPUT=0
export TF_VAR_region="$AWS_REGION"
export NAME_SUFFIX="${NAME_SUFFIX:-}"
export TF_VAR_name_suffix="$NAME_SUFFIX"

log() { printf '\n==> %s\n' "$*"; }
fail() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

require_tools() {
  local tool
  for tool in "$@"; do
    command -v "$tool" >/dev/null || fail "$tool is required"
  done
}

account_id() { aws sts get-caller-identity --query Account --output text; }

# Local path for native Windows tools (aws.exe, node.exe) under Git Bash; unchanged where cygpath is absent (Linux, CI).
win_path() {
  if command -v cygpath >/dev/null; then
    cygpath -w "$1"
  else
    printf '%s' "$1"
  fi
}

state_bucket() { printf 'centaurikos-tfstate-%s%s' "$(account_id)" "$NAME_SUFFIX"; }

# Fails unless the credentials belong to EXPECTED_ACCOUNT_ID (when set).
verify_account() {
  local actual
  actual=$(account_id)
  if [[ -n "${EXPECTED_ACCOUNT_ID:-}" && "$actual" != "$EXPECTED_ACCOUNT_ID" ]]; then
    fail "AWS account is $actual, expected $EXPECTED_ACCOUNT_ID"
  fi
  log "AWS account $actual, region $AWS_REGION${NAME_SUFFIX:+, name suffix $NAME_SUFFIX}"
}

# Reads an SSM parameter into the variable named $1 without printing it; masks it in GitHub Actions logs.
read_secret() {
  local value
  # MSYS_NO_PATHCONV: Git Bash would otherwise rewrite the leading slash into a Windows path.
  value=$(MSYS_NO_PATHCONV=1 aws ssm get-parameter --name "/centaurikos/demo/$2" --with-decryption --query Parameter.Value --output text)
  [[ -n "$value" ]] || fail "SSM parameter /centaurikos/demo/$2 is empty"
  if [[ -n "${GITHUB_ACTIONS:-}" ]]; then
    echo "::add-mask::$value"
  fi
  printf -v "$1" '%s' "$value"
}

# Private temp folder for files that hold secrets; removed on exit.
SECRET_DIR=$(mktemp -d)
chmod 700 "$SECRET_DIR"
trap 'rm -rf "$SECRET_DIR"' EXIT

app_tf_init() {
  terraform -chdir="$APP_DIR" init -reconfigure \
    -backend-config="bucket=$(state_bucket)" \
    -backend-config="region=$AWS_REGION" >/dev/null
}

app_output() { terraform -chdir="$APP_DIR" output -raw "$1"; }

summary() {
  printf '%s\n' "$*"
  if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
    printf '%s\n' "$*" >>"$GITHUB_STEP_SUMMARY"
  fi
}
