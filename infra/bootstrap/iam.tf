locals {
  deploy_role_name = "centaurikos-github-deploy"
  region           = var.region
  arn_prefix       = "arn:${data.aws_partition.current.partition}"
}

# Only jobs that run in the protected GitHub environment of this exact repository can assume the role.
# With `environment:` in a job, GitHub's OIDC subject is repo:<owner>/<repo>:environment:<name>
# (the branch is not part of it), so deployments are limited to main by the environment's branch policy.
data "aws_iam_policy_document" "deploy_trust" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [local.github_oidc_provider_arn]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = ["repo:${var.github_repository}:environment:${var.github_environment}"]
    }
  }
}

resource "aws_iam_role" "deploy" {
  name                 = local.deploy_role_name
  description          = "Deploys and destroys the CentauriKos application infrastructure from GitHub Actions."
  assume_role_policy   = data.aws_iam_policy_document.deploy_trust.json
  max_session_duration = 7200
}

# Scoped by name prefix (centaurikos-*) where the service supports it, otherwise by region.
# CloudFront and the VPC/RDS create calls cannot be scoped by name before the resource exists.
data "aws_iam_policy_document" "deploy" {
  statement {
    sid       = "TerraformStateList"
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.state.arn]
  }

  statement {
    sid       = "TerraformStateApplication"
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["${aws_s3_bucket.state.arn}/application/*"]
  }

  statement {
    sid       = "TerraformStateBootstrapReadOnly"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.state.arn}/bootstrap/*"]
  }

  statement {
    sid       = "Backups"
    actions   = ["s3:ListBucket", "s3:GetObject", "s3:PutObject"]
    resources = [aws_s3_bucket.backups.arn, "${aws_s3_bucket.backups.arn}/*"]
  }

  statement {
    sid     = "ApplicationBuckets"
    actions = ["s3:*"]
    resources = [
      "${local.arn_prefix}:s3:::centaurikos-frontend-*",
      "${local.arn_prefix}:s3:::centaurikos-media-*",
    ]
  }

  statement {
    sid     = "ReadSecrets"
    actions = ["ssm:GetParameter", "ssm:GetParameters"]
    resources = [
      "${local.arn_prefix}:ssm:${local.region}:${local.account_id}:parameter/centaurikos/*",
    ]
  }

  statement {
    sid       = "DecryptSecrets"
    actions   = ["kms:Decrypt"]
    resources = ["*"]

    condition {
      test     = "StringEquals"
      variable = "kms:ViaService"
      values   = ["ssm.${local.region}.amazonaws.com"]
    }
  }

  statement {
    sid       = "LambdaFunctions"
    actions   = ["lambda:*"]
    resources = ["${local.arn_prefix}:lambda:${local.region}:${local.account_id}:function:centaurikos-*"]
  }

  statement {
    sid       = "LambdaRead"
    actions   = ["lambda:GetAccountSettings", "lambda:ListFunctions"]
    resources = ["*"]
  }

  statement {
    sid = "ApplicationRoles"
    actions = [
      "iam:CreateRole", "iam:DeleteRole", "iam:GetRole", "iam:UpdateRole", "iam:UpdateAssumeRolePolicy",
      "iam:TagRole", "iam:UntagRole", "iam:ListRoleTags",
      "iam:PutRolePolicy", "iam:GetRolePolicy", "iam:DeleteRolePolicy", "iam:ListRolePolicies",
      "iam:AttachRolePolicy", "iam:DetachRolePolicy", "iam:ListAttachedRolePolicies", "iam:ListInstanceProfilesForRole",
    ]
    resources = ["${local.arn_prefix}:iam::${local.account_id}:role/centaurikos-lambda-*"]
  }

  statement {
    sid       = "PassApplicationRolesToLambda"
    actions   = ["iam:PassRole"]
    resources = ["${local.arn_prefix}:iam::${local.account_id}:role/centaurikos-lambda-*"]

    condition {
      test     = "StringEquals"
      variable = "iam:PassedToService"
      values   = ["lambda.amazonaws.com"]
    }
  }

  statement {
    sid       = "RdsServiceLinkedRole"
    actions   = ["iam:CreateServiceLinkedRole"]
    resources = ["*"]

    condition {
      test     = "StringEquals"
      variable = "iam:AWSServiceName"
      values   = ["rds.amazonaws.com"]
    }
  }

  statement {
    sid = "Networking"
    actions = [
      "ec2:Describe*", "ec2:CreateTags", "ec2:DeleteTags",
      "ec2:CreateVpc", "ec2:DeleteVpc", "ec2:ModifyVpcAttribute",
      "ec2:CreateSubnet", "ec2:DeleteSubnet", "ec2:ModifySubnetAttribute",
      "ec2:CreateRouteTable", "ec2:DeleteRouteTable", "ec2:AssociateRouteTable", "ec2:DisassociateRouteTable",
      "ec2:CreateSecurityGroup", "ec2:DeleteSecurityGroup",
      "ec2:AuthorizeSecurityGroupIngress", "ec2:AuthorizeSecurityGroupEgress",
      "ec2:RevokeSecurityGroupIngress", "ec2:RevokeSecurityGroupEgress",
      "ec2:ModifySecurityGroupRules", "ec2:UpdateSecurityGroupRuleDescriptionsIngress", "ec2:UpdateSecurityGroupRuleDescriptionsEgress",
      "ec2:CreateVpcEndpoint", "ec2:DeleteVpcEndpoints", "ec2:ModifyVpcEndpoint",
      "ec2:GetManagedPrefixListEntries",
    ]
    resources = ["*"]

    condition {
      test     = "StringEquals"
      variable = "aws:RequestedRegion"
      values   = [local.region]
    }
  }

  statement {
    sid       = "DatabaseRead"
    actions   = ["rds:Describe*", "rds:ListTagsForResource"]
    resources = ["*"]
  }

  statement {
    sid     = "Database"
    actions = ["rds:*"]
    resources = [
      "${local.arn_prefix}:rds:${local.region}:${local.account_id}:cluster:centaurikos-*",
      "${local.arn_prefix}:rds:${local.region}:${local.account_id}:db:centaurikos-*",
      "${local.arn_prefix}:rds:${local.region}:${local.account_id}:subgrp:centaurikos-*",
      "${local.arn_prefix}:rds:${local.region}:${local.account_id}:cluster-pg:centaurikos-*",
      "${local.arn_prefix}:rds:${local.region}:${local.account_id}:cluster-snapshot:centaurikos-*",
      "${local.arn_prefix}:rds:${local.region}::og:default:*",
      "${local.arn_prefix}:rds:${local.region}::pg:default.*",
    ]
  }

  statement {
    sid       = "CloudFront"
    actions   = ["cloudfront:*"]
    resources = ["*"]
  }

  statement {
    sid       = "HttpApi"
    actions   = ["apigateway:GET", "apigateway:POST", "apigateway:PUT", "apigateway:PATCH", "apigateway:DELETE", "apigateway:TagResource", "apigateway:UntagResource"]
    resources = ["${local.arn_prefix}:apigateway:${local.region}::/apis", "${local.arn_prefix}:apigateway:${local.region}::/apis/*", "${local.arn_prefix}:apigateway:${local.region}::/tags/*"]
  }

  statement {
    sid     = "Logs"
    actions = ["logs:*"]
    resources = [
      "${local.arn_prefix}:logs:${local.region}:${local.account_id}:log-group:/aws/lambda/centaurikos-*",
      "${local.arn_prefix}:logs:${local.region}:${local.account_id}:log-group:/aws/apigateway/centaurikos-*",
    ]
  }

  statement {
    sid       = "LogsRead"
    actions   = ["logs:DescribeLogGroups", "logs:ListTagsForResource", "logs:CreateLogDelivery", "logs:DeleteLogDelivery", "logs:GetLogDelivery", "logs:ListLogDeliveries", "logs:UpdateLogDelivery", "logs:PutResourcePolicy", "logs:DescribeResourcePolicies"]
    resources = ["*"]
  }

  statement {
    sid = "MonitoringResources"
    actions = [
      "cloudwatch:PutMetricAlarm", "cloudwatch:DeleteAlarms", "cloudwatch:TagResource", "cloudwatch:UntagResource",
      "cloudwatch:PutDashboard", "cloudwatch:DeleteDashboards", "cloudwatch:GetDashboard",
    ]
    resources = [
      "${local.arn_prefix}:cloudwatch:${local.region}:${local.account_id}:alarm:centaurikos-*",
      "${local.arn_prefix}:cloudwatch::${local.account_id}:dashboard/centaurikos-*",
    ]
  }

  statement {
    sid       = "MonitoringRead"
    actions   = ["cloudwatch:DescribeAlarms", "cloudwatch:ListTagsForResource", "cloudwatch:GetMetricData", "cloudwatch:GetMetricStatistics", "cloudwatch:ListMetrics"]
    resources = ["*"]
  }

  statement {
    sid       = "AlertsTopicRead"
    actions   = ["sns:GetTopicAttributes", "sns:ListTagsForResource"]
    resources = [aws_sns_topic.alerts.arn]
  }

  # The role must never be able to change its own permissions or the persistent resources.
  statement {
    sid    = "ProtectBootstrap"
    effect = "Deny"
    actions = [
      "iam:*",
    ]
    resources = [
      aws_iam_role.deploy.arn,
      local.github_oidc_provider_arn,
    ]
  }

  statement {
    sid       = "ProtectPersistentBuckets"
    effect    = "Deny"
    actions   = ["s3:DeleteBucket", "s3:PutBucketPolicy", "s3:DeleteBucketPolicy", "s3:PutLifecycleConfiguration", "s3:PutBucketVersioning"]
    resources = [aws_s3_bucket.state.arn, aws_s3_bucket.backups.arn]
  }
}

resource "aws_iam_role_policy" "deploy" {
  name   = "deploy-application"
  role   = aws_iam_role.deploy.id
  policy = data.aws_iam_policy_document.deploy.json
}
