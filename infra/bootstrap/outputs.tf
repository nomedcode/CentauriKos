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

output "secrets_version" {
  description = "Version of the generated secrets; the application root sends a new master password when it changes."
  value       = var.secrets_version
}

output "lambda_permissions_boundary_arn" {
  value = aws_iam_policy.lambda_boundary.arn
}

output "alerts_topic_arn" {
  value = aws_sns_topic.alerts.arn
}

output "github_oidc_provider_arn" {
  value = local.github_oidc_provider_arn
}
