<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('GET');

$items = rows("SELECT k.city, COUNT(DISTINCT k.id) AS count, MIN(r.price_monthly) AS min_price,
    (SELECT p.path FROM kos_photos p JOIN kos k2 ON k2.id = p.kos_id WHERE k2.city = k.city AND k2.status = 'active' ORDER BY p.sort_order, p.id LIMIT 1) AS cover
    FROM kos k
    JOIN users u ON u.id = k.owner_id AND u.is_active = 1
    JOIN room_types r ON r.kos_id = k.id AND r.is_deleted = 0
    WHERE k.status = 'active'
    GROUP BY k.city ORDER BY count DESC, k.city");

ok(array_map(fn ($c) => ['city' => $c['city'], 'count' => (int) $c['count'], 'min_price' => (int) $c['min_price'], 'cover' => $c['cover']], $items));
