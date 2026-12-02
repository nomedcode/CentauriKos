<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('GET');

$id = query_int('id');
$user = current_user();
$kos = row('SELECT k.*, u.name AS owner_name, u.avatar AS owner_avatar, u.is_active AS owner_active, u.created_at AS owner_since FROM kos k JOIN users u ON u.id = k.owner_id WHERE k.id = ?', [$id]);
$isOwner = $kos && $user && (int) $kos['owner_id'] === (int) $user['id'];
$isAdmin = $user && $user['role'] === 'admin';
if (!$kos || (!$isOwner && !$isAdmin && ($kos['status'] !== 'active' || !$kos['owner_active']))) {
    fail('Kos tidak ditemukan', 404);
}

$rooms = array_map(fn ($r) => [
    'id' => (int) $r['id'],
    'name' => $r['name'],
    'size' => $r['size'],
    'description' => $r['description'],
    'price_monthly' => (int) $r['price_monthly'],
    'total_units' => (int) $r['total_units'],
    'available_units' => available_units($r),
], rows('SELECT * FROM room_types WHERE kos_id = ? AND is_deleted = 0 ORDER BY price_monthly', [$id]));

$reviews = rows('SELECT rv.id, rv.rating, rv.comment, rv.created_at, u.name AS seeker_name, u.avatar AS seeker_avatar, r.name AS room_name
    FROM reviews rv JOIN users u ON u.id = rv.seeker_id JOIN bookings b ON b.id = rv.booking_id JOIN room_types r ON r.id = b.room_type_id
    WHERE rv.kos_id = ? ORDER BY rv.created_at DESC', [$id]);
$ratings = array_column($reviews, 'rating');

ok([
    'id' => (int) $kos['id'],
    'owner_id' => (int) $kos['owner_id'],
    'owner_name' => $kos['owner_name'],
    'owner_avatar' => $kos['owner_avatar'],
    'owner_since' => $kos['owner_since'],
    'name' => $kos['name'],
    'type' => $kos['type'],
    'description' => $kos['description'],
    'rules' => $kos['rules'],
    'address' => $kos['address'],
    'province' => $kos['province'],
    'city' => $kos['city'],
    'district' => $kos['district'],
    'village' => $kos['village'],
    'postal_code' => $kos['postal_code'],
    'region_code' => $kos['region_code'],
    'status' => $kos['status'],
    'photos' => array_map(fn ($p) => ['id' => (int) $p['id'], 'path' => $p['path']], rows('SELECT id, path FROM kos_photos WHERE kos_id = ? ORDER BY sort_order, id', [$id])),
    'facilities' => array_map(fn ($f) => ['id' => (int) $f['id'], 'name' => $f['name'], 'icon' => $f['icon']], rows('SELECT f.* FROM kos_facilities kf JOIN facilities f ON f.id = kf.facility_id WHERE kf.kos_id = ? ORDER BY f.name', [$id])),
    'rooms' => $rooms,
    'reviews' => array_map(fn ($r) => $r + ['rating' => (int) $r['rating']], $reviews),
    'rating' => $ratings ? round(array_sum($ratings) / count($ratings), 1) : null,
    'review_count' => count($ratings),
    'is_favorite' => $user ? (bool) value('SELECT 1 FROM favorites WHERE user_id = ? AND kos_id = ?', [$user['id'], $id]) : false,
]);
