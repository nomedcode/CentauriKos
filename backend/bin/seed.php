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
    require __DIR__ . '/demo-data.php';
}
if (demo_mode()) {
    require __DIR__ . '/demo-avatars.php';
}
