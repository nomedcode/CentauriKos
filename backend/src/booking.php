<?php

const OCCUPYING_STATUSES = "('awaiting_payment','paid')";

function add_months(string $date, int $months): string
{
    $start = new DateTimeImmutable($date);
    $target = $start->modify('first day of this month')->modify("+$months months");
    $day = min((int) $start->format('j'), (int) $target->format('t'));
    return $target->setDate((int) $target->format('Y'), (int) $target->format('n'), $day)->format('Y-m-d');
}

function quote(int $priceMonthly, int $months): array
{
    $feePercent = (float) setting('platform_fee_percent');
    $subtotal = $priceMonthly * $months;
    $fee = (int) round($subtotal * $feePercent / 100);
    return [
        'price_monthly' => $priceMonthly,
        'months' => $months,
        'subtotal' => $subtotal,
        'fee_percent' => $feePercent,
        'platform_fee' => $fee,
        'total' => $subtotal + $fee,
    ];
}

function occupied_units(int $roomTypeId): int
{
    return (int) value('SELECT COUNT(*) FROM bookings WHERE room_type_id = ? AND status IN ' . OCCUPYING_STATUSES . ' AND end_date > CURDATE()', [$roomTypeId]);
}

function available_units(array $room): int
{
    return max(0, (int) $room['total_units'] - occupied_units((int) $room['id']));
}

function expire_overdue(?int $bookingId = null): void
{
    $sql = "SELECT id FROM bookings WHERE status = 'awaiting_payment' AND payment_due_at < NOW()";
    $params = [];
    if ($bookingId) {
        $sql .= ' AND id = ?';
        $params[] = $bookingId;
    }
    foreach (rows($sql, $params) as $item) {
        $id = (int) $item['id'];
        foreach (rows("SELECT * FROM payments WHERE booking_id = ? AND status = 'pending'", [$id]) as $payment) {
            try {
                reconcile_payment($payment);
            } catch (Throwable $e) {
                error_log('expire reconcile: ' . $e->getMessage());
            }
        }
        $pendingLeft = (int) value("SELECT COUNT(*) FROM payments WHERE booking_id = ? AND status = 'pending' AND expires_at > NOW() - INTERVAL 5 MINUTE", [$id]);
        if ($pendingLeft === 0) {
            q("UPDATE bookings SET status = 'expired' WHERE id = ? AND status = 'awaiting_payment'", [$id]);
            q("UPDATE payments SET status = 'expired' WHERE booking_id = ? AND status = 'pending'", [$id]);
        }
    }
}

function booking_select(): string
{
    return 'SELECT b.*, k.name AS kos_name, k.city AS kos_city, k.address AS kos_address, k.owner_id,
        r.name AS room_name, s.name AS seeker_name, s.email AS seeker_email, s.phone AS seeker_phone,
        o.name AS owner_name, o.phone AS owner_phone,
        (SELECT p.path FROM kos_photos p WHERE p.kos_id = k.id ORDER BY p.sort_order, p.id LIMIT 1) AS cover,
        (SELECT rv.id FROM reviews rv WHERE rv.booking_id = b.id) AS review_id
        FROM bookings b
        JOIN kos k ON k.id = b.kos_id
        JOIN room_types r ON r.id = b.room_type_id
        JOIN users s ON s.id = b.seeker_id
        JOIN users o ON o.id = k.owner_id';
}

function format_booking(array $b): array
{
    foreach (['id', 'seeker_id', 'kos_id', 'room_type_id', 'months', 'price_monthly', 'subtotal', 'platform_fee', 'total', 'owner_id'] as $key) {
        if (isset($b[$key])) {
            $b[$key] = (int) $b[$key];
        }
    }
    $b['fee_percent'] = (float) $b['fee_percent'];
    $b['has_review'] = !empty($b['review_id']);
    unset($b['review_id']);
    return $b;
}

function find_booking(int $id, array $user): array
{
    $booking = row(booking_select() . ' WHERE b.id = ?', [$id]);
    if (!$booking) {
        fail('Booking tidak ditemukan', 404);
    }
    $allowed = $user['role'] === 'admin'
        || ($user['role'] === 'seeker' && (int) $booking['seeker_id'] === (int) $user['id'])
        || ($user['role'] === 'owner' && (int) $booking['owner_id'] === (int) $user['id']);
    if (!$allowed) {
        fail('Booking tidak ditemukan', 404);
    }
    return $booking;
}

function owner_balance(int $ownerId): array
{
    $earned = (int) value("SELECT COALESCE(SUM(b.subtotal),0) FROM bookings b JOIN kos k ON k.id = b.kos_id WHERE k.owner_id = ? AND b.status = 'paid'", [$ownerId]);
    $withdrawn = (int) value("SELECT COALESCE(SUM(amount),0) FROM withdrawals WHERE owner_id = ? AND status = 'paid'", [$ownerId]);
    $pending = (int) value("SELECT COALESCE(SUM(amount),0) FROM withdrawals WHERE owner_id = ? AND status = 'requested'", [$ownerId]);
    return [
        'earned' => $earned,
        'withdrawn' => $withdrawn,
        'pending_withdrawal' => $pending,
        'balance' => $earned - $withdrawn - $pending,
    ];
}
