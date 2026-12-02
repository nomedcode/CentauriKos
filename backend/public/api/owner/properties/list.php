<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('GET');

$user = require_user('owner');
$items = rows("SELECT k.*,
    (SELECT p.path FROM kos_photos p WHERE p.kos_id = k.id ORDER BY p.sort_order, p.id LIMIT 1) AS cover,
    (SELECT MIN(r.price_monthly) FROM room_types r WHERE r.kos_id = k.id AND r.is_deleted = 0) AS min_price,
    (SELECT COALESCE(SUM(r.total_units), 0) FROM room_types r WHERE r.kos_id = k.id AND r.is_deleted = 0) AS total_units,
    (SELECT COUNT(*) FROM bookings b WHERE b.kos_id = k.id AND b.status IN " . OCCUPYING_STATUSES . " AND b.end_date > CURDATE()) AS occupied_units,
    (SELECT COUNT(*) FROM bookings b WHERE b.kos_id = k.id AND b.status = 'pending') AS pending_bookings
    FROM kos k WHERE k.owner_id = ? ORDER BY k.created_at DESC", [$user['id']]);

ok(array_map(fn ($k) => $k + [
    'min_price' => (int) $k['min_price'],
], $items));
