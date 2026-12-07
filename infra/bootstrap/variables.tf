variable "region" {
  description = "AWS region for every CentauriKos resource (CloudFront and Budgets are global)."
  type        = string
  default     = "ap-southeast-3"
}

variable "github_repository" {
  description = "Immutable owner@owner-id/repo@repo-id in the GitHub OIDC subject."
  type        = string
  default     = "nomedcode@70189601/CentauriKos@1480237325"
}

variable "github_environment" {
  description = "Protected GitHub environment whose jobs may assume the deploy role."
  type        = string
  default     = "aws-demo"
}

variable "existing_github_oidc_provider_arn" {
  description = "ARN of an account-wide GitHub OIDC provider that already exists. Empty = create one here. bootstrap.sh detects this."
  type        = string
  default     = ""
}

variable "alert_email" {
  description = "Email for budget alerts and CloudWatch alarms (each subscription must be confirmed once)."
  type        = string
}

variable "admin_email" {
  description = "Email of the admin account seeded on a fresh deployment."
  type        = string
  default     = "admin@centaurikos.local"
}

variable "budget_limit_usd" {
  description = "Monthly budget. Alerts fire at each threshold below (actual spend) and when the forecast passes the limit."
  type        = number
  default     = 10
}

variable "budget_alert_thresholds_usd" {
  description = "Actual-spend alert thresholds in USD."
  type        = list(number)
  default     = [3, 5, 10]
}

variable "secrets_version" {
  description = "Bump to generate and store new secrets (rotation). Rotating the DB master password also needs an application deploy."
  type        = number
  default     = 1
}
