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
$regionCode = str_in('region_code', 13);
$region = region_path($regionCode);
if (!$region) {
    fail('Pilih provinsi, kota/kabupaten, kecamatan, dan kelurahan/desa', 422);
}
$postalCode = str_in('postal_code', 10);
if ($postalCode !== null && !preg_match('/^\d{5}$/', $postalCode)) {
    fail('Kode pos harus 5 digit angka', 422);
}
$fields = [
    str_in('name', 150, true, 'Nama kos'),
    $type,
    str_in('description', 5000),
    str_in('rules', 5000),
    str_in('address', 255, true, 'Alamat jalan'),
    $region['province'],
    $region['city'],
    $region['district'],
    $region['village'],
    $postalCode,
    $regionCode,
];
$facilityIds = array_values(array_unique(array_filter(array_map('intval', (array) (input()['facilities'] ?? [])))));

$id = tx(function () use ($id, $user, $fields, $status, $facilityIds) {
    if ($id) {
        $kos = row('SELECT * FROM kos WHERE id = ? AND owner_id = ?', [$id, $user['id']]);
        if (!$kos) {
            fail('Kos tidak ditemukan', 404);
        }
        $newStatus = $kos['status'] === 'suspended' ? 'suspended' : $status;
        q('UPDATE kos SET name = ?, type = ?, description = ?, rules = ?, address = ?, province = ?, city = ?, district = ?, village = ?, postal_code = ?, region_code = ?, status = ? WHERE id = ?', [...$fields, $newStatus, $id]);
    } else {
        q('INSERT INTO kos (name, type, description, rules, address, province, city, district, village, postal_code, region_code, status, owner_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [...$fields, $status, $user['id']]);
        $id = (int) db()->lastInsertId();
    }
    q('DELETE FROM kos_facilities WHERE kos_id = ?', [$id]);
    if ($facilityIds) {
        q('INSERT INTO kos_facilities (kos_id, facility_id) SELECT ?, id FROM facilities WHERE id IN (' . in_placeholders($facilityIds) . ')', [$id, ...$facilityIds]);
    }
    return $id;
});

ok(['id' => $id]);
