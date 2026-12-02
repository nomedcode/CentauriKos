<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('POST');

require_user('admin');
$id = int_in('id', 1);
$action = str_in('action', 10, true);
if ($action === 'paid') {
    $updated = q("UPDATE withdrawals SET status = 'paid', transfer_ref = ?, admin_note = ?, processed_at = NOW() WHERE id = ? AND status = 'requested'", [
        str_in('transfer_ref', 100, true, 'No. referensi transfer'), str_in('admin_note', 500), $id,
    ])->rowCount();
} elseif ($action === 'rejected') {
    $updated = q("UPDATE withdrawals SET status = 'rejected', admin_note = ?, processed_at = NOW() WHERE id = ? AND status = 'requested'", [
        str_in('admin_note', 500, true, 'Alasan penolakan'), $id,
    ])->rowCount();
} else {
    fail('Aksi tidak valid', 422);
}
if (!$updated) {
    fail('Penarikan sudah diproses', 409);
}
ok();
