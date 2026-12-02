<?php

declare(strict_types=1);

date_default_timezone_set('Asia/Jakarta');

function load_env(string $file): void
{
    if (!is_file($file)) {
        return;
    }
    foreach (file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#' || !str_contains($line, '=')) {
            continue;
        }
        [$key, $value] = array_map('trim', explode('=', $line, 2));
        $value = trim($value, "\"'");
        if (getenv($key) === false) {
            putenv("$key=$value");
        }
    }
}

function env(string $key, string $default = ''): string
{
    $value = getenv($key);
    return $value === false || $value === '' ? $default : $value;
}

load_env(dirname(__DIR__) . '/.env');
load_env(dirname(__DIR__, 2) . '/.env');

require __DIR__ . '/db.php';
require __DIR__ . '/http.php';
require __DIR__ . '/auth.php';
require __DIR__ . '/settings.php';
require __DIR__ . '/booking.php';
require __DIR__ . '/doku.php';
require __DIR__ . '/payment.php';
require __DIR__ . '/upload.php';
require __DIR__ . '/regions.php';

set_exception_handler(function (Throwable $e) {
    if ($e instanceof HttpError) {
        json_out(['error' => $e->getMessage()], $e->status);
    }
    error_log((string) $e);
    json_out(['error' => 'Terjadi kesalahan pada server'], 500);
});

if (PHP_SAPI !== 'cli') {
    header('X-Content-Type-Options: nosniff');
    start_session();
    if ($_SERVER['REQUEST_METHOD'] !== 'GET' && !defined('SKIP_CSRF')) {
        require_csrf_header();
    }
}
