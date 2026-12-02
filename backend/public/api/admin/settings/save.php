<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('POST');

require_user('admin');
$fee = input()['platform_fee_percent'] ?? null;
if (!is_numeric($fee) || $fee < 0 || $fee > 50) {
    fail('Platform fee harus 0 sampai 50 persen', 422);
}
$values = [
    'platform_fee_percent' => (string) round((float) $fee, 2),
    'payment_window_hours' => (string) int_in('payment_window_hours', 1, 168, true, 'Batas waktu pembayaran'),
    'min_withdrawal' => (string) int_in('min_withdrawal', 10000, 100000000, true, 'Minimal penarikan'),
];
foreach ($values as $key => $val) {
    q('INSERT INTO settings (`key`, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)', [$key, $val]);
}
ok($values);
