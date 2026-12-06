-- Convert DATETIME columns from Asia/Jakarta wall-clock time (UTC+7) to UTC.
-- Run ONCE on databases created before 2026-12-06. New installs are already UTC.
-- DATE columns (bookings.start_date / end_date) are calendar dates and stay as they are.
START TRANSACTION;
UPDATE users SET created_at = created_at - INTERVAL 7 HOUR;
UPDATE kos SET created_at = created_at - INTERVAL 7 HOUR, updated_at = updated_at - INTERVAL 7 HOUR;
UPDATE bookings SET
  created_at = created_at - INTERVAL 7 HOUR,
  approved_at = approved_at - INTERVAL 7 HOUR,
  payment_due_at = payment_due_at - INTERVAL 7 HOUR,
  paid_at = paid_at - INTERVAL 7 HOUR;
UPDATE payments SET
  created_at = created_at - INTERVAL 7 HOUR,
  expires_at = expires_at - INTERVAL 7 HOUR,
  paid_at = paid_at - INTERVAL 7 HOUR;
UPDATE reviews SET created_at = created_at - INTERVAL 7 HOUR;
UPDATE favorites SET created_at = created_at - INTERVAL 7 HOUR;
UPDATE withdrawals SET created_at = created_at - INTERVAL 7 HOUR, processed_at = processed_at - INTERVAL 7 HOUR;
UPDATE newsletter_subscribers SET created_at = created_at - INTERVAL 7 HOUR;
COMMIT;
