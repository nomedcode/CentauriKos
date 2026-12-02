<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('GET');

require_user('admin');
$params = [];
$where = '';
if (in_array($status = query_str('status'), ['requested', 'paid', 'rejected'], true)) {
    $where = 'WHERE w.status = ?';
    $params[] = $status;
}
ok(rows("SELECT w.*, u.name AS owner_name, u.email AS owner_email FROM withdrawals w JOIN users u ON u.id = w.owner_id $where ORDER BY w.created_at DESC LIMIT 500", $params));
