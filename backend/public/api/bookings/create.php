<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

$user = require_user('seeker');
$roomId = int_in('room_type_id', 1, null, true, 'Tipe kamar');
$months = int_in('months', 1, 12, true, 'Durasi');
$start = str_in('start_date', 10, true, 'Tanggal mulai');
$note = str_in('note', 1000);

$startDate = DateTimeImmutable::createFromFormat('!Y-m-d', $start);
if (!$startDate || $startDate->format('Y-m-d') !== $start) {
    fail('Tanggal mulai tidak valid', 422);
}
$today = new DateTimeImmutable('today');
if ($startDate < $today || $startDate > $today->modify('+90 days')) {
    fail('Tanggal mulai harus antara hari ini dan 90 hari ke depan', 422);
}

$room = row("SELECT r.*, k.owner_id FROM room_types r JOIN kos k ON k.id = r.kos_id JOIN users u ON u.id = k.owner_id
    WHERE r.id = ? AND r.is_deleted = 0 AND k.status = 'active' AND u.is_active = 1", [$roomId]);
if (!$room) {
    fail('Tipe kamar tidak ditemukan', 404);
}
if (available_units($room) < 1) {
    fail('Kamar tipe ini sedang penuh', 409);
}
if (value("SELECT id FROM bookings WHERE seeker_id = ? AND kos_id = ? AND status IN ('pending','awaiting_payment')", [$user['id'], $room['kos_id']])) {
    fail('Anda masih memiliki pengajuan aktif di kos ini', 409);
}

$quote = quote((int) $room['price_monthly'], $months);
$code = 'KS' . date('ymd') . strtoupper(random_code(4));
q('INSERT INTO bookings (code, seeker_id, kos_id, room_type_id, start_date, months, end_date, price_monthly, subtotal, fee_percent, platform_fee, total, note)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
    $code, $user['id'], $room['kos_id'], $roomId, $start, $months, add_months($start, $months),
    $quote['price_monthly'], $quote['subtotal'], $quote['fee_percent'], $quote['platform_fee'], $quote['total'], $note,
]);

ok(format_booking(find_booking((int) db()->lastInsertId(), $user)));
