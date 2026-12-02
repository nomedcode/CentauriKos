<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('POST');

$user = require_user('owner');
$kosId = (int) ($_POST['kos_id'] ?? 0);
if (!value('SELECT id FROM kos WHERE id = ? AND owner_id = ?', [$kosId, $user['id']])) {
    fail('Kos tidak ditemukan', 404);
}
if ((int) value('SELECT COUNT(*) FROM kos_photos WHERE kos_id = ?', [$kosId]) >= 15) {
    fail('Maksimal 15 foto per kos', 422);
}
$path = save_image($_FILES['photo'] ?? [], 'properties');
$order = (int) value('SELECT COALESCE(MAX(sort_order), 0) + 1 FROM kos_photos WHERE kos_id = ?', [$kosId]);
q('INSERT INTO kos_photos (kos_id, path, sort_order) VALUES (?, ?, ?)', [$kosId, $path, $order]);
ok(['id' => (int) db()->lastInsertId(), 'path' => $path]);
