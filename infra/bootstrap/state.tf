locals {
  account_id         = data.aws_caller_identity.current.account_id
  state_bucket_name  = "centaurikos-tfstate-${local.account_id}${var.name_suffix}"
  backup_bucket_name = "centaurikos-backups-${local.account_id}${var.name_suffix}"
}

# Terraform state for both roots (bootstrap/ and application/ keys). Locking: S3 native lockfile.
resource "aws_s3_bucket" "state" {
  bucket = local.state_bucket_name

  lifecycle {
    prevent_destroy = true
  }
}

# Database snapshot notes and media copies made by "Backup and Destroy". Survives application teardown.
resource "aws_s3_bucket" "backups" {
  bucket = local.backup_bucket_name

  lifecycle {
    prevent_destroy = true
  }
}

locals {
  persistent_buckets = {
    state   = aws_s3_bucket.state
    backups = aws_s3_bucket.backups
  }
}

resource "aws_s3_bucket_public_access_block" "persistent" {
  for_each = local.persistent_buckets
  bucket   = each.value.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_ownership_controls" "persistent" {
  for_each = local.persistent_buckets
  bucket   = each.value.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "persistent" {
  for_each = local.persistent_buckets
  bucket   = each.value.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_versioning" "state" {
  bucket = aws_s3_bucket.state.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "state" {
  bucket = aws_s3_bucket.state.id

  rule {
    id     = "expire-old-state-versions"
    status = "Enabled"
    filter {}

    noncurrent_version_expiration {
      noncurrent_days           = 90
      newer_noncurrent_versions = 10
    }

    abort_incomplete_multipart_upload {
      days_after_initiation = 7
    }
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "backups" {
  bucket = aws_s3_bucket.backups.id

  rule {
    id     = "abort-incomplete-uploads"
    status = "Enabled"
    filter {}

    abort_incomplete_multipart_upload {
      days_after_initiation = 7
    }
  }
}

data "aws_iam_policy_document" "persistent_bucket" {
  for_each = local.persistent_buckets

  statement {
    sid     = "DenyInsecureTransport"
    effect  = "Deny"
    actions = ["s3:*"]
    resources = [
      each.value.arn,
      "${each.value.arn}/*",
    ]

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

  statement {
    sid       = "DenyBucketDeletion"
    effect    = "Deny"
    actions   = ["s3:DeleteBucket", "s3:DeleteBucketPolicy"]
    resources = [each.value.arn]

    principals {
      type        = "*"
      identifiers = ["*"]
    }
  }
}

resource "aws_s3_bucket_policy" "persistent" {
  for_each = local.persistent_buckets
  bucket   = each.value.id
  policy   = data.aws_iam_policy_document.persistent_bucket[each.key].json

  depends_on = [aws_s3_bucket_public_access_block.persistent]
}
