#!/usr/bin/env bash
# One-time setup of the persistent infrastructure (infra/bootstrap), run locally by the maintainer
# with an administrator AWS identity:
#
#   ALERT_EMAIL=you@example.com scripts/deployment/bootstrap.sh
#
# Creates: Terraform state bucket, backup bucket, GitHub OIDC provider (or reuses the account's),
# deploy role, SSM secrets, alert topic and budget. Safe to re-run: it applies changes only.
# The first run applies with local state, then moves that state into the new bucket, so bootstrap
# state never lives only on one machine (or on a CI runner).

source "$(dirname "$0")/lib.sh"
require_tools aws terraform

[[ -n "${ALERT_EMAIL:-}" ]] || fail "Set ALERT_EMAIL (budget and alarm notifications)"
export TF_VAR_alert_email="$ALERT_EMAIL"
[[ -z "${ADMIN_EMAIL:-}" ]] || export TF_VAR_admin_email="$ADMIN_EMAIL"

verify_account
BUCKET=$(state_bucket)
OVERRIDE="$BOOTSTRAP_DIR/backend_override.tf"
STATE="$BOOTSTRAP_DIR/terraform.tfstate"
MARKER="$STATE.stack" # which stack a leftover local state belongs to
STACK="$BUCKET $AWS_REGION"

# A leftover local state may only be resumed by the stack that wrote it. Nothing is deleted here.
if [[ -f "$STATE" ]]; then
  if [[ -f "$MARKER" ]]; then
    [[ "$(<"$MARKER")" == "$STACK" ]] ||
      fail "$STATE belongs to another stack ($(<"$MARKER"), now $STACK). Finish that run with its NAME_SUFFIX and AWS_REGION first."
  else
    if ! { grep -q "\"bucket\": *\"$BUCKET\"" "$STATE" && grep -q "\"region\": *\"$AWS_REGION\"" "$STATE"; }; then
      fail "$STATE cannot be matched to this stack ($STACK). Rerun with its NAME_SUFFIX and AWS_REGION, or move it aside yourself."
    fi
  fi
fi

read -r -p "Bootstrap CentauriKos in this account and region? [y/N] " answer
[[ "$answer" == "y" || "$answer" == "Y" ]] || fail "Cancelled"

# A local state file means an earlier first run stopped before migrating: keep using it, even if the bucket exists.
if [[ ! -f "$STATE" ]] && aws s3api head-bucket --bucket "$BUCKET" 2>/dev/null; then
  log "State bucket $BUCKET exists: using remote state"
  terraform -chdir="$BOOTSTRAP_DIR" init -reconfigure -backend-config="bucket=$BUCKET" -backend-config="region=$AWS_REGION"
  FIRST_RUN=0
else
  # A new suffixed stack must not share a region: its SSM parameters would collide with the other stack's.
  if [[ ! -f "$STATE" && -n "$NAME_SUFFIX" ]]; then
    # MSYS_NO_PATHCONV: Git Bash would otherwise rewrite the leading slash into a Windows path.
    if ssm_error=$(MSYS_NO_PATHCONV=1 aws ssm get-parameter --name /centaurikos/demo/admin-email \
      --query Parameter.Name --output text 2>&1 >/dev/null); then
      fail "/centaurikos/demo/admin-email already exists in $AWS_REGION: another stack lives there. Use a different AWS_REGION."
    fi
    [[ "$ssm_error" == *ParameterNotFound* ]] || fail "Cannot check $AWS_REGION for an existing stack: $ssm_error"
  fi
  log "First run (or resuming one): applying with local state, then migrating it to $BUCKET"
  printf '%s\n' "$STACK" >"$MARKER"
  printf 'terraform {\n  backend "local" {}\n}\n' >"$OVERRIDE"
  trap 'rm -f "$OVERRIDE"; rm -rf "$SECRET_DIR"' EXIT
  terraform -chdir="$BOOTSTRAP_DIR" init -reconfigure
  FIRST_RUN=1
fi

# Reuse an account-wide GitHub OIDC provider unless this configuration already manages it.
if grep -q '^aws_iam_openid_connect_provider.github' <<<"$(terraform -chdir="$BOOTSTRAP_DIR" state list 2>/dev/null)"; then
  export TF_VAR_existing_github_oidc_provider_arn=""
else
  EXISTING_OIDC=$(aws iam list-open-id-connect-providers \
    --query "OpenIDConnectProviderList[?ends_with(Arn, '/token.actions.githubusercontent.com')].Arn | [0]" --output text)
  [[ "$EXISTING_OIDC" == "None" ]] && EXISTING_OIDC=""
  export TF_VAR_existing_github_oidc_provider_arn="$EXISTING_OIDC"
  [[ -z "$EXISTING_OIDC" ]] || log "Reusing existing GitHub OIDC provider $EXISTING_OIDC"
fi

terraform -chdir="$BOOTSTRAP_DIR" apply

if [[ "$FIRST_RUN" == 1 ]]; then
  rm -f "$OVERRIDE"
  log "Migrating bootstrap state to s3://$BUCKET/bootstrap/terraform.tfstate"
  terraform -chdir="$BOOTSTRAP_DIR" init -migrate-state -force-copy \
    -backend-config="bucket=$BUCKET" -backend-config="region=$AWS_REGION"
  terraform -chdir="$BOOTSTRAP_DIR" state list >/dev/null # proves the remote state is readable
  rm -f "$STATE" "$STATE.backup" "$MARKER"
fi

log "Done. Set these GitHub repository variables (Settings > Secrets and variables > Actions > Variables):"
printf '  AWS_REGION=%s\n' "$AWS_REGION"
[[ -z "$NAME_SUFFIX" ]] || printf '  NAME_SUFFIX=%s\n' "$NAME_SUFFIX"
printf '  AWS_ACCOUNT_ID=%s\n' "$(terraform -chdir="$BOOTSTRAP_DIR" output -raw account_id)"
printf '  AWS_DEPLOY_ROLE_ARN=%s\n' "$(terraform -chdir="$BOOTSTRAP_DIR" output -raw deploy_role_arn)"
log "Confirm the SNS subscription email sent to $ALERT_EMAIL."
