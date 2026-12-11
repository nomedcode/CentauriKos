#!/usr/bin/env bash
# Deploys CentauriKos: infrastructure (Terraform) -> database init/migrations -> backend -> frontend -> smoke test.
# Used by .github/workflows/deploy.yml; a maintainer can run it locally with the same AWS permissions.
#
#   scripts/deployment/deploy.sh                                   # fresh or update (data is kept)
#   scripts/deployment/deploy.sh --mode restore --snapshot centaurikos-backup-20261207-0100 \
#                                --media-backup 20261207-0100     # recreate from a backup
#   scripts/deployment/deploy.sh --plan-only                       # show the Terraform plan, change nothing
#
# This script is the single owner of Lambda code, Lambda environment and the `live` alias.
# A failed database step stops the rollout before any new code receives traffic.

source "$(dirname "$0")/lib.sh"
require_tools aws terraform node npm zip curl

MODE=fresh
SNAPSHOT=""
MEDIA_BACKUP=""
PLAN_ONLY=0
AUTO_APPROVE=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --mode) MODE="$2"; shift 2 ;;
    --snapshot) SNAPSHOT="$2"; shift 2 ;;
    --media-backup) MEDIA_BACKUP="$2"; shift 2 ;;
    --plan-only) PLAN_ONLY=1; shift ;;
    --auto-approve) AUTO_APPROVE=1; shift ;;
    *) fail "Unknown argument: $1" ;;
  esac
done

# 1. Validate inputs
[[ "$MODE" == fresh || "$MODE" == restore ]] || fail "--mode must be fresh or restore"
if [[ "$MODE" == restore ]]; then
  [[ "$SNAPSHOT" =~ ^centaurikos-[a-z0-9-]{1,200}$ ]] || fail "--snapshot must be a centaurikos-* cluster snapshot id"
  [[ -z "$MEDIA_BACKUP" || "$MEDIA_BACKUP" =~ ^[0-9]{8}-[0-9]{6}$ ]] || fail "--media-backup must look like 20261207-010000"
else
  [[ -z "$SNAPSHOT" && -z "$MEDIA_BACKUP" ]] || fail "--snapshot/--media-backup are only valid with --mode restore"
fi

# 2. Verify the AWS account
verify_account

# 3. Build artifacts (CI already ran the tests on this commit)
log "Building backend"
(cd "$REPO_ROOT/backend" && npm ci --no-audit --no-fund && npm run build)
(cd "$REPO_ROOT/backend/dist" && rm -f ../lambda.zip && zip -qr ../lambda.zip .)
log "Building frontend"
(cd "$REPO_ROOT/frontend" && npm ci --no-audit --no-fund && npm run build)

# 4. Terraform plan, then apply exactly that plan
log "Terraform plan"
app_tf_init
CLUSTER_IN_STATE=0
grep -q '^aws_rds_cluster.main$' <<<"$(terraform -chdir="$APP_DIR" state list 2>/dev/null)" && CLUSTER_IN_STATE=1
if [[ "$MODE" == restore && "$CLUSTER_IN_STATE" == 1 ]]; then
  fail "A database already exists. Restore only into an empty environment: run destroy first (backup mode keeps your data)."
fi

PLAN_ARGS=()
[[ "$MODE" == restore ]] && PLAN_ARGS+=(-var "restore_snapshot_identifier=$SNAPSHOT")
terraform -chdir="$APP_DIR" plan -out=tfplan ${PLAN_ARGS[@]+"${PLAN_ARGS[@]}"}
if [[ "$PLAN_ONLY" == 1 ]]; then
  log "Plan only: nothing changed"
  exit 0
fi
if [[ "$AUTO_APPROVE" != 1 ]]; then
  read -r -p "Apply this plan? [y/N] " answer
  [[ "$answer" == "y" || "$answer" == "Y" ]] || fail "Cancelled"
fi
terraform -chdir="$APP_DIR" apply tfplan
rm -f "$APP_DIR/tfplan"

APP_URL=$(app_output app_url)
API_FUNCTION=$(app_output api_function_name)
INIT_FUNCTION=$(app_output init_function_name)
FRONTEND_BUCKET=$(app_output frontend_bucket)
MEDIA_BUCKET=$(app_output media_bucket)
BACKUP_BUCKET=$(app_output backup_bucket)
DISTRIBUTION_ID=$(app_output cloudfront_distribution_id)
DB_ENDPOINT=$(app_output db_endpoint)
DB_NAME=$(app_output db_name)
DB_MASTER_USER=$(app_output db_master_username)

# 5. Secrets (never printed; masked in CI)
read_secret JWT_SECRET jwt-secret
read_secret DB_APP_PASSWORD db-app-password
read_secret DB_MASTER_PASSWORD db-master-password
read_secret ADMIN_PASSWORD admin-password
read_secret DEMO_PASSWORD demo-password
ADMIN_EMAIL=$(MSYS_NO_PATHCONV=1 aws ssm get-parameter --name /centaurikos/demo/admin-email --query Parameter.Value --output text)

# 6. Restore media before the database init runs, so restored rows point at existing files
if [[ "$MODE" == restore && -n "$MEDIA_BACKUP" ]]; then
  log "Restoring media from s3://$BACKUP_BUCKET/media/$MEDIA_BACKUP/"
  aws s3 sync "s3://$BACKUP_BUCKET/media/$MEDIA_BACKUP/uploads/" "s3://$MEDIA_BUCKET/uploads/" --only-show-errors
fi

# 7. Code + environment for both functions, then publish immutable versions
ENV_FILE="$SECRET_DIR/environment.json"
# Secrets reach node through its environment, never its argument list (visible in the process table).
ENV_FILE="$(win_path "$ENV_FILE")" APP_URL="$APP_URL" JWT_SECRET="$JWT_SECRET" DB_ENDPOINT="$DB_ENDPOINT" DB_NAME="$DB_NAME" \
  DB_APP_PASSWORD="$DB_APP_PASSWORD" MEDIA_BUCKET="$MEDIA_BUCKET" node -e '
  const e = process.env
  const Variables = {
    APP_ORIGIN: e.APP_URL, DEMO_MODE: "1", JWT_SECRET: e.JWT_SECRET,
    DB_HOST: e.DB_ENDPOINT, DB_PORT: "3306", DB_NAME: e.DB_NAME, DB_USER: "kost_app", DB_PASS: e.DB_APP_PASSWORD,
    DB_CONNECTION_LIMIT: "1", DB_SSL: "1", STORAGE_DRIVER: "s3", S3_BUCKET: e.MEDIA_BUCKET,
    NODE_OPTIONS: "--enable-source-maps",
  }
  require("node:fs").writeFileSync(e.ENV_FILE, JSON.stringify({ Variables }), { mode: 0o600 })
'

# Prints the new version number. Runs inside $(...), where `set -e` does not apply: every step checks itself.
publish() {
  local function_name=$1 version
  aws lambda update-function-code --function-name "$function_name" --zip-file "fileb://$(win_path "$REPO_ROOT/backend/lambda.zip")" >/dev/null || return 1
  aws lambda wait function-updated-v2 --function-name "$function_name" || return 1
  aws lambda update-function-configuration --function-name "$function_name" --environment "file://$(win_path "$ENV_FILE")" >/dev/null || return 1
  aws lambda wait function-updated-v2 --function-name "$function_name" || return 1
  version=$(aws lambda publish-version --function-name "$function_name" \
    --description "$(git -C "$REPO_ROOT" rev-parse --short HEAD)" --query Version --output text) || return 1
  aws lambda wait published-version-active --function-name "$function_name" --qualifier "$version" || return 1
  printf '%s' "$version"
}

log "Publishing Lambda code"
INIT_VERSION=$(publish "$INIT_FUNCTION") || fail "Publishing $INIT_FUNCTION failed"
API_VERSION=$(publish "$API_FUNCTION") || fail "Publishing $API_FUNCTION failed"

# 8. Database: wait for Aurora, app user, baseline, migrations, seed. Stops the rollout on failure.
log "Initializing database ($MODE)"
PAYLOAD_FILE="$SECRET_DIR/init-payload.json"
RESULT_FILE="$SECRET_DIR/init-result.json"
PAYLOAD_FILE="$(win_path "$PAYLOAD_FILE")" MODE="$MODE" DB_MASTER_USER="$DB_MASTER_USER" DB_MASTER_PASSWORD="$DB_MASTER_PASSWORD" \
  ADMIN_EMAIL="$ADMIN_EMAIL" ADMIN_PASSWORD="$ADMIN_PASSWORD" DEMO_PASSWORD="$DEMO_PASSWORD" node -e '
  const e = process.env
  const payload = {
    mode: e.MODE, masterUser: e.DB_MASTER_USER, masterPassword: e.DB_MASTER_PASSWORD,
    adminEmail: e.ADMIN_EMAIL, adminPassword: e.ADMIN_PASSWORD, demoPassword: e.DEMO_PASSWORD,
  }
  require("node:fs").writeFileSync(e.PAYLOAD_FILE, JSON.stringify(payload), { mode: 0o600 })
'

FUNCTION_ERROR=$(aws lambda invoke --function-name "$INIT_FUNCTION" --qualifier "$INIT_VERSION" \
  --cli-read-timeout 0 --payload "fileb://$(win_path "$PAYLOAD_FILE")" --query FunctionError --output text "$RESULT_FILE")
if [[ "$FUNCTION_ERROR" != "None" ]]; then
  printf 'Database initialization failed:\n'
  node -e 'const r = JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")); console.log(r.errorMessage ?? r)' "$RESULT_FILE"
  fail "Stopped before switching traffic. Logs: /aws/lambda/$INIT_FUNCTION. The previous release is still live."
fi
INIT_SUMMARY=$(cat "$RESULT_FILE")
log "Database ready: $INIT_SUMMARY"

# 9. Switch API traffic to the new version (rollback = point `live` back at PREVIOUS_VERSION)
PREVIOUS_VERSION=$(aws lambda get-alias --function-name "$API_FUNCTION" --name live --query FunctionVersion --output text)
aws lambda update-alias --function-name "$API_FUNCTION" --name live --function-version "$API_VERSION" >/dev/null
log "API live: version $API_VERSION (previous: $PREVIOUS_VERSION)"

# 10. Frontend: hashed assets cached for a year, everything else revalidated
log "Deploying frontend"
DIST="$REPO_ROOT/frontend/dist"
aws s3 sync "$DIST/assets" "s3://$FRONTEND_BUCKET/assets" --cache-control "public,max-age=31536000,immutable" --only-show-errors
aws s3 sync "$DIST" "s3://$FRONTEND_BUCKET" --exclude "assets/*" --cache-control "no-cache" --only-show-errors
MSYS_NO_PATHCONV=1 aws cloudfront create-invalidation --distribution-id "$DISTRIBUTION_ID" --paths "/index.html" >/dev/null

# 11. Smoke test through CloudFront
log "Smoke test"
ADMIN_EMAIL="$ADMIN_EMAIL" ADMIN_PASSWORD="$ADMIN_PASSWORD" "$REPO_ROOT/scripts/deployment/smoke-test.sh" "$APP_URL"

# 12. Summary (no secrets)
summary "## CentauriKos deployed"
summary ""
summary "- URL: $APP_URL"
summary "- Mode: $MODE"
summary "- Commit: $(git -C "$REPO_ROOT" rev-parse --short HEAD)"
summary "- API Lambda version: $API_VERSION (previous: $PREVIOUS_VERSION)"
summary "- Database: $INIT_SUMMARY"
summary "- Rollback: \`aws lambda update-alias --function-name $API_FUNCTION --name live --function-version $PREVIOUS_VERSION\`"
summary "- Demo/admin passwords: SSM \`/centaurikos/demo/admin-password\` and \`/centaurikos/demo/demo-password\`"
