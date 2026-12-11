data "aws_iam_policy_document" "lambda_trust" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

locals {
  lambda_roles = {
    api  = aws_cloudwatch_log_group.api.arn
    init = aws_cloudwatch_log_group.init.arn
  }
}

resource "aws_iam_role" "lambda" {
  for_each = local.lambda_roles

  name                 = "${local.name}-lambda-${each.key}${var.name_suffix}"
  assume_role_policy   = data.aws_iam_policy_document.lambda_trust.json
  permissions_boundary = data.terraform_remote_state.bootstrap.outputs.lambda_permissions_boundary_arn
}

# ENI management for running inside the VPC.
resource "aws_iam_role_policy_attachment" "lambda_vpc" {
  for_each = local.lambda_roles

  role       = aws_iam_role.lambda[each.key].name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaVPCAccessExecutionRole"
}

# Own log group, and uploaded images under uploads/ in the media bucket. No database or SSM permissions:
# credentials are injected at deploy time and the functions have no route to the SSM API anyway.
data "aws_iam_policy_document" "lambda" {
  for_each = local.lambda_roles

  statement {
    sid       = "Logs"
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${each.value}:*"]
  }

  statement {
    sid       = "MediaObjects"
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["${aws_s3_bucket.media.arn}/uploads/*"]
  }

  # Lets a missing object read as 404 (not 403), which the upload check relies on.
  statement {
    sid       = "MediaList"
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.media.arn]

    condition {
      test     = "StringLike"
      variable = "s3:prefix"
      values   = ["uploads/*"]
    }
  }
}

resource "aws_iam_role_policy" "lambda" {
  for_each = local.lambda_roles

  name   = "app"
  role   = aws_iam_role.lambda[each.key].id
  policy = data.aws_iam_policy_document.lambda[each.key].json
}
