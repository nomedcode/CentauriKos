# Two private buckets. Both are ephemeral: force_destroy lets "terraform destroy" empty them
# (scripts/deployment/destroy.sh copies media to the backup bucket first in "backup" mode).
resource "aws_s3_bucket" "frontend" {
  bucket        = "${local.name}-frontend-${local.account_id}${var.name_suffix}"
  force_destroy = true
}

resource "aws_s3_bucket" "media" {
  bucket        = "${local.name}-media-${local.account_id}${var.name_suffix}"
  force_destroy = true
}

locals {
  app_buckets = {
    frontend = aws_s3_bucket.frontend
    media    = aws_s3_bucket.media
  }
}

resource "aws_s3_bucket_public_access_block" "app" {
  for_each = local.app_buckets
  bucket   = each.value.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_ownership_controls" "app" {
  for_each = local.app_buckets
  bucket   = each.value.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "app" {
  for_each = local.app_buckets
  bucket   = each.value.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

# Browsers upload straight to S3 with a presigned POST, only from the CloudFront origin.
resource "aws_s3_bucket_cors_configuration" "media" {
  bucket = aws_s3_bucket.media.id

  cors_rule {
    allowed_origins = concat(
      ["https://${aws_cloudfront_distribution.main.domain_name}"],
      [for domain in(local.custom_domain_enabled ? [var.custom_domain] : []) : "https://${domain}"],
    )
    allowed_methods = ["POST"]
    allowed_headers = ["*"]
    max_age_seconds = 3600
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "media" {
  bucket = aws_s3_bucket.media.id

  rule {
    id     = "abort-incomplete-uploads"
    status = "Enabled"
    filter {}

    abort_incomplete_multipart_upload {
      days_after_initiation = 1
    }
  }
}

# CloudFront reads both buckets through Origin Access Control; nothing else is public.
data "aws_iam_policy_document" "app_bucket" {
  for_each = local.app_buckets

  statement {
    sid       = "CloudFrontRead"
    actions   = ["s3:GetObject"]
    resources = ["${each.value.arn}/*"]

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.main.arn]
    }
  }

  # Without ListBucket a missing object answers 403; with it, a clean 404.
  statement {
    sid       = "CloudFrontList"
    actions   = ["s3:ListBucket"]
    resources = [each.value.arn]

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.main.arn]
    }
  }

  statement {
    sid       = "DenyInsecureTransport"
    effect    = "Deny"
    actions   = ["s3:*"]
    resources = [each.value.arn, "${each.value.arn}/*"]

    principals {
      type        = "*"
      identifiers = ["*"]
    }

    condition {
      test     = "Bool"
      variable = "aws:SecureTransport"
      values   = ["false"]
    }
  }
}

resource "aws_s3_bucket_policy" "app" {
  for_each = local.app_buckets
  bucket   = each.value.id
  policy   = data.aws_iam_policy_document.app_bucket[each.key].json

  depends_on = [aws_s3_bucket_public_access_block.app]
}
