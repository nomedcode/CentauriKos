<?php

class HttpError extends Exception
{
    public function __construct(string $message, public int $status = 400)
    {
        parent::__construct($message);
    }
}

function json_out(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function ok(mixed $data = ['ok' => true]): never
{
    json_out($data);
}

function fail(string $message, int $status = 400): never
{
    throw new HttpError($message, $status);
}

function method(string ...$allowed): void
{
    if (!in_array($_SERVER['REQUEST_METHOD'], $allowed, true)) {
        header('Allow: ' . implode(', ', $allowed));
        fail('Metode tidak diizinkan', 405);
    }
}

function require_csrf_header(): void
{
    if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'fetch') {
        fail('Permintaan tidak valid', 403);
    }
}

function input(): array
{
    static $data = null;
    if ($data === null) {
        $raw = file_get_contents('php://input');
        $decoded = $raw === '' ? [] : json_decode($raw, true);
        $data = is_array($decoded) ? $decoded : $_POST;
    }
    return $data;
}

function str_in(string $key, int $max = 255, bool $required = false, string $label = ''): ?string
{
    $value = input()[$key] ?? null;
    $value = is_scalar($value) ? trim((string) $value) : '';
    if ($value === '') {
        if ($required) {
            fail(($label ?: $key) . ' wajib diisi', 422);
        }
        return null;
    }
    if (mb_strlen($value) > $max) {
        fail(($label ?: $key) . " maksimal $max karakter", 422);
    }
    return $value;
}

function int_in(string $key, ?int $min = null, ?int $max = null, bool $required = true, string $label = ''): ?int
{
    $value = input()[$key] ?? null;
    if ($value === null || $value === '') {
        if ($required) {
            fail(($label ?: $key) . ' wajib diisi', 422);
        }
        return null;
    }
    if (filter_var($value, FILTER_VALIDATE_INT) === false) {
        fail(($label ?: $key) . ' harus berupa angka', 422);
    }
    $value = (int) $value;
    if (($min !== null && $value < $min) || ($max !== null && $value > $max)) {
        fail(($label ?: $key) . ' di luar batas yang diizinkan', 422);
    }
    return $value;
}

function query_int(string $key, int $default = 0): int
{
    $value = $_GET[$key] ?? null;
    return filter_var($value, FILTER_VALIDATE_INT) === false ? $default : (int) $value;
}

function query_str(string $key): string
{
    $value = $_GET[$key] ?? '';
    return is_string($value) ? trim($value) : '';
}

function random_code(int $bytes = 8): string
{
    return bin2hex(random_bytes($bytes));
}
