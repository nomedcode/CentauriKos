<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

$user = require_user('owner');
$id = int_in('id', 1);
$reason = str_in('reason', 500, true, 'Alasan');
find_booking($id, $user);

$updated = q("UPDATE bookings SET status = 'rejected', reject_reason = ? WHERE id = ? AND status = 'pending'", [$reason, $id])->rowCount();
if (!$updated) {
    fail('Booking ini tidak menunggu persetujuan', 409);
}
ok(format_booking(find_booking($id, $user)));
