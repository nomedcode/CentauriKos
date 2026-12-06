# Deployment secrets in SSM Parameter Store (Standard tier, SecureString with the AWS-managed key: no extra cost).
# Generated with ephemeral random_password and written with value_wo, so the values never enter Terraform state
# or plan files. They live here (not in the application root) so they survive destroy/redeploy: a restored
# snapshot still matches the master password. Bump var.secrets_version to rotate.
locals {
  generated_secrets = {
    "jwt-secret"         = 64
    "db-master-password" = 32
    "db-app-password"    = 32
    "admin-password"     = 24
    "demo-password"      = 20
  }
}

ephemeral "random_password" "secret" {
  for_each = local.generated_secrets

  length  = each.value
  special = false # alphanumeric: safe in shell, JSON and MySQL without escaping
}

resource "aws_ssm_parameter" "secret" {
  for_each = local.generated_secrets

  name             = "/centaurikos/demo/${each.key}"
  type             = "SecureString"
  tier             = "Standard"
  value_wo         = ephemeral.random_password.secret[each.key].result
  value_wo_version = var.secrets_version
}

resource "aws_ssm_parameter" "admin_email" {
  name  = "/centaurikos/demo/admin-email"
  type  = "String"
  value = var.admin_email
}
