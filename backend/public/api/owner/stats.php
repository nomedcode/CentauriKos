<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('GET');

$user = require_user('owner');
expire_overdue();
$uid = $user['id'];
ok([
    'kos_count' => (int) value('SELECT COUNT(*) FROM kos WHERE owner_id = ?', [$uid]),
    'total_units' => (int) value('SELECT COALESCE(SUM(r.total_units), 0) FROM room_types r JOIN kos k ON k.id = r.kos_id WHERE k.owner_id = ? AND r.is_deleted = 0', [$uid]),
    'occupied_units' => (int) value("SELECT COUNT(*) FROM bookings b JOIN kos k ON k.id = b.kos_id WHERE k.owner_id = ? AND b.status = 'paid' AND b.start_date <= CURDATE() AND b.end_date > CURDATE()", [$uid]),
    'pending_bookings' => (int) value("SELECT COUNT(*) FROM bookings b JOIN kos k ON k.id = b.kos_id WHERE k.owner_id = ? AND b.status = 'pending'", [$uid]),
] + owner_balance((int) $uid));
