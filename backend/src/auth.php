<?php

function start_session(): void
{
    $secure = str_starts_with(env('APP_ORIGIN'), 'https://');
    session_name('KOSTSESSID');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $secure,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    ini_set('session.use_strict_mode', '1');
    session_start();
}

function public_user(array $user): array
{
    return [
        'id' => (int) $user['id'],
        'role' => $user['role'],
        'name' => $user['name'],
        'email' => $user['email'],
        'phone' => $user['phone'],
        'avatar' => $user['avatar'],
        'bank_name' => $user['bank_name'],
        'bank_account_no' => $user['bank_account_no'],
        'bank_account_name' => $user['bank_account_name'],
        'created_at' => $user['created_at'],
    ];
}

function current_user(): ?array
{
    static $user = false;
    if ($user !== false) {
        return $user;
    }
    $id = $_SESSION['user_id'] ?? null;
    $user = $id ? row('SELECT * FROM users WHERE id = ? AND is_active = 1', [$id]) : null;
    if ($id && !$user) {
        logout_user();
    }
    return $user;
}

function require_user(string ...$roles): array
{
    $user = current_user();
    if (!$user) {
        fail('Silakan masuk terlebih dahulu', 401);
    }
    if ($roles && !in_array($user['role'], $roles, true)) {
        fail('Anda tidak memiliki akses', 403);
    }
    return $user;
}

function login_user(array $user): void
{
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $user['id'];
}

function logout_user(): void
{
    $_SESSION = [];
    if (session_status() === PHP_SESSION_ACTIVE) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires' => time() - 3600,
            'path' => $params['path'],
            'secure' => $params['secure'],
            'httponly' => $params['httponly'],
            'samesite' => $params['samesite'],
        ]);
        session_destroy();
    }
}
