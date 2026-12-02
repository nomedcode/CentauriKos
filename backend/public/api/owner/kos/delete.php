<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('POST');

$user = require_user('owner');
$id = int_in('id', 1);
if (!value('SELECT id FROM kos WHERE id = ? AND owner_id = ?', [$id, $user['id']])) {
    fail('Kos tidak ditemukan', 404);
}
if (value('SELECT id FROM bookings WHERE kos_id = ? LIMIT 1', [$id])) {
    fail('Kos yang sudah memiliki riwayat booking tidak dapat dihapus. Nonaktifkan saja.', 409);
}
foreach (rows('SELECT path FROM kos_photos WHERE kos_id = ?', [$id]) as $photo) {
    delete_upload($photo['path']);
}
q('DELETE FROM kos WHERE id = ?', [$id]);
ok();
