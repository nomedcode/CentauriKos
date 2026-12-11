locals {
  deploy_role_name = "centaurikos-github-deploy${var.name_suffix}"
  region           = var.region
  arn_prefix       = "arn:${data.aws_partition.current.partition}"

  # Exact names for this stack only: a prefix wildcard would also reach another suffix's stack.
  app_bucket_arns  = [for kind in ["frontend", "media"] : "${local.arn_prefix}:s3:::centaurikos-${kind}-${local.account_id}${var.name_suffix}"]
  lambda_role_arns = [for key in ["api", "init"] : "${local.arn_prefix}:iam::${local.account_id}:role/centaurikos-lambda-${key}${var.name_suffix}"]
}

# Only jobs of this exact repository, in the protected environment, on main can assume the role.
# GitHub's default subject for environment jobs has no branch, so the repository's OIDC subject template
# must include the ref (one-time setting, see docs/operations.md): the subject then looks like
# repo:<owner>@<owner-id>/<repo>@<repo-id>:environment:<name>:ref:refs/heads/main.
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
      values   = ["repo:${var.github_repository}:environment:${var.github_environment}:ref:refs/heads/main"]
    }
  }
}

resource "aws_iam_role" "deploy" {
  name                 = local.deploy_role_name
  description          = "Deploys and destroys the CentauriKos application infrastructure from GitHub Actions."
  assume_role_policy   = data.aws_iam_policy_document.deploy_trust.json
  max_session_duration = 7200
}

# Scoped by exact name (app buckets, Lambda roles) or name prefix (centaurikos-*) where the service supports it, otherwise by region.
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
    sid       = "ApplicationBuckets"
    actions   = ["s3:*"]
    resources = concat(local.app_bucket_arns, [for arn in local.app_bucket_arns : "${arn}/*"])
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

  # No function URLs, no event source mappings, no layers: only what Terraform and deploy.sh use.
  statement {
    sid = "LambdaFunctions"
    actions = [
      "lambda:Get*", "lambda:List*",
      "lambda:CreateFunction", "lambda:DeleteFunction", "lambda:UpdateFunctionCode", "lambda:UpdateFunctionConfiguration",
      "lambda:PublishVersion", "lambda:CreateAlias", "lambda:UpdateAlias", "lambda:DeleteAlias",
      "lambda:AddPermission", "lambda:RemovePermission", "lambda:InvokeFunction",
      "lambda:PutFunctionConcurrency", "lambda:DeleteFunctionConcurrency",
      "lambda:TagResource", "lambda:UntagResource",
    ]
    resources = [
      "${local.arn_prefix}:lambda:${local.region}:${local.account_id}:function:centaurikos-*",
      "${local.arn_prefix}:lambda:${local.region}:${local.account_id}:function:centaurikos-*:*",
    ]
  }

  statement {
    sid       = "LambdaRead"
    actions   = ["lambda:GetAccountSettings", "lambda:ListFunctions"]
    resources = ["*"]
  }

  # Lambda roles can only exist with the permissions boundary below, so whatever policy they get,
  # they can never do more than logs + media uploads + VPC networking (no privilege escalation).
  statement {
    sid = "ApplicationRolesRead"
    actions = [
      "iam:GetRole", "iam:GetRolePolicy", "iam:ListRolePolicies", "iam:ListAttachedRolePolicies",
      "iam:ListInstanceProfilesForRole", "iam:ListRoleTags", "iam:TagRole", "iam:UntagRole", "iam:UpdateRole", "iam:DeleteRole",
    ]
    resources = local.lambda_role_arns
  }

  statement {
    sid       = "ApplicationRolesWithBoundary"
    actions   = ["iam:CreateRole", "iam:PutRolePolicy", "iam:DeleteRolePolicy", "iam:DetachRolePolicy"]
    resources = local.lambda_role_arns

    condition {
      test     = "StringEquals"
      variable = "iam:PermissionsBoundary"
      values   = [aws_iam_policy.lambda_boundary.arn]
    }
  }

  statement {
    sid       = "ApplicationRolesAttachVpcPolicyOnly"
    actions   = ["iam:AttachRolePolicy"]
    resources = local.lambda_role_arns

    condition {
      test     = "StringEquals"
      variable = "iam:PermissionsBoundary"
      values   = [aws_iam_policy.lambda_boundary.arn]
    }

    condition {
      test     = "StringEquals"
      variable = "iam:PolicyARN"
      values   = ["${local.arn_prefix}:iam::aws:policy/service-role/AWSLambdaVPCAccessExecutionRole"]
    }
  }

  statement {
    sid       = "PassApplicationRolesToLambda"
    actions   = ["iam:PassRole"]
    resources = local.lambda_role_arns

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
    sid       = "DeleteApplicationNetworkInterfaces"
    actions   = ["ec2:DeleteNetworkInterface"]
    resources = ["${local.arn_prefix}:ec2:${local.region}:${local.account_id}:network-interface/*"]
  }

  statement {
    sid       = "DatabaseRead"
    actions   = ["rds:Describe*", "rds:ListTagsForResource"]
    resources = ["*"]
  }

  # Deliberately excludes ModifyDBClusterSnapshotAttribute (sharing snapshots with other accounts) and snapshot copy/delete.
  statement {
    sid = "Database"
    actions = [
      "rds:CreateDBCluster", "rds:ModifyDBCluster", "rds:DeleteDBCluster", "rds:RestoreDBClusterFromSnapshot",
      "rds:CreateDBInstance", "rds:ModifyDBInstance", "rds:DeleteDBInstance",
      "rds:CreateDBSubnetGroup", "rds:ModifyDBSubnetGroup", "rds:DeleteDBSubnetGroup",
      "rds:CreateDBClusterParameterGroup", "rds:ModifyDBClusterParameterGroup", "rds:DeleteDBClusterParameterGroup",
      "rds:ResetDBClusterParameterGroup", "rds:CreateDBClusterSnapshot",
      "rds:AddTagsToResource", "rds:RemoveTagsFromResource",
    ]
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

  # CloudFront ids are random, so resources can't be scoped by name; actions are limited instead.
  statement {
    sid = "CloudFront"
    actions = [
      "cloudfront:Get*", "cloudfront:List*", "cloudfront:Describe*",
      "cloudfront:CreateDistribution", "cloudfront:UpdateDistribution", "cloudfront:DeleteDistribution",
      "cloudfront:CreateOriginAccessControl", "cloudfront:UpdateOriginAccessControl", "cloudfront:DeleteOriginAccessControl",
      "cloudfront:CreateFunction", "cloudfront:UpdateFunction", "cloudfront:PublishFunction", "cloudfront:DeleteFunction",
      "cloudfront:CreateInvalidation", "cloudfront:TagResource", "cloudfront:UntagResource",
    ]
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
      "${local.arn_prefix}:cloudwatch::${local.account_id}:dashboard/centaurikos",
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
      aws_iam_policy.lambda_boundary.arn,
    ]
  }

  statement {
    sid       = "KeepLambdaBoundary"
    effect    = "Deny"
    actions   = ["iam:DeleteRolePermissionsBoundary", "iam:PutRolePermissionsBoundary", "iam:UpdateAssumeRolePolicy"]
    resources = ["${local.arn_prefix}:iam::${local.account_id}:role/centaurikos-lambda-*"]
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

# Upper limit for the application's Lambda roles (infra/application/iam.tf attaches it as permissions boundary).
data "aws_iam_policy_document" "lambda_boundary" {
  statement {
    sid       = "Logs"
    actions   = ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${local.arn_prefix}:logs:${local.region}:${local.account_id}:log-group:/aws/lambda/centaurikos-*"]
  }

  statement {
    sid = "VpcNetworkInterfaces"
    actions = [
      "ec2:CreateNetworkInterface", "ec2:DeleteNetworkInterface", "ec2:DescribeNetworkInterfaces",
      "ec2:DescribeSubnets", "ec2:AssignPrivateIpAddresses", "ec2:UnassignPrivateIpAddresses",
    ]
    resources = ["*"]
  }

  statement {
    sid       = "MediaObjects"
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["${local.arn_prefix}:s3:::centaurikos-media-${local.account_id}${var.name_suffix}/uploads/*"]
  }

  statement {
    sid       = "MediaList"
    actions   = ["s3:ListBucket"]
    resources = ["${local.arn_prefix}:s3:::centaurikos-media-${local.account_id}${var.name_suffix}"]
  }
}

resource "aws_iam_policy" "lambda_boundary" {
  name        = "centaurikos-lambda-boundary${var.name_suffix}"
  description = "Permissions boundary for CentauriKos Lambda roles: logs, media uploads, VPC networking only."
  policy      = data.aws_iam_policy_document.lambda_boundary.json
}
