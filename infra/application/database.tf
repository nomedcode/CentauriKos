data "aws_rds_engine_version" "aurora" {
  engine  = "aurora-mysql"
  version = var.aurora_version_prefix
  latest  = true
}

# Master password: generated in infra/bootstrap, read here only as an ephemeral value and sent
# write-only, so it is never stored in this root's state or plan.
ephemeral "aws_ssm_parameter" "db_master_password" {
  arn             = "arn:aws:ssm:${var.region}:${local.account_id}:parameter/centaurikos/demo/db-master-password"
  with_decryption = true
}

resource "aws_db_subnet_group" "main" {
  name       = "${local.name}-database"
  subnet_ids = aws_subnet.private[*].id
}

resource "aws_rds_cluster_parameter_group" "main" {
  name   = "${local.name}-aurora-mysql"
  family = data.aws_rds_engine_version.aurora.parameter_group_family

  parameter {
    name  = "require_secure_transport"
    value = "ON"
  }
}

resource "aws_rds_cluster" "main" {
  cluster_identifier              = "${local.name}-aurora"
  engine                          = "aurora-mysql"
  engine_mode                     = "provisioned"
  engine_version                  = data.aws_rds_engine_version.aurora.version
  database_name                   = "kost"
  master_username                 = "ckadmin"
  master_password_wo              = ephemeral.aws_ssm_parameter.db_master_password.value
  master_password_wo_version      = data.terraform_remote_state.bootstrap.outputs.secrets_version
  db_subnet_group_name            = aws_db_subnet_group.main.name
  db_cluster_parameter_group_name = aws_rds_cluster_parameter_group.main.name
  vpc_security_group_ids          = [aws_security_group.database.id]
  storage_type                    = "aurora" # Aurora Standard
  storage_encrypted               = true
  backup_retention_period         = 1
  preferred_backup_window         = "18:00-19:00" # 01:00-02:00 WIB
  copy_tags_to_snapshot           = true
  snapshot_identifier             = var.restore_snapshot_identifier

  # Ephemeral by design: scripts/deployment/destroy.sh takes an explicit snapshot in "backup" mode
  # and verifies it before Terraform deletes anything.
  deletion_protection = false
  skip_final_snapshot = true

  serverlessv2_scaling_configuration {
    min_capacity             = 0
    max_capacity             = var.aurora_max_acu
    seconds_until_auto_pause = var.aurora_seconds_until_auto_pause
  }

  lifecycle {
    # A restore snapshot only matters at creation; changing it later must never replace (delete) the cluster.
    # AWS applies minor engine upgrades itself.
    ignore_changes = [snapshot_identifier, engine_version]

    precondition {
      condition     = tonumber(split(".", trimprefix(data.aws_rds_engine_version.aurora.version, "8.0.mysql_aurora."))[1]) >= 8
      error_message = "Aurora MySQL 3.08 or newer is required for scaling to 0 ACU."
    }
  }
}

# One writer, no readers.
resource "aws_rds_cluster_instance" "writer" {
  identifier                 = "${local.name}-aurora-writer"
  cluster_identifier         = aws_rds_cluster.main.id
  instance_class             = "db.serverless"
  engine                     = aws_rds_cluster.main.engine
  engine_version             = aws_rds_cluster.main.engine_version
  publicly_accessible        = false
  auto_minor_version_upgrade = true

  lifecycle {
    ignore_changes = [engine_version]
  }
}
