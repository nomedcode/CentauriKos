<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

if (!demo_mode()) {
    fail('Mode demo tidak aktif', 404);
}
$user = require_user('seeker');
$id = int_in('booking_id', 1);
find_booking($id, $user);

$payment = row("SELECT * FROM payments WHERE booking_id = ? AND status = 'pending' AND reference_no LIKE 'DEMO-%' ORDER BY id DESC LIMIT 1", [$id]);
if (!$payment) {
    fail('Tidak ada pembayaran demo yang menunggu', 409);
}
apply_payment((int) $payment['id'], $user['name'], 'DEMO QRIS');
ok(format_payment(row('SELECT * FROM payments WHERE id = ?', [$payment['id']])));
