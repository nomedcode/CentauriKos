<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('GET');

$room = row("SELECT r.* FROM room_types r JOIN kos k ON k.id = r.kos_id WHERE r.id = ? AND r.is_deleted = 0 AND k.status = 'active'", [query_int('room_type_id')]);
if (!$room) {
    fail('Tipe kamar tidak ditemukan', 404);
}
$months = min(12, max(1, query_int('months', 1)));
$start = query_str('start_date') ?: date('Y-m-d');
if (!DateTimeImmutable::createFromFormat('!Y-m-d', $start)) {
    fail('Tanggal mulai tidak valid', 422);
}
ok(quote((int) $room['price_monthly'], $months) + ['start_date' => $start, 'end_date' => add_months($start, $months)]);
