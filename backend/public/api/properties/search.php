<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('GET');

$where = ["k.status = 'active'", 'u.is_active = 1'];
$having = [];
$params = [];
$havingParams = [];

if (($term = query_str('q')) !== '') {
    $where[] = '(k.name LIKE ? OR k.address LIKE ? OR k.village LIKE ? OR k.district LIKE ? OR k.city LIKE ?)';
    array_push($params, "%$term%", "%$term%", "%$term%", "%$term%", "%$term%");
}
if (($city = query_str('city')) !== '') {
    $where[] = 'k.city = ?';
    $params[] = $city;
}
if (in_array($type = query_str('type'), ['putra', 'putri', 'campur'], true)) {
    $where[] = 'k.type = ?';
    $params[] = $type;
}
$facilityIds = array_values(array_filter(array_map('intval', explode(',', query_str('facilities')))));
if ($facilityIds) {
    $where[] = 'k.id IN (SELECT kos_id FROM kos_facilities WHERE facility_id IN (' . in_placeholders($facilityIds) . ') GROUP BY kos_id HAVING COUNT(*) = ?)';
    array_push($params, ...$facilityIds);
    $params[] = count($facilityIds);
}
if (($min = query_int('min_price')) > 0) {
    $having[] = 'min_price >= ?';
    $havingParams[] = $min;
}
if (($max = query_int('max_price')) > 0) {
    $having[] = 'min_price <= ?';
    $havingParams[] = $max;
}
if (query_str('available') === '1') {
    $having[] = 'available_units > 0';
}

$order = match (query_str('sort')) {
    'termurah' => 'min_price ASC',
    'termahal' => 'min_price DESC',
    'rating' => 'rating DESC, review_count DESC',
    default => 'k.created_at DESC',
};

$uid = (int) (current_user()['id'] ?? 0);
$base = "SELECT k.id, k.name, k.type, k.address, k.city, k.district, k.created_at,
    MIN(r.price_monthly) AS min_price,
    CAST(SUM(r.total_units) AS SIGNED) - (SELECT COUNT(*) FROM bookings b WHERE b.kos_id = k.id AND b.status IN " . OCCUPYING_STATUSES . " AND b.end_date > CURDATE()) AS available_units,
    (SELECT p.path FROM kos_photos p WHERE p.kos_id = k.id ORDER BY p.sort_order, p.id LIMIT 1) AS cover,
    (SELECT ROUND(AVG(rv.rating), 1) FROM reviews rv WHERE rv.kos_id = k.id) AS rating,
    (SELECT COUNT(*) FROM reviews rv WHERE rv.kos_id = k.id) AS review_count,
    EXISTS(SELECT 1 FROM favorites fv WHERE fv.user_id = $uid AND fv.kos_id = k.id) AS is_favorite
    FROM kos k
    JOIN users u ON u.id = k.owner_id
    JOIN room_types r ON r.kos_id = k.id AND r.is_deleted = 0
    WHERE " . implode(' AND ', $where) . '
    GROUP BY k.id' . ($having ? ' HAVING ' . implode(' AND ', $having) : '');

$allParams = array_merge($params, $havingParams);
$limit = min(48, max(1, query_int('limit', 12)));
$page = max(1, query_int('page', 1));
$offset = ($page - 1) * $limit;

$total = (int) value("SELECT COUNT(*) FROM ($base) t", $allParams);
$items = rows("$base ORDER BY $order LIMIT $limit OFFSET $offset", $allParams);

$facilities = [];
if ($items) {
    $ids = array_column($items, 'id');
    foreach (rows('SELECT kf.kos_id, f.name, f.icon FROM kos_facilities kf JOIN facilities f ON f.id = kf.facility_id WHERE kf.kos_id IN (' . in_placeholders($ids) . ') ORDER BY f.name', $ids) as $f) {
        $facilities[$f['kos_id']][] = ['name' => $f['name'], 'icon' => $f['icon']];
    }
}

ok([
    'items' => array_map(fn ($k) => [
        'id' => (int) $k['id'],
        'name' => $k['name'],
        'type' => $k['type'],
        'address' => $k['address'],
        'city' => $k['city'],
        'district' => $k['district'],
        'min_price' => (int) $k['min_price'],
        'available_units' => max(0, (int) $k['available_units']),
        'cover' => $k['cover'],
        'rating' => $k['rating'] !== null ? (float) $k['rating'] : null,
        'review_count' => (int) $k['review_count'],
        'facilities' => $facilities[$k['id']] ?? [],
        'is_favorite' => (bool) $k['is_favorite'],
    ], $items),
    'total' => $total,
    'page' => $page,
    'pages' => (int) ceil($total / $limit),
]);
