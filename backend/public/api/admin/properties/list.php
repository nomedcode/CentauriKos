<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('GET');

require_user('admin');
$params = [];
$where = '';
if (($term = query_str('q')) !== '') {
    $where = 'WHERE k.name LIKE ? OR k.city LIKE ? OR u.name LIKE ?';
    $params = ["%$term%", "%$term%", "%$term%"];
}
ok(rows("SELECT k.id, k.name, k.type, k.city, k.status, k.created_at, u.name AS owner_name, u.email AS owner_email,
    (SELECT COUNT(*) FROM bookings b WHERE b.kos_id = k.id AND b.status = 'paid') AS paid_bookings
    FROM kos k JOIN users u ON u.id = k.owner_id $where ORDER BY k.created_at DESC LIMIT 500", $params));
