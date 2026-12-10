data "aws_caller_identity" "current" {}

data "aws_availability_zones" "available" {
  state = "available"
}

locals {
  name       = "centaurikos"
  account_id = data.aws_caller_identity.current.account_id
  azs        = slice(data.aws_availability_zones.available.names, 0, 2)
}

# Persistent resources (alarm topic, backup bucket) from infra/bootstrap. Its state holds no secrets.
data "terraform_remote_state" "bootstrap" {
  backend = "s3"

  config = {
    bucket = "centaurikos-tfstate-${local.account_id}${var.name_suffix}"
    key    = "bootstrap/terraform.tfstate"
    region = var.region
  }
}
