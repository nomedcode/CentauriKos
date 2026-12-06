# Ownership: Terraform owns the functions' existence and settings. scripts/deployment/deploy.sh owns their
# code and environment (secrets are injected there, never stored in Terraform state) and moves the
# `live` alias. Terraform ignores those attributes, so an apply never overwrites a deployed release.
data "archive_file" "placeholder" {
  type        = "zip"
  output_path = "${path.module}/.terraform/placeholder.zip"

  source {
    filename = "lambda.mjs"
    content  = "export const handler = async () => ({ statusCode: 503, body: '{\"error\":\"Not deployed yet\"}' })\n"
  }

  source {
    filename = "init.mjs"
    content  = "export const handler = async () => { throw new Error('Not deployed yet') }\n"
  }
}

resource "aws_cloudwatch_log_group" "api" {
  name              = "/aws/lambda/${local.name}-api"
  retention_in_days = var.log_retention_days
}

resource "aws_cloudwatch_log_group" "init" {
  name              = "/aws/lambda/${local.name}-db-init"
  retention_in_days = var.log_retention_days
}

resource "aws_lambda_function" "api" {
  function_name                  = "${local.name}-api"
  description                    = "CentauriKos Hono API (all /api routes)"
  role                           = aws_iam_role.lambda["api"].arn
  runtime                        = "nodejs26.x"
  architectures                  = ["arm64"]
  handler                        = "lambda.handler"
  memory_size                    = var.api_memory_mb
  timeout                        = 29 # below API Gateway's 30 s integration limit
  reserved_concurrent_executions = var.api_reserved_concurrency == null ? -1 : var.api_reserved_concurrency
  filename                       = data.archive_file.placeholder.output_path
  source_code_hash               = data.archive_file.placeholder.output_base64sha256

  vpc_config {
    subnet_ids         = aws_subnet.private[*].id
    security_group_ids = [aws_security_group.api_lambda.id]
  }

  logging_config {
    log_format = "Text"
    log_group  = aws_cloudwatch_log_group.api.name
  }

  lifecycle {
    ignore_changes = [filename, source_code_hash, environment]
  }

  depends_on = [aws_iam_role_policy_attachment.lambda_vpc, aws_iam_role_policy.lambda]
}

resource "aws_lambda_alias" "api_live" {
  name             = "live"
  function_name    = aws_lambda_function.api.function_name
  function_version = "$LATEST"

  lifecycle {
    ignore_changes = [function_version]
  }
}

# Invoked only by deploy.sh (aws lambda invoke); it has no trigger and no URL.
resource "aws_lambda_function" "init" {
  function_name    = "${local.name}-db-init"
  description      = "CentauriKos database initialization and migrations"
  role             = aws_iam_role.lambda["init"].arn
  runtime          = "nodejs26.x"
  architectures    = ["arm64"]
  handler          = "init.handler"
  memory_size      = 1024
  timeout          = 900
  filename         = data.archive_file.placeholder.output_path
  source_code_hash = data.archive_file.placeholder.output_base64sha256

  vpc_config {
    subnet_ids         = aws_subnet.private[*].id
    security_group_ids = [aws_security_group.init_lambda.id]
  }

  logging_config {
    log_format = "Text"
    log_group  = aws_cloudwatch_log_group.init.name
  }

  lifecycle {
    ignore_changes = [filename, source_code_hash, environment]
  }

  depends_on = [aws_iam_role_policy_attachment.lambda_vpc, aws_iam_role_policy.lambda]
}
