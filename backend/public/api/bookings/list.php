<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('GET');

$user = require_user('seeker', 'owner', 'admin');
expire_overdue();

$where = [];
$params = [];
if ($user['role'] === 'seeker') {
    $where[] = 'b.seeker_id = ?';
    $params[] = $user['id'];
} elseif ($user['role'] === 'owner') {
    $where[] = 'k.owner_id = ?';
    $params[] = $user['id'];
}
$statuses = ['pending', 'awaiting_payment', 'paid', 'rejected', 'cancelled', 'expired'];
if (in_array($status = query_str('status'), $statuses, true)) {
    $where[] = 'b.status = ?';
    $params[] = $status;
}
if (($kosId = query_int('kos_id')) > 0) {
    $where[] = 'b.kos_id = ?';
    $params[] = $kosId;
}
if (($term = query_str('q')) !== '') {
    $where[] = '(b.code LIKE ? OR k.name LIKE ? OR s.name LIKE ?)';
    array_push($params, "%$term%", "%$term%", "%$term%");
}

$sql = booking_select() . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY b.created_at DESC LIMIT 200';
ok(array_map('format_booking', rows($sql, $params)));
