<?php

function region_path(?string $code): ?array
{
    if (!$code || !preg_match('/^\d{2}\.\d{2}\.\d{2}\.\d{4}$/', $code)) {
        return null;
    }
    $p = explode('.', $code);
    $codes = [$p[0], "$p[0].$p[1]", "$p[0].$p[1].$p[2]", $code];
    $names = array_column(rows('SELECT code, name FROM regions WHERE code IN (' . in_placeholders($codes) . ')', $codes), 'name', 'code');
    if (count($names) !== 4) {
        return null;
    }
    return ['province' => $names[$codes[0]], 'city' => $names[$codes[1]], 'district' => $names[$codes[2]], 'village' => $names[$code]];
}

function random_village(string $city, string $district): ?string
{
    $norm = fn ($v) => str_replace(' ', '', mb_strtolower($v));
    $cityCode = value("SELECT code FROM regions WHERE LENGTH(code) = 5 AND REPLACE(LOWER(name), ' ', '') = ?", [$norm($city)]);
    $districtCode = $cityCode ? value("SELECT code FROM regions WHERE code LIKE ? AND LENGTH(code) = 8 AND REPLACE(LOWER(name), ' ', '') = ?", ["$cityCode.%", $norm($district)]) : null;
    return $districtCode ? value('SELECT code FROM regions WHERE code LIKE ? ORDER BY RAND() LIMIT 1', ["$districtCode.%"]) : null;
}
