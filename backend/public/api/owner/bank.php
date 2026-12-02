<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

$user = require_user('owner');
q('UPDATE users SET bank_name = ?, bank_account_no = ?, bank_account_name = ? WHERE id = ?', [
    str_in('bank_name', 80, true, 'Nama bank'),
    str_in('bank_account_no', 40, true, 'No. rekening'),
    str_in('bank_account_name', 120, true, 'Nama pemilik rekening'),
    $user['id'],
]);
ok(public_user(row('SELECT * FROM users WHERE id = ?', [$user['id']])));
