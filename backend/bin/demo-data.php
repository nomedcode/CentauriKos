<?php

mt_srand(2027);

$pick = fn (array $items) => $items[mt_rand(0, count($items) - 1)];
$chance = fn (int $percent) => mt_rand(1, 100) <= $percent;
$daysAgo = fn (int $days) => date('Y-m-d H:i:s', strtotime("-$days days -" . mt_rand(0, 600) . ' minutes'));
$hash = password_hash('password123', PASSWORD_DEFAULT);

$owners = [
    ['Budi Santoso', 'pemilik@kost.local', 'BCA'],
    ['Siti Rahmawati', 'pemilik2@kost.local', 'Mandiri'],
    ['Andi Wijaya', 'pemilik3@kost.local', 'BRI'],
    ['Dewi Lestari', 'pemilik4@kost.local', 'BNI'],
    ['Rudi Hartono', 'pemilik5@kost.local', 'BCA'],
    ['Maya Puspita', 'pemilik6@kost.local', 'BSI'],
];
$ownerIds = [];
foreach ($owners as $i => [$name, $email, $bank]) {
    q("INSERT INTO users (role, name, email, phone, password_hash, bank_name, bank_account_no, bank_account_name, created_at) VALUES ('owner', ?, ?, ?, ?, ?, ?, ?, ?)", [
        $name, $email, '0812' . mt_rand(10000000, 99999999), $hash, $bank, (string) mt_rand(1000000000, 9999999999), $name, $daysAgo(200 + $i),
    ]);
    $ownerIds[] = (int) db()->lastInsertId();
}

$seekerNames = ['Sari Pencari', 'Rina Amelia', 'Fajar Nugroho', 'Intan Permata', 'Dimas Prakoso', 'Nadia Safitri', 'Rizky Ramadhan', 'Putri Ayu', 'Yoga Pratama',
    'Laras Wulandari', 'Bayu Saputra', 'Citra Kirana', 'Hendra Gunawan', 'Anisa Rahma', 'Galih Permana', 'Tasya Maharani'];
$seekerIds = [];
foreach ($seekerNames as $i => $name) {
    q("INSERT INTO users (role, name, email, phone, password_hash, created_at) VALUES ('seeker', ?, ?, ?, ?, ?)", [
        $name, $i === 0 ? 'pencari@kost.local' : 'pencari' . ($i + 1) . '@kost.local', '0857' . mt_rand(10000000, 99999999), $hash, $daysAgo(180 - $i * 5),
    ]);
    $seekerIds[] = (int) db()->lastInsertId();
}

$facilityIds = array_column(rows('SELECT id, name FROM facilities'), 'id', 'name');
$prefixes = ['Kos', 'Wisma', 'Griya', 'Rumah Kos', 'Pondok', 'Kost'];
$words = ['Kenanga', 'Cempaka', 'Flamboyan', 'Anggrek', 'Seruni', 'Kamboja', 'Teratai', 'Dahlia', 'Bougenville', 'Lavender', 'Nusa Indah', 'Asoka',
    'Kemuning', 'Sakura', 'Edelweis', 'Tulip', 'Jasmine', 'Cendana', 'Gardenia', 'Aster', 'Bintaro', 'Palem', 'Cemara', 'Pinus', 'Mahoni', 'Akasia',
    'Sentosa', 'Harmoni', 'Damai', 'Sejahtera', 'Lestari', 'Bahagia', 'Asri', 'Permai', 'Indah', 'Nyaman', 'Ceria', 'Pelangi', 'Mentari', 'Rembulan'];
$streets = ['Kenari', 'Cendrawasih', 'Mangga', 'Rambutan', 'Kemuning', 'Merpati', 'Kutilang', 'Belimbing', 'Jambu', 'Nangka', 'Kelapa', 'Delima', 'Salak', 'Durian'];
$places = ['stasiun KRL', 'halte TransJakarta', 'stasiun MRT', 'pusat perbelanjaan', 'kampus', 'kawasan perkantoran', 'rumah sakit', 'minimarket 24 jam'];
$reviews = [
    5 => ['Kamarnya bersih dan wangi, persis seperti di foto. Pemiliknya juga ramah dan cepat tanggap.', 'Lokasi strategis, dekat ke mana-mana. AC dingin, kamar mandi bersih. Recommended!', 'Betah banget di sini, lingkungannya tenang dan aman. Sudah perpanjang dua kali.', 'Worth it untuk harganya. Fasilitas lengkap dan WiFi kencang buat kerja dari kamar.', 'Pengelolanya responsif, ada kerusakan langsung diperbaiki. Mantap.'],
    4 => ['Overall nyaman, cuma parkiran agak sempit kalau malam.', 'Kamar bersih dan rapi, sayang air panasnya kadang lama keluar.', 'Lokasi enak, dekat tempat makan. Kamarnya sedikit lebih kecil dari bayangan tapi tetap nyaman.', 'Pemilik baik, kamar sesuai foto. WiFi kadang lambat di jam sibuk.', 'Tempatnya tenang dan aman, cocok buat yang kerja. Jemuran agak terbatas.'],
    3 => ['Cukup oke untuk harganya, tapi kebersihan area bersama perlu ditingkatkan.', 'Kamar lumayan, hanya saja agak bising karena dekat jalan besar.', 'Standar saja. Fasilitas sesuai deskripsi, tapi respon pemilik agak lama.'],
];
$ruleSets = [
    'putra' => ['Khusus putra', 'Tamu perempuan dilarang masuk kamar'],
    'putri' => ['Khusus putri', 'Tamu laki-laki hanya sampai ruang tamu'],
    'campur' => ['Untuk putra dan putri', 'Pasangan wajib menunjukkan buku nikah'],
];
$extraRules = ['Jam malam pukul 23.00', 'Dilarang merokok di dalam kamar', 'Tidak boleh membawa hewan peliharaan', 'Tamu menginap wajib lapor pengelola', 'Jaga kebersihan dan ketenangan bersama', 'Listrik sudah termasuk biaya sewa'];
$roomNames = [['Standar', '3x3 m'], ['Deluxe', '3x4 m'], ['Eksklusif', '4x4 m']];

$demoDir = dirname(__DIR__) . '/database/demo';
$catalog = is_file("$demoDir/kos.json") ? json_decode(file_get_contents("$demoDir/kos.json"), true) : [];
$uploadDir = dirname(__DIR__) . '/public/uploads/properties';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0775, true);
}

$usedNames = [];
$paidBookings = 0;
foreach ($catalog as $i => $item) {
    do {
        $name = $pick($prefixes) . ' ' . $pick($words) . ' ' . $item['district'];
    } while (isset($usedNames[$name]));
    $usedNames[$name] = true;

    $ownerId = $ownerIds[$i % count($ownerIds)];
    $rules = array_merge($ruleSets[$item['type']], array_slice($extraRules, mt_rand(0, 2), 3));
    $description = "$name berada di kawasan {$item['district']}, {$item['city']}, hanya beberapa menit dari " . $pick($places) . ' dan ' . $pick($places)
        . ". Kamar bersih dan terawat dengan pencahayaan alami yang baik.\n\nCocok untuk " . $pick(['mahasiswa', 'karyawan', 'mahasiswa dan karyawan', 'pekerja kantoran'])
        . ' yang mencari hunian nyaman, aman, dan dekat akses transportasi umum. Area bersama dibersihkan secara rutin.';
    $createdAt = $daysAgo(mt_rand(3, 150));
    $regionCode = random_village($item['city'], $item['district']);
    $region = region_path($regionCode) ?? ['province' => null, 'city' => $item['city'], 'district' => $item['district'], 'village' => null];
    q('INSERT INTO kos (owner_id, name, type, description, rules, address, province, city, district, village, region_code, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
        $ownerId, $name, $item['type'], $description, implode("\n", $rules),
        'Jl. ' . $pick($streets) . ' ' . $pick(['', 'II', 'III', 'Raya']) . ' No. ' . mt_rand(1, 120) . ', RT ' . sprintf('%02d', mt_rand(1, 12)) . '/RW ' . sprintf('%02d', mt_rand(1, 9)),
        $region['province'], $region['city'], $region['district'], $region['village'], $regionCode, $createdAt,
    ]);
    $kosId = (int) db()->lastInsertId();

    $facilities = $item['facilities'];
    foreach (['WiFi' => 90, 'Parkir Motor' => 80, 'CCTV' => 65, 'Dapur Bersama' => 50, 'Laundry' => 30, 'Parkir Mobil' => 20, 'Lemari' => 60] as $facility => $percent) {
        if ($chance($percent)) {
            $facilities[] = $facility;
        }
    }
    foreach (array_unique($facilities) as $facility) {
        if (isset($facilityIds[$facility])) {
            q('INSERT IGNORE INTO kos_facilities (kos_id, facility_id) VALUES (?, ?)', [$kosId, $facilityIds[$facility]]);
        }
    }

    foreach ($item['files'] as $order => $file) {
        $source = "$demoDir/photos/{$item['photos']}/$file";
        if (is_file($source)) {
            $target = random_code(16) . '.jpg';
            copy($source, "$uploadDir/$target");
            q('INSERT INTO kos_photos (kos_id, path, sort_order) VALUES (?, ?, ?)', [$kosId, "/uploads/properties/$target", $order]);
        }
    }

    $rooms = [];
    $typeCount = $chance(35) ? 1 : ($chance(70) ? 2 : 3);
    for ($t = 0; $t < $typeCount; $t++) {
        $price = (int) (round($item['price_monthly'] * [1, 1.25, 1.5][$t] / 50000) * 50000);
        $units = mt_rand(3, 10);
        q('INSERT INTO room_types (kos_id, name, size, description, price_monthly, total_units) VALUES (?, ?, ?, ?, ?, ?)', [
            $kosId, $roomNames[$t][0], $roomNames[$t][1], $t === 0 ? 'Kamar nyaman dengan fasilitas lengkap.' : 'Kamar lebih luas dengan perabot tambahan.', $price, $units,
        ]);
        $rooms[] = ['id' => (int) db()->lastInsertId(), 'price' => $price, 'units' => $units, 'active' => 0];
    }

    if (!$chance(80)) {
        continue;
    }
    $usedSeekers = [];
    for ($b = mt_rand(1, 5); $b > 0; $b--) {
        $room = &$rooms[mt_rand(0, count($rooms) - 1)];
        $seekerId = $pick($seekerIds);
        if (isset($usedSeekers[$seekerId]) || $room['active'] >= $room['units'] - 1) {
            unset($room);
            continue;
        }
        $usedSeekers[$seekerId] = true;
        $months = $pick([1, 1, 3, 3, 6, 12]);
        $start = date('Y-m-d', strtotime('-' . mt_rand(5, 140) . ' days'));
        $end = add_months($start, $months);
        if ($end > date('Y-m-d')) {
            $room['active']++;
        }
        $quote = quote($room['price'], $months);
        $paidAt = date('Y-m-d H:i:s', strtotime("$start -" . mt_rand(1, 5) . ' days'));
        $code = 'KS' . date('ymd', strtotime($paidAt)) . strtoupper(random_code(4));
        q("INSERT INTO bookings (code, seeker_id, kos_id, room_type_id, start_date, months, end_date, price_monthly, subtotal, fee_percent, platform_fee, total, status, approved_at, payment_due_at, paid_at, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?, ?, ?)", [
            $code, $seekerId, $kosId, $room['id'], $start, $months, $end, $quote['price_monthly'], $quote['subtotal'], $quote['fee_percent'], $quote['platform_fee'], $quote['total'],
            $paidAt, $paidAt, $paidAt, $paidAt,
        ]);
        $bookingId = (int) db()->lastInsertId();
        $paidBookings++;
        $seekerName = value('SELECT name FROM users WHERE id = ?', [$seekerId]);
        q("INSERT INTO payments (booking_id, partner_reference_no, reference_no, amount, status, expires_at, paid_at, payer_name, issuer_name, created_at) VALUES (?, ?, ?, ?, 'paid', ?, ?, ?, ?, ?)", [
            $bookingId, "$code-1", "DEMO-$code-1", $quote['total'], $paidAt, $paidAt, strtoupper($seekerName), $pick(['BCA', 'GoPay', 'OVO', 'DANA', 'Mandiri', 'ShopeePay']), $paidAt,
        ]);
        unset($room);
        if ($chance(75)) {
            $rating = $pick([5, 5, 5, 4, 4, 4, 3]);
            q('INSERT INTO reviews (booking_id, kos_id, seeker_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
                $bookingId, $kosId, $seekerId, $rating, $pick($reviews[$rating]), date('Y-m-d H:i:s', strtotime("$start +" . mt_rand(7, 30) . ' days')),
            ]);
        }
    }
}

$mainSeeker = $seekerIds[0];
$ownerKos = rows('SELECT r.kos_id, r.id AS room_id, r.price_monthly FROM room_types r JOIN kos k ON k.id = r.kos_id WHERE k.owner_id = ? AND r.name = ? ORDER BY r.kos_id LIMIT 3', [$ownerIds[0], 'Standar']);
foreach ($ownerKos as $i => $k) {
    $status = ['pending', 'awaiting_payment', 'pending'][$i];
    $seekerId = $i === 1 ? $mainSeeker : $seekerIds[2 + $i];
    $quote = quote((int) $k['price_monthly'], 3);
    $start = date('Y-m-d', strtotime('+' . (7 + $i * 5) . ' days'));
    q('INSERT INTO bookings (code, seeker_id, kos_id, room_type_id, start_date, months, end_date, price_monthly, subtotal, fee_percent, platform_fee, total, status, note, approved_at, payment_due_at)
        VALUES (?, ?, ?, ?, ?, 3, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
        'KS' . date('ymd') . strtoupper(random_code(4)), $seekerId, $k['kos_id'], $k['room_id'], $start, add_months($start, 3),
        $quote['price_monthly'], $quote['subtotal'], $quote['fee_percent'], $quote['platform_fee'], $quote['total'], $status,
        $pick(['Saya karyawan, rencana masuk awal bulan.', 'Apakah bisa survei dulu hari Sabtu?', null]),
        $status === 'awaiting_payment' ? date('Y-m-d H:i:s') : null,
        $status === 'awaiting_payment' ? date('Y-m-d H:i:s', strtotime('+24 hours')) : null,
    ]);
}

$balance = owner_balance($ownerIds[0])['balance'];
if ($balance > 1000000) {
    $owner = row('SELECT * FROM users WHERE id = ?', [$ownerIds[0]]);
    q("INSERT INTO withdrawals (owner_id, amount, bank_name, bank_account_no, bank_account_name, status, transfer_ref, created_at, processed_at) VALUES (?, ?, ?, ?, ?, 'paid', ?, ?, ?)", [
        $owner['id'], 1000000, $owner['bank_name'], $owner['bank_account_no'], $owner['bank_account_name'], 'TRF' . mt_rand(100000, 999999), $daysAgo(10), $daysAgo(9),
    ]);
}

echo 'Data demo dibuat: ' . count($catalog) . " kos, $paidBookings booking lunas (pemilik@kost.local / pencari@kost.local, password: password123)\n";
