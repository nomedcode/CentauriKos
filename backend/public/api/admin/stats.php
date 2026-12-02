<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('GET');

require_user('admin');
ok([
    'owners' => (int) value("SELECT COUNT(*) FROM users WHERE role = 'owner'"),
    'seekers' => (int) value("SELECT COUNT(*) FROM users WHERE role = 'seeker'"),
    'kos' => (int) value("SELECT COUNT(*) FROM kos WHERE status = 'active'"),
    'paid_bookings' => (int) value("SELECT COUNT(*) FROM bookings WHERE status = 'paid'"),
    'gmv' => (int) value("SELECT COALESCE(SUM(total), 0) FROM bookings WHERE status = 'paid'"),
    'fee_revenue' => (int) value("SELECT COALESCE(SUM(platform_fee), 0) FROM bookings WHERE status = 'paid'"),
    'pending_withdrawals' => (int) value("SELECT COUNT(*) FROM withdrawals WHERE status = 'requested'"),
    'pending_withdrawal_amount' => (int) value("SELECT COALESCE(SUM(amount), 0) FROM withdrawals WHERE status = 'requested'"),
]);
