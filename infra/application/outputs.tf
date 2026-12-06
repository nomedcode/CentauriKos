# Read by scripts/deployment/deploy.sh and destroy.sh (terraform output -json). No secrets here.
output "app_url" {
  value = "https://${aws_cloudfront_distribution.main.domain_name}"
}

output "cloudfront_distribution_id" {
  value = aws_cloudfront_distribution.main.id
}

output "api_endpoint" {
  description = "Direct execute-api URL (also reachable; same throttling and auth)."
  value       = aws_apigatewayv2_api.http.api_endpoint
}

output "api_function_name" {
  value = aws_lambda_function.api.function_name
}

output "init_function_name" {
  value = aws_lambda_function.init.function_name
}

output "frontend_bucket" {
  value = aws_s3_bucket.frontend.id
}

output "media_bucket" {
  value = aws_s3_bucket.media.id
}

output "backup_bucket" {
  value = data.terraform_remote_state.bootstrap.outputs.backup_bucket
}

output "db_cluster_id" {
  value = aws_rds_cluster.main.cluster_identifier
}

output "db_endpoint" {
  value = aws_rds_cluster.main.endpoint
}

output "db_name" {
  value = aws_rds_cluster.main.database_name
}

output "db_master_username" {
  value = aws_rds_cluster.main.master_username
}

output "db_engine_version" {
  value = aws_rds_cluster.main.engine_version_actual
}
