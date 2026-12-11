variable "region" {
  description = "Must match the bootstrap region."
  type        = string
  default     = "ap-southeast-3"
}

variable "name_suffix" {
  description = "Appended to account-wide names so a second region's stack can coexist. Empty = original stack."
  type        = string
  default     = ""

  validation {
    condition     = can(regex("^(-[a-z0-9]{1,8})?$", var.name_suffix))
    error_message = "Empty, or a short suffix such as -jkt."
  }
}

variable "custom_domain" {
  description = "Optional CloudFront hostname, without a scheme or path."
  type        = string
  default     = ""

  validation {
    condition     = (var.custom_domain == "") == (var.custom_domain_certificate_arn == "")
    error_message = "Set both custom_domain and custom_domain_certificate_arn, or leave both empty."
  }

  validation {
    condition     = var.custom_domain == "" || can(regex("^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$", var.custom_domain))
    error_message = "Use a lowercase hostname such as app.example.com, without a wildcard, scheme, or path."
  }
}

variable "custom_domain_certificate_arn" {
  description = "ARN of the issued us-east-1 ACM certificate covering the CloudFront hostname."
  type        = string
  default     = ""
}

variable "restore_snapshot_identifier" {
  description = "Cluster snapshot to create the database from (restore redeployment). Only read when the cluster is created."
  type        = string
  default     = null
}

variable "aurora_version_prefix" {
  description = "Full Aurora MySQL engine version to use at cluster creation. Use a version that supports auto-pause."
  type        = string
  default     = "8.0.mysql_aurora.3.14.0"
}

variable "aurora_max_acu" {
  description = "Maximum Aurora Serverless v2 capacity."
  type        = number
  default     = 2
}

variable "aurora_seconds_until_auto_pause" {
  description = "Idle time before Aurora pauses at 0 ACU (300-86400)."
  type        = number
  default     = 300
}

variable "api_memory_mb" {
  description = "API Lambda memory."
  type        = number
  default     = 1024
}

variable "api_reserved_concurrency" {
  description = "Reserved concurrency for the API Lambda. Null = unreserved (new accounts often have a total quota of 10, and AWS keeps 10 unreserved)."
  type        = number
  default     = null
}

variable "api_throttle_rate" {
  description = "API Gateway steady-state requests per second (applies to every entry point, including the direct execute-api URL)."
  type        = number
  default     = 20
}

variable "api_throttle_burst" {
  description = "API Gateway burst limit."
  type        = number
  default     = 40
}

variable "log_retention_days" {
  type    = number
  default = 7
}
