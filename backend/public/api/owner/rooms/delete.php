<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('POST');

$user = require_user('owner');
$id = int_in('id', 1);
$room = row('SELECT r.* FROM room_types r JOIN kos k ON k.id = r.kos_id WHERE r.id = ? AND k.owner_id = ? AND r.is_deleted = 0', [$id, $user['id']]);
if (!$room) {
    fail('Tipe kamar tidak ditemukan', 404);
}
if (value("SELECT id FROM bookings WHERE room_type_id = ? AND (status = 'pending' OR (status IN " . OCCUPYING_STATUSES . " AND end_date > CURDATE())) LIMIT 1", [$id])) {
    fail('Tipe kamar masih memiliki booking aktif', 409);
}
q('UPDATE room_types SET is_deleted = 1 WHERE id = ?', [$id]);
ok();
