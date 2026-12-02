<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('GET');

$user = require_user('seeker');
$items = rows("SELECT k.id, k.name, k.type, k.address, k.city, k.district, k.status,
    (SELECT MIN(r.price_monthly) FROM room_types r WHERE r.kos_id = k.id AND r.is_deleted = 0) AS min_price,
    (SELECT p.path FROM kos_photos p WHERE p.kos_id = k.id ORDER BY p.sort_order, p.id LIMIT 1) AS cover,
    (SELECT ROUND(AVG(rv.rating), 1) FROM reviews rv WHERE rv.kos_id = k.id) AS rating,
    (SELECT COUNT(*) FROM reviews rv WHERE rv.kos_id = k.id) AS review_count
    FROM favorites f JOIN kos k ON k.id = f.kos_id
    WHERE f.user_id = ? AND k.status = 'active' ORDER BY f.created_at DESC", [$user['id']]);

ok(array_map(fn ($k) => [
    'id' => (int) $k['id'],
    'name' => $k['name'],
    'type' => $k['type'],
    'address' => $k['address'],
    'city' => $k['city'],
    'district' => $k['district'],
    'min_price' => (int) $k['min_price'],
    'cover' => $k['cover'],
    'rating' => $k['rating'] !== null ? (float) $k['rating'] : null,
    'review_count' => (int) $k['review_count'],
    'facilities' => [],
    'is_favorite' => true,
], $items));
