<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

$user = require_user('seeker');
$id = int_in('id', 1);
$booking = find_booking($id, $user);
if (!in_array($booking['status'], ['pending', 'awaiting_payment'], true)) {
    fail('Booking ini tidak dapat dibatalkan', 409);
}
foreach (rows("SELECT * FROM payments WHERE booking_id = ? AND status = 'pending'", [$id]) as $payment) {
    reconcile_payment($payment);
}
$updated = q("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status IN ('pending','awaiting_payment')", [$id])->rowCount();
if (!$updated) {
    fail('Booking sudah dibayar atau berubah status', 409);
}
q("UPDATE payments SET status = 'expired' WHERE booking_id = ? AND status = 'pending'", [$id]);
ok(format_booking(find_booking($id, $user)));
