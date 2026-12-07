terraform {
  required_version = ">= 1.11"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.75"
    }
    archive = {
      source  = "hashicorp/archive"
      version = "~> 2.7"
    }
  }

  # Bucket and region come from scripts/deployment/lib.sh (-backend-config): the bucket name contains the account ID.
  backend "s3" {
    key          = "application/terraform.tfstate"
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
