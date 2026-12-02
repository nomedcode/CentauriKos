<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('POST');

$admin = require_user('admin');
$id = int_in('id', 1);
if ($id === (int) $admin['id']) {
    fail('Tidak dapat menonaktifkan akun sendiri', 422);
}
q('UPDATE users SET is_active = 1 - is_active WHERE id = ?', [$id]);
ok(['is_active' => (bool) value('SELECT is_active FROM users WHERE id = ?', [$id])]);
