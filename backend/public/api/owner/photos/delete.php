<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('POST');

$user = require_user('owner');
$photo = row('SELECT p.* FROM kos_photos p JOIN kos k ON k.id = p.kos_id WHERE p.id = ? AND k.owner_id = ?', [int_in('id', 1), $user['id']]);
if (!$photo) {
    fail('Foto tidak ditemukan', 404);
}
q('DELETE FROM kos_photos WHERE id = ?', [$photo['id']]);
delete_upload($photo['path']);
ok();
