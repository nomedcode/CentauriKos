terraform {
  # 1.11+: write-only arguments (secrets never stored in state) and S3 native state locking.
  required_version = ">= 1.11"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.75"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.9"
    }
  }

  # Bucket and region come from scripts/deployment/bootstrap.sh (-backend-config), because the
  # bucket name contains the account ID. The very first apply runs with local state, then migrates here.
  backend "s3" {
    key          = "bootstrap/terraform.tfstate"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project     = "CentauriKos"
      Environment = "demo"
      ManagedBy   = "Terraform"
    }
  }
}

data "aws_caller_identity" "current" {}

data "aws_partition" "current" {}
