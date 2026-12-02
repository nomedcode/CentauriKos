<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

$role = str_in('role', 10, true, 'Peran');
if (!in_array($role, ['owner', 'seeker'], true)) {
    fail('Peran tidak valid', 422);
}
$name = str_in('name', 120, true, 'Nama');
$email = strtolower((string) str_in('email', 190, true, 'Email'));
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    fail('Format email tidak valid', 422);
}
$phone = str_in('phone', 30, true, 'No. HP');
$password = (string) (input()['password'] ?? '');
if (strlen($password) < 8) {
    fail('Kata sandi minimal 8 karakter', 422);
}
if (value('SELECT id FROM users WHERE email = ?', [$email])) {
    fail('Email sudah terdaftar', 409);
}

q('INSERT INTO users (role, name, email, phone, password_hash) VALUES (?, ?, ?, ?, ?)', [$role, $name, $email, $phone, password_hash($password, PASSWORD_DEFAULT)]);
$user = row('SELECT * FROM users WHERE id = ?', [db()->lastInsertId()]);
login_user($user);
ok(public_user($user));
