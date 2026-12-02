<?php
require dirname(__DIR__) . '/src/bootstrap.php';

for ($i = 0; $i < 30; $i++) {
    try {
        db();
        break;
    } catch (PDOException $e) {
        echo "Menunggu database...\n";
        sleep(2);
    }
}

$email = strtolower(env('ADMIN_EMAIL', 'admin@kost.local'));
if (!value("SELECT id FROM users WHERE role = 'admin' LIMIT 1")) {
    q("INSERT INTO users (role, name, email, phone, password_hash) VALUES ('admin', 'Admin', ?, '-', ?)", [
        $email, password_hash(env('ADMIN_PASSWORD', 'admin12345'), PASSWORD_DEFAULT),
    ]);
    echo "Admin dibuat: $email\n";
}

if (demo_mode() && !value('SELECT id FROM kos LIMIT 1')) {
    $hash = password_hash('password123', PASSWORD_DEFAULT);
    q("INSERT INTO users (role, name, email, phone, password_hash, bank_name, bank_account_no, bank_account_name) VALUES ('owner', 'Budi Pemilik', 'pemilik@kost.local', '081234567890', ?, 'BCA', '1234567890', 'Budi Santoso')", [$hash]);
    $ownerId = (int) db()->lastInsertId();
    q("INSERT INTO users (role, name, email, phone, password_hash) VALUES ('seeker', 'Sari Pencari', 'pencari@kost.local', '089876543210', ?)", [$hash]);

    $samples = [
        ['Kos Melati Asri', 'putri', 'Jl. Dipatiukur No. 12', 'Bandung', 'Coblong', [[ 'Standar', '3x3 m', 1200000, 5], ['Deluxe', '3x4 m', 1650000, 3]], ['WiFi', 'Kasur', 'Lemari', 'Meja', 'Kamar Mandi Dalam']],
        ['Kos Pak Haji Putra', 'putra', 'Jl. Kaliurang Km 5', 'Yogyakarta', 'Depok', [['Reguler', '3x3 m', 850000, 8]], ['WiFi', 'Kasur', 'Parkir Motor', 'Dapur Bersama']],
        ['Griya Campur Kuningan', 'campur', 'Jl. Setiabudi Raya No. 8', 'Jakarta Selatan', 'Setiabudi', [['Studio AC', '4x4 m', 3200000, 4]], ['WiFi', 'AC', 'Kamar Mandi Dalam', 'Air Panas', 'CCTV', 'Laundry', 'Parkir Mobil']],
    ];
    foreach ($samples as [$name, $type, $address, $city, $district, $rooms, $facilities]) {
        q('INSERT INTO kos (owner_id, name, type, description, rules, address, city, district) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
            $ownerId, $name, $type, "$name adalah kos nyaman dan bersih dekat kampus serta pusat kota.", "Jam malam 22.00\nDilarang merokok di dalam kamar", $address, $city, $district,
        ]);
        $kosId = (int) db()->lastInsertId();
        foreach ($rooms as [$roomName, $size, $price, $units]) {
            q('INSERT INTO room_types (kos_id, name, size, price_monthly, total_units) VALUES (?, ?, ?, ?, ?)', [$kosId, $roomName, $size, $price, $units]);
        }
        q('INSERT INTO kos_facilities (kos_id, facility_id) SELECT ?, id FROM facilities WHERE name IN (' . in_placeholders($facilities) . ')', [$kosId, ...$facilities]);
    }
    echo "Data demo dibuat (pemilik@kost.local / pencari@kost.local, password: password123)\n";
}
