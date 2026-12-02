<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

$user = require_user('owner');
$id = int_in('id', 1);
find_booking($id, $user);

tx(function () use ($id) {
    $booking = row('SELECT * FROM bookings WHERE id = ? FOR UPDATE', [$id]);
    if ($booking['status'] !== 'pending') {
        fail('Booking ini tidak menunggu persetujuan', 409);
    }
    $room = row('SELECT * FROM room_types WHERE id = ? FOR UPDATE', [$booking['room_type_id']]);
    if (available_units($room) < 1) {
        fail('Tidak ada kamar tersisa untuk tipe ini', 409);
    }
    $hours = max(1, (int) setting('payment_window_hours'));
    q("UPDATE bookings SET status = 'awaiting_payment', approved_at = NOW(), payment_due_at = NOW() + INTERVAL $hours HOUR WHERE id = ?", [$id]);
});

ok(format_booking(find_booking($id, $user)));
