#!/usr/bin/env bash
# Destroys the CentauriKos application infrastructure (infra/application). Bootstrap resources
# (state bucket, backup bucket, OIDC provider, deploy role, secrets, budget, alert topic) are never touched.
#
#   scripts/deployment/destroy.sh --mode clean  --confirm "destroy centaurikos"   # deletes all app data
#   scripts/deployment/destroy.sh --mode backup --confirm "destroy centaurikos"   # snapshot + media copy first
#
# Backup mode verifies the snapshot and the media copy before deleting anything.

source "$(dirname "$0")/lib.sh"
require_tools aws terraform

MODE=""
CONFIRM=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --mode) MODE="$2"; shift 2 ;;
    --confirm) CONFIRM="$2"; shift 2 ;;
    *) fail "Unknown argument: $1" ;;
  esac
done

[[ "$MODE" == clean || "$MODE" == backup ]] || fail "--mode must be clean or backup"
[[ "$CONFIRM" == "destroy centaurikos" ]] || fail 'Type --confirm "destroy centaurikos" to continue'

verify_account
app_tf_init

if ! grep -q . <<<"$(terraform -chdir="$APP_DIR" state list 2>/dev/null)"; then
  log "No application infrastructure in state: nothing to destroy"
  exit 0
fi

CLUSTER_ID=$(app_output db_cluster_id)
MEDIA_BUCKET=$(app_output media_bucket)
BACKUP_BUCKET=$(app_output backup_bucket)
ENGINE_VERSION=$(app_output db_engine_version)

if [[ "$MODE" == backup ]]; then
  STAMP=$(date -u +%Y%m%d-%H%M%S)
  SNAPSHOT="centaurikos-backup-$STAMP"

  log "Creating cluster snapshot $SNAPSHOT"
  aws rds create-db-cluster-snapshot --db-cluster-identifier "$CLUSTER_ID" --db-cluster-snapshot-identifier "$SNAPSHOT" \
    --tags Key=Project,Value=CentauriKos Key=Environment,Value=demo >/dev/null
  aws rds wait db-cluster-snapshot-available --db-cluster-snapshot-identifier "$SNAPSHOT"
  STATUS=$(aws rds describe-db-cluster-snapshots --db-cluster-snapshot-identifier "$SNAPSHOT" --query 'DBClusterSnapshots[0].Status' --output text)
  [[ "$STATUS" == available ]] || fail "Snapshot $SNAPSHOT is $STATUS; nothing was destroyed"

  log "Copying media to s3://$BACKUP_BUCKET/media/$STAMP/"
  aws s3 sync "s3://$MEDIA_BUCKET/uploads/" "s3://$BACKUP_BUCKET/media/$STAMP/uploads/" --only-show-errors
  # shellcheck disable=SC2016 # backticks are a JMESPath literal, not shell
  SOURCE_COUNT=$(aws s3api list-objects-v2 --bucket "$MEDIA_BUCKET" --prefix uploads/ --query 'length(Contents || `[]`)' --output text)
  # shellcheck disable=SC2016
  COPY_COUNT=$(aws s3api list-objects-v2 --bucket "$BACKUP_BUCKET" --prefix "media/$STAMP/uploads/" --query 'length(Contents || `[]`)' --output text)
  [[ "$SOURCE_COUNT" == "$COPY_COUNT" ]] || fail "Media copy has $COPY_COUNT of $SOURCE_COUNT objects; nothing was destroyed"

  MANIFEST="$SECRET_DIR/manifest.json"
  printf '{"snapshot":"%s","mediaBackup":"%s","mediaObjects":%s,"engineVersion":"%s","createdAt":"%s"}\n' \
    "$SNAPSHOT" "$STAMP" "$COPY_COUNT" "$ENGINE_VERSION" "$(date -u +%FT%TZ)" >"$MANIFEST"
  aws s3 cp "$MANIFEST" "s3://$BACKUP_BUCKET/backups/$STAMP.json" --only-show-errors

  summary "## CentauriKos backup"
  summary ""
  summary "- Snapshot: \`$SNAPSHOT\` (verified available)"
  summary "- Media: \`s3://$BACKUP_BUCKET/media/$STAMP/\` ($COPY_COUNT objects, verified)"
  summary "- Restore: run **Deploy** with mode \`restore\`, snapshot \`$SNAPSHOT\`, media backup \`$STAMP\`"
  summary "- Cost: the snapshot and media copy are billed until you delete them"
fi

# CloudFront must be disabled before deletion; Terraform handles that (it can take ~15 minutes).
# Lambda VPC network interfaces can take up to ~30 minutes to release before subnets can be deleted.
log "Destroying application infrastructure"
terraform -chdir="$APP_DIR" destroy -auto-approve

log "Checking for leftovers"
leftovers=0
check_gone() {
  local description=$1 output=$2
  if [[ -n "$output" && "$output" != "None" ]]; then
    printf 'LEFT  %s: %s\n' "$description" "$output"
    leftovers=$((leftovers + 1))
  else
    printf 'gone  %s\n' "$description"
  fi
}
check_gone "Aurora cluster" "$(aws rds describe-db-clusters --query "DBClusters[?DBClusterIdentifier=='$CLUSTER_ID'].DBClusterIdentifier" --output text)"
check_gone "Lambda functions" "$(aws lambda list-functions --query "Functions[?starts_with(FunctionName, 'centaurikos-')].FunctionName" --output text)"
check_gone "VPC" "$(aws ec2 describe-vpcs --filters Name=tag:Project,Values=CentauriKos --query 'Vpcs[].VpcId' --output text)"
check_gone "CloudFront distribution" "$(aws cloudfront list-distributions --query "DistributionList.Items[?Comment=='CentauriKos'].Id" --output text)"
check_gone "media bucket" "$(aws s3api head-bucket --bucket "$MEDIA_BUCKET" 2>/dev/null && echo "$MEDIA_BUCKET")"

log "Retained on purpose (billable while they exist):"
aws rds describe-db-cluster-snapshots --snapshot-type manual \
  --query "DBClusterSnapshots[?starts_with(DBClusterSnapshotIdentifier, 'centaurikos-')].[DBClusterSnapshotIdentifier,AllocatedStorage,SnapshotCreateTime]" --output table
printf 'Backup bucket: s3://%s (media copies, manifests)\n' "$BACKUP_BUCKET"

((leftovers == 0)) || fail "$leftovers resource(s) still exist; check them in the console"
summary "- Application infrastructure destroyed ($MODE). Bootstrap resources kept."
