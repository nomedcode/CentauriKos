<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('POST');

require_user('admin');
$status = str_in('status', 10, true);
if (!in_array($status, ['active', 'suspended'], true)) {
    fail('Status tidak valid', 422);
}
q('UPDATE kos SET status = ? WHERE id = ?', [$status, int_in('id', 1)]);
ok();
