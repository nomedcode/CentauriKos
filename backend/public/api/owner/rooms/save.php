<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('POST');

$user = require_user('owner');
$id = int_in('id', 1, null, false);
$kosId = int_in('kos_id', 1);
if (!value('SELECT id FROM kos WHERE id = ? AND owner_id = ?', [$kosId, $user['id']])) {
    fail('Kos tidak ditemukan', 404);
}
$fields = [
    str_in('name', 100, true, 'Nama tipe kamar'),
    str_in('size', 40),
    str_in('description', 2000),
    int_in('price_monthly', 10000, 100000000, true, 'Harga per bulan'),
    int_in('total_units', 1, 1000, true, 'Jumlah kamar'),
];

if ($id) {
    $updated = q('UPDATE room_types SET name = ?, size = ?, description = ?, price_monthly = ?, total_units = ? WHERE id = ? AND kos_id = ? AND is_deleted = 0', [...$fields, $id, $kosId])->rowCount();
    if (!$updated && !value('SELECT id FROM room_types WHERE id = ? AND kos_id = ? AND is_deleted = 0', [$id, $kosId])) {
        fail('Tipe kamar tidak ditemukan', 404);
    }
} else {
    q('INSERT INTO room_types (name, size, description, price_monthly, total_units, kos_id) VALUES (?, ?, ?, ?, ?, ?)', [...$fields, $kosId]);
    $id = (int) db()->lastInsertId();
}
ok(['id' => $id]);
