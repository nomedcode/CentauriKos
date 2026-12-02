<?php

const SETTING_DEFAULTS = [
    'platform_fee_percent' => '2.5',
    'payment_window_hours' => '24',
    'min_withdrawal' => '50000',
];

function all_settings(): array
{
    static $cache = null;
    if ($cache === null) {
        $cache = SETTING_DEFAULTS;
        foreach (rows('SELECT `key`, value FROM settings') as $item) {
            $cache[$item['key']] = $item['value'];
        }
    }
    return $cache;
}

function setting(string $key): string
{
    return all_settings()[$key] ?? '';
}

function public_settings(): array
{
    $s = all_settings();
    return [
        'platform_fee_percent' => (float) $s['platform_fee_percent'],
        'payment_window_hours' => (int) $s['payment_window_hours'],
        'min_withdrawal' => (int) $s['min_withdrawal'],
    ];
}
