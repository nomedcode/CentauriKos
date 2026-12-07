# Private-only VPC: no internet gateway, no NAT gateway, no interface endpoints.
# Lambda reaches Aurora inside the VPC and S3 through the free gateway endpoint. Nothing else:
# Lambda functions here cannot call public APIs (DOKU, email, ...) without an infrastructure review.
resource "aws_vpc" "main" {
  cidr_block           = "10.40.0.0/16"
  enable_dns_support   = true
  enable_dns_hostnames = true

  tags = { Name = "${local.name}-vpc" }
}

resource "aws_subnet" "private" {
  count = 2

  vpc_id            = aws_vpc.main.id
  cidr_block        = cidrsubnet(aws_vpc.main.cidr_block, 8, count.index + 1)
  availability_zone = local.azs[count.index]

  tags = { Name = "${local.name}-private-${local.azs[count.index]}" }
}

resource "aws_route_table" "private" {
  vpc_id = aws_vpc.main.id

  tags = { Name = "${local.name}-private" }
}

resource "aws_route_table_association" "private" {
  count = 2

  subnet_id      = aws_subnet.private[count.index].id
  route_table_id = aws_route_table.private.id
}

resource "aws_vpc_endpoint" "s3" {
  vpc_id            = aws_vpc.main.id
  service_name      = "com.amazonaws.${var.region}.s3"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = [aws_route_table.private.id]

  # Only the media bucket is reachable from inside the VPC.
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = "*"
      Action    = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:ListBucket"]
      Resource  = [aws_s3_bucket.media.arn, "${aws_s3_bucket.media.arn}/*"]
    }]
  })

  tags = { Name = "${local.name}-s3" }
}

data "aws_ec2_managed_prefix_list" "s3" {
  name = "com.amazonaws.${var.region}.s3"
}

resource "aws_security_group" "api_lambda" {
  name        = "${local.name}-api-lambda"
  description = "API Lambda: MySQL to Aurora, HTTPS to S3 only"
  vpc_id      = aws_vpc.main.id
}

resource "aws_security_group" "init_lambda" {
  name        = "${local.name}-init-lambda"
  description = "Database init Lambda: MySQL to Aurora, HTTPS to S3 only"
  vpc_id      = aws_vpc.main.id
}

resource "aws_security_group" "database" {
  name        = "${local.name}-database"
  description = "Aurora: MySQL only from the two Lambda security groups"
  vpc_id      = aws_vpc.main.id
}

locals {
  lambda_security_groups = {
    api  = aws_security_group.api_lambda.id
    init = aws_security_group.init_lambda.id
  }
}

resource "aws_vpc_security_group_egress_rule" "lambda_to_database" {
  for_each = local.lambda_security_groups

  security_group_id            = each.value
  referenced_security_group_id = aws_security_group.database.id
  ip_protocol                  = "tcp"
  from_port                    = 3306
  to_port                      = 3306
}

resource "aws_vpc_security_group_egress_rule" "lambda_to_s3" {
  for_each = local.lambda_security_groups

  security_group_id = each.value
  prefix_list_id    = data.aws_ec2_managed_prefix_list.s3.id
  ip_protocol       = "tcp"
  from_port         = 443
  to_port           = 443
}

resource "aws_vpc_security_group_ingress_rule" "database_from_lambda" {
  for_each = local.lambda_security_groups

  security_group_id            = aws_security_group.database.id
  referenced_security_group_id = each.value
  ip_protocol                  = "tcp"
  from_port                    = 3306
  to_port                      = 3306
}
