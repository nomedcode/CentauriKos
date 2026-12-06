# Read by the application root (terraform_remote_state) and copied into GitHub repository variables.
output "region" {
  value = var.region
}

output "account_id" {
  value = local.account_id
}

output "state_bucket" {
  value = aws_s3_bucket.state.id
}

output "backup_bucket" {
  value = aws_s3_bucket.backups.id
}

output "deploy_role_arn" {
  value = aws_iam_role.deploy.arn
}

output "alerts_topic_arn" {
  value = aws_sns_topic.alerts.arn
}

output "github_oidc_provider_arn" {
  value = local.github_oidc_provider_arn
}
