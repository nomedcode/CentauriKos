<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('POST');

$user = require_user('owner');
$kosId = int_in('kos_id', 1);
if (!value('SELECT id FROM kos WHERE id = ? AND owner_id = ?', [$kosId, $user['id']])) {
    fail('Kos tidak ditemukan', 404);
}
foreach (array_values((array) (input()['ids'] ?? [])) as $i => $photoId) {
    q('UPDATE kos_photos SET sort_order = ? WHERE id = ? AND kos_id = ?', [$i, (int) $photoId, $kosId]);
}
ok();
