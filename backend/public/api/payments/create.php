<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

$user = require_user('seeker');
$id = int_in('booking_id', 1);
find_booking($id, $user);

if (!doku_configured() && !demo_mode()) {
    fail('Pembayaran QRIS belum dikonfigurasi', 503);
}

foreach (rows("SELECT * FROM payments WHERE booking_id = ? AND status = 'pending' AND expires_at <= NOW()", [$id]) as $old) {
    try {
        reconcile_payment($old);
    } catch (Throwable $e) {
        error_log('reconcile old payment: ' . $e->getMessage());
    }
}
expire_overdue($id);

$payment = tx(function () use ($id) {
    $booking = row('SELECT * FROM bookings WHERE id = ? FOR UPDATE', [$id]);
    if ($booking['status'] === 'paid') {
        fail('Booking ini sudah dibayar', 409);
    }
    if ($booking['status'] !== 'awaiting_payment') {
        fail('Booking ini belum dapat dibayar', 409);
    }
    $existing = row("SELECT * FROM payments WHERE booking_id = ? AND status = 'pending' AND expires_at > NOW() ORDER BY id DESC LIMIT 1", [$id]);
    if ($existing) {
        return $existing;
    }

    $due = new DateTimeImmutable($booking['payment_due_at']);
    $expires = min(new DateTimeImmutable('+' . DOKU_QR_VALIDITY . ' seconds'), $due);
    if ($expires->getTimestamp() - time() < 60) {
        fail('Batas waktu pembayaran sudah habis', 409);
    }
    $attempt = (int) value('SELECT COUNT(*) FROM payments WHERE booking_id = ?', [$id]) + 1;
    $partnerRef = $booking['code'] . '-' . $attempt;

    if (doku_configured()) {
        try {
            $qr = doku_generate_qr($partnerRef, (int) $booking['total'], $expires);
        } catch (Throwable $e) {
            error_log((string) $e);
            fail('Gagal membuat QRIS, silakan coba lagi', 502);
        }
    } else {
        $qr = ['reference_no' => 'DEMO-' . $partnerRef, 'qr_content' => 'DEMO-QRIS|' . $partnerRef . '|' . $booking['total']];
    }

    q('INSERT INTO payments (booking_id, partner_reference_no, reference_no, qr_content, amount, expires_at) VALUES (?, ?, ?, ?, ?, ?)', [
        $id, $partnerRef, $qr['reference_no'], $qr['qr_content'], $booking['total'], $expires->format('Y-m-d H:i:s'),
    ]);
    return row('SELECT * FROM payments WHERE id = ?', [db()->lastInsertId()]);
});

ok(format_payment($payment) + ['demo' => str_starts_with((string) $payment['reference_no'], 'DEMO-')]);
