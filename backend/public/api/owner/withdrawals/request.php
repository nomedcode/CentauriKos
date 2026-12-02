<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('POST');

$user = require_user('owner');
$amount = int_in('amount', 1, null, true, 'Nominal');
if (!$user['bank_name'] || !$user['bank_account_no'] || !$user['bank_account_name']) {
    fail('Lengkapi data rekening bank terlebih dahulu', 422);
}
$min = (int) setting('min_withdrawal');
if ($amount < $min) {
    fail('Minimal penarikan Rp' . number_format($min, 0, ',', '.'), 422);
}

tx(function () use ($user, $amount) {
    row('SELECT id FROM users WHERE id = ? FOR UPDATE', [$user['id']]);
    if ($amount > owner_balance((int) $user['id'])['balance']) {
        fail('Saldo tidak mencukupi', 422);
    }
    q('INSERT INTO withdrawals (owner_id, amount, bank_name, bank_account_no, bank_account_name) VALUES (?, ?, ?, ?, ?)', [
        $user['id'], $amount, $user['bank_name'], $user['bank_account_no'], $user['bank_account_name'],
    ]);
});
ok();
