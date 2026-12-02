<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

$user = require_user();
$name = str_in('name', 120, true, 'Nama');
$phone = str_in('phone', 30, true, 'No. HP');
$newPassword = (string) (input()['new_password'] ?? '');

if ($newPassword !== '') {
    if (!password_verify((string) (input()['current_password'] ?? ''), $user['password_hash'])) {
        fail('Kata sandi saat ini salah', 422);
    }
    if (strlen($newPassword) < 8) {
        fail('Kata sandi baru minimal 8 karakter', 422);
    }
    q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($newPassword, PASSWORD_DEFAULT), $user['id']]);
}

q('UPDATE users SET name = ?, phone = ? WHERE id = ?', [$name, $phone, $user['id']]);
ok(public_user(row('SELECT * FROM users WHERE id = ?', [$user['id']])));
