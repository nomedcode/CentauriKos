<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('POST');

$user = require_user('owner');
$id = int_in('id', 1, null, false);
$type = str_in('type', 10, true, 'Tipe kos');
if (!in_array($type, ['putra', 'putri', 'campur'], true)) {
    fail('Tipe kos tidak valid', 422);
}
$status = str_in('status', 10) ?? 'active';
if (!in_array($status, ['active', 'inactive'], true)) {
    fail('Status tidak valid', 422);
}
$fields = [
    str_in('name', 150, true, 'Nama kos'),
    $type,
    str_in('description', 5000),
    str_in('rules', 5000),
    str_in('address', 255, true, 'Alamat'),
    str_in('city', 100, true, 'Kota'),
    str_in('district', 100),
];
$facilityIds = array_values(array_unique(array_filter(array_map('intval', (array) (input()['facilities'] ?? [])))));

$id = tx(function () use ($id, $user, $fields, $status, $facilityIds) {
    if ($id) {
        $kos = row('SELECT * FROM kos WHERE id = ? AND owner_id = ?', [$id, $user['id']]);
        if (!$kos) {
            fail('Kos tidak ditemukan', 404);
        }
        $newStatus = $kos['status'] === 'suspended' ? 'suspended' : $status;
        q('UPDATE kos SET name = ?, type = ?, description = ?, rules = ?, address = ?, city = ?, district = ?, status = ? WHERE id = ?', [...$fields, $newStatus, $id]);
    } else {
        q('INSERT INTO kos (name, type, description, rules, address, city, district, status, owner_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [...$fields, $status, $user['id']]);
        $id = (int) db()->lastInsertId();
    }
    q('DELETE FROM kos_facilities WHERE kos_id = ?', [$id]);
    if ($facilityIds) {
        q('INSERT INTO kos_facilities (kos_id, facility_id) SELECT ?, id FROM facilities WHERE id IN (' . in_placeholders($facilityIds) . ')', [$id, ...$facilityIds]);
    }
    return $id;
});

ok(['id' => $id]);
