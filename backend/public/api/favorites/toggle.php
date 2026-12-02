<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

$user = require_user('seeker');
$kosId = int_in('kos_id', 1);
if (!value("SELECT id FROM kos WHERE id = ? AND status = 'active'", [$kosId])) {
    fail('Kos tidak ditemukan', 404);
}
if (value('SELECT 1 FROM favorites WHERE user_id = ? AND kos_id = ?', [$user['id'], $kosId])) {
    q('DELETE FROM favorites WHERE user_id = ? AND kos_id = ?', [$user['id'], $kosId]);
    ok(['is_favorite' => false]);
}
q('INSERT INTO favorites (user_id, kos_id) VALUES (?, ?)', [$user['id'], $kosId]);
ok(['is_favorite' => true]);
