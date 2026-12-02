<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('GET');

require_user('admin');
$where = ['1 = 1'];
$params = [];
if (in_array($role = query_str('role'), ['owner', 'seeker', 'admin'], true)) {
    $where[] = 'role = ?';
    $params[] = $role;
}
if (($term = query_str('q')) !== '') {
    $where[] = '(name LIKE ? OR email LIKE ?)';
    array_push($params, "%$term%", "%$term%");
}
ok(rows('SELECT id, role, name, email, phone, avatar, is_active, created_at FROM users WHERE ' . implode(' AND ', $where) . ' ORDER BY created_at DESC LIMIT 500', $params));
