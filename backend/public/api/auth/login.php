<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

$email = strtolower((string) str_in('email', 190, true, 'Email'));
$password = (string) (input()['password'] ?? '');
$user = row('SELECT * FROM users WHERE email = ?', [$email]);
if (!$user || !password_verify($password, $user['password_hash'])) {
    fail('Email atau kata sandi salah', 401);
}
if (!$user['is_active']) {
    fail('Akun Anda dinonaktifkan. Hubungi admin.', 403);
}
if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
    q('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($password, PASSWORD_DEFAULT), $user['id']]);
}
login_user($user);
ok(public_user($user));
