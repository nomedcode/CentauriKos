<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

$user = require_user('seeker', 'owner', 'admin');
$id = int_in('booking_id', 1);
find_booking($id, $user);

$payment = latest_payment($id);
if ($payment && $payment['status'] === 'pending') {
    try {
        $payment = reconcile_payment($payment);
    } catch (Throwable $e) {
        error_log('reconcile: ' . $e->getMessage());
    }
}
expire_overdue($id);

$booking = find_booking($id, $user);
ok([
    'booking_status' => $booking['status'],
    'payment' => format_payment(latest_payment($id)),
]);
