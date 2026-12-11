locals {
  alerts_topic_arn = data.terraform_remote_state.bootstrap.outputs.alerts_topic_arn
  api_function     = aws_lambda_function.api.function_name
  api_id           = aws_apigatewayv2_api.http.id
  cluster_id       = aws_rds_cluster.main.cluster_identifier
}

resource "aws_cloudwatch_dashboard" "main" {
  dashboard_name = "${local.name}${var.name_suffix}"

  dashboard_body = jsonencode({
    widgets = [
      {
        type = "metric", x = 0, y = 0, width = 12, height = 6
        properties = {
          title = "API Lambda", region = var.region, stat = "Sum", period = 300
          metrics = [
            ["AWS/Lambda", "Invocations", "FunctionName", local.api_function],
            [".", "Errors", ".", "."],
            [".", "Throttles", ".", "."],
          ]
        }
      },
      {
        type = "metric", x = 12, y = 0, width = 12, height = 6
        properties = {
          title = "API Lambda duration (ms)", region = var.region, period = 300
          metrics = [
            ["AWS/Lambda", "Duration", "FunctionName", local.api_function, { stat = "Average" }],
            ["...", { stat = "Maximum" }],
          ]
        }
      },
      {
        type = "metric", x = 0, y = 6, width = 12, height = 6
        properties = {
          title = "HTTP API responses", region = var.region, stat = "Sum", period = 300
          metrics = [
            ["AWS/ApiGateway", "4xx", "ApiId", local.api_id],
            [".", "5xx", ".", "."],
          ]
        }
      },
      {
        type = "metric", x = 12, y = 6, width = 12, height = 6
        properties = {
          title = "HTTP API latency (ms)", region = var.region, period = 300
          metrics = [
            ["AWS/ApiGateway", "Latency", "ApiId", local.api_id, { stat = "p90" }],
          ]
        }
      },
      {
        type = "metric", x = 0, y = 12, width = 12, height = 6
        properties = {
          title = "Aurora capacity (ACU, 0 = paused)", region = var.region, period = 300
          metrics = [
            ["AWS/RDS", "ServerlessDatabaseCapacity", "DBClusterIdentifier", local.cluster_id, { stat = "Maximum" }],
          ]
        }
      },
      {
        type = "metric", x = 12, y = 12, width = 12, height = 6
        properties = {
          title = "Aurora connections", region = var.region, period = 300
          metrics = [
            ["AWS/RDS", "DatabaseConnections", "DBClusterIdentifier", local.cluster_id, { stat = "Maximum" }],
          ]
        }
      },
    ]
  })
}

resource "aws_cloudwatch_metric_alarm" "api_errors" {
  alarm_name          = "${local.name}-api-errors"
  alarm_description   = "The API Lambda crashed (unhandled errors)."
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  dimensions          = { FunctionName = local.api_function }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [local.alerts_topic_arn]
}

resource "aws_cloudwatch_metric_alarm" "api_throttles" {
  alarm_name          = "${local.name}-api-throttles"
  alarm_description   = "The API Lambda is being throttled (concurrency limit reached)."
  namespace           = "AWS/Lambda"
  metric_name         = "Throttles"
  dimensions          = { FunctionName = local.api_function }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [local.alerts_topic_arn]
}

resource "aws_cloudwatch_metric_alarm" "api_5xx" {
  alarm_name          = "${local.name}-api-5xx"
  alarm_description   = "The HTTP API returned 5 or more server errors in 5 minutes."
  namespace           = "AWS/ApiGateway"
  metric_name         = "5xx"
  dimensions          = { ApiId = local.api_id }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 5
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [local.alerts_topic_arn]
}

# Cost guard: if Aurora never reaches 0 ACU for 6 hours, something keeps it awake (open connections, polling).
resource "aws_cloudwatch_metric_alarm" "aurora_not_pausing" {
  alarm_name          = "${local.name}-aurora-not-pausing"
  alarm_description   = "Aurora has not paused (0 ACU) for 6 hours; it is billing compute continuously."
  namespace           = "AWS/RDS"
  metric_name         = "ServerlessDatabaseCapacity"
  dimensions          = { DBClusterIdentifier = local.cluster_id }
  statistic           = "Minimum"
  period              = 3600
  evaluation_periods  = 6
  datapoints_to_alarm = 6
  threshold           = 0
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [local.alerts_topic_arn]
}
