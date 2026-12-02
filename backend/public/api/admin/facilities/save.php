<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('POST');

require_user('admin');
$id = int_in('id', 1, null, false);
$name = str_in('name', 80, true, 'Nama fasilitas');
$icon = str_in('icon', 60) ?? 'check_circle';
if (!preg_match('/^[a-z0-9_]+$/', $icon)) {
    fail('Nama ikon tidak valid', 422);
}
if (value('SELECT id FROM facilities WHERE name = ? AND id <> ?', [$name, $id ?? 0])) {
    fail('Fasilitas sudah ada', 409);
}
if ($id) {
    q('UPDATE facilities SET name = ?, icon = ? WHERE id = ?', [$name, $icon, $id]);
} else {
    q('INSERT INTO facilities (name, icon) VALUES (?, ?)', [$name, $icon]);
}
ok();
