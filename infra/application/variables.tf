variable "region" {
  description = "Must match the bootstrap region."
  type        = string
  default     = "ap-southeast-3"
}

variable "restore_snapshot_identifier" {
  description = "Cluster snapshot to create the database from (restore redeployment). Only read when the cluster is created."
  type        = string
  default     = null
}

variable "aurora_version_prefix" {
  description = "Newest Aurora MySQL engine version with this prefix is used when the cluster is created. Auto-pause needs 3.08+."
  type        = string
  default     = "8.0.mysql_aurora.3"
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
