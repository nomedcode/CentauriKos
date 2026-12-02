<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('GET');

$user = require_user('owner');
ok([
    'balance' => owner_balance((int) $user['id']),
    'min_withdrawal' => (int) setting('min_withdrawal'),
    'items' => rows('SELECT * FROM withdrawals WHERE owner_id = ? ORDER BY created_at DESC', [$user['id']]),
]);
