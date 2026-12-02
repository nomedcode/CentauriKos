<?php
require dirname(__DIR__, 2) . '/src/bootstrap.php';
method('GET');

ok(array_map(fn ($f) => ['id' => (int) $f['id'], 'name' => $f['name'], 'icon' => $f['icon']], rows('SELECT * FROM facilities ORDER BY name')));
