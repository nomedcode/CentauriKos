<?php

function format_payment(?array $p): ?array
{
    if (!$p) {
        return null;
    }
    return [
        'id' => (int) $p['id'],
        'booking_id' => (int) $p['booking_id'],
        'partner_reference_no' => $p['partner_reference_no'],
        'qr_content' => $p['status'] === 'pending' ? $p['qr_content'] : null,
        'amount' => (int) $p['amount'],
        'status' => $p['status'],
        'expires_at' => (new DateTimeImmutable($p['expires_at']))->format(DATE_ATOM),
        'paid_at' => $p['paid_at'],
        'payer_name' => $p['payer_name'],
        'issuer_name' => $p['issuer_name'],
    ];
}

function latest_payment(int $bookingId): ?array
{
    return row('SELECT * FROM payments WHERE booking_id = ? ORDER BY id DESC LIMIT 1', [$bookingId]);
}

function reconcile_payment(array $payment): array
{
    if ($payment['status'] !== 'pending' || str_starts_with((string) $payment['reference_no'], 'DEMO-')) {
        return $payment;
    }
    if (doku_configured() && $payment['reference_no']) {
        $result = doku_query($payment['reference_no'], $payment['partner_reference_no']);
        if ($result['status'] === 'paid') {
            if ($result['amount'] !== (int) $payment['amount']) {
                throw new RuntimeException('Nominal pembayaran tidak sesuai');
            }
            apply_payment((int) $payment['id'], $result['payer_name'], $result['issuer_name']);
        } elseif ($result['status'] === 'failed') {
            q("UPDATE payments SET status = 'failed' WHERE id = ? AND status = 'pending'", [$payment['id']]);
        }
    }
    $fresh = row('SELECT * FROM payments WHERE id = ?', [$payment['id']]);
    if ($fresh['status'] === 'pending' && strtotime($fresh['expires_at']) < time() - 300) {
        q("UPDATE payments SET status = 'expired' WHERE id = ? AND status = 'pending'", [$payment['id']]);
        $fresh['status'] = 'expired';
    }
    return $fresh;
}

function apply_payment(int $paymentId, ?string $payerName, ?string $issuerName): void
{
    tx(function () use ($paymentId, $payerName, $issuerName) {
        $payment = row('SELECT * FROM payments WHERE id = ? FOR UPDATE', [$paymentId]);
        if (!$payment || $payment['status'] === 'paid') {
            return;
        }
        q("UPDATE payments SET status = 'paid', paid_at = NOW(), payer_name = ?, issuer_name = ? WHERE id = ?", [$payerName, $issuerName, $paymentId]);
        $booking = row('SELECT * FROM bookings WHERE id = ? FOR UPDATE', [$payment['booking_id']]);
        if ($booking && in_array($booking['status'], ['awaiting_payment', 'expired', 'cancelled'], true)) {
            q("UPDATE bookings SET status = 'paid', paid_at = NOW() WHERE id = ?", [$booking['id']]);
        }
    });
}
