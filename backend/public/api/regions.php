<?php
require dirname(__DIR__, 2) . '/src/bootstrap.php';
method('GET');

$parent = query_str('parent');
if ($parent === '') {
    ok(rows("SELECT code, name FROM regions WHERE LENGTH(code) = 2 ORDER BY name"));
}
if (!preg_match('/^\d{2}(\.\d{2}){0,2}$/', $parent)) {
    fail('Kode wilayah tidak valid', 422);
}
ok(rows('SELECT code, name FROM regions WHERE code LIKE ? AND LENGTH(code) = ? ORDER BY name', ["$parent.%", strlen($parent) === 8 ? 13 : strlen($parent) + 3]));
