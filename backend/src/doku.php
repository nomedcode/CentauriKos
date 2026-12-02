<?php

const DOKU_TOKEN_PATH = '/authorization/v1/access-token/b2b';
const DOKU_GENERATE_PATH = '/snap-adapter/b2b/v1.0/qr/qr-mpm-generate';
const DOKU_QUERY_PATH = '/snap-adapter/b2b/v1.0/qr/qr-mpm-query';
const DOKU_QR_VALIDITY = 3600;

function doku_configured(): bool
{
    foreach (['DOKU_CLIENT_ID', 'DOKU_SECRET_KEY', 'DOKU_PRIVATE_KEY', 'DOKU_MERCHANT_ID', 'DOKU_TERMINAL_ID', 'DOKU_POSTAL_CODE'] as $key) {
        if (env($key) === '') {
            return false;
        }
    }
    return true;
}

function demo_mode(): bool
{
    return env('DEMO_MODE') === '1' || env('DEMO_MODE') === 'true';
}

function doku_base_url(): string
{
    return env('DOKU_MODE', 'production') === 'sandbox' ? 'https://api-sandbox.doku.com' : 'https://api.doku.com';
}

function doku_notify_url(): string
{
    return env('DOKU_NOTIFICATION_URL', rtrim(env('APP_ORIGIN', 'http://localhost:5173'), '/') . '/api/payments/doku-notify.php');
}

function doku_timestamp(): string
{
    return (new DateTimeImmutable('now', new DateTimeZone('Asia/Jakarta')))->format(DATE_ATOM);
}

function doku_http(string $path, string $json, array $headers): array
{
    $ch = curl_init(doku_base_url() . $path);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $json,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 20,
    ]);
    $body = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);
    if ($body === false) {
        throw new RuntimeException("DOKU request gagal: $error");
    }
    $data = json_decode((string) $body, true);
    if ($status !== 200 || !is_array($data)) {
        throw new RuntimeException("DOKU $path HTTP $status: " . substr((string) $body, 0, 300));
    }
    return $data;
}

function doku_private_key(): OpenSSLAsymmetricKey
{
    $pem = base64_decode(trim(env('DOKU_PRIVATE_KEY')), true);
    $key = $pem ? openssl_pkey_get_private($pem) : false;
    if (!$key) {
        throw new RuntimeException('DOKU_PRIVATE_KEY tidak valid');
    }
    return $key;
}

function doku_token(): string
{
    $cacheFile = sys_get_temp_dir() . '/doku_token_' . md5(env('DOKU_CLIENT_ID') . doku_base_url()) . '.json';
    $cached = is_file($cacheFile) ? json_decode((string) file_get_contents($cacheFile), true) : null;
    if (is_array($cached) && ($cached['expires'] ?? 0) > time()) {
        return $cached['token'];
    }

    $clientId = env('DOKU_CLIENT_ID');
    $timestamp = doku_timestamp();
    if (!openssl_sign($clientId . '|' . $timestamp, $signature, doku_private_key(), OPENSSL_ALGO_SHA256)) {
        throw new RuntimeException('Gagal membuat signature DOKU');
    }
    $data = doku_http(DOKU_TOKEN_PATH, '{"grantType":"client_credentials"}', [
        'Content-Type: application/json',
        'X-CLIENT-KEY: ' . $clientId,
        'X-TIMESTAMP: ' . $timestamp,
        'X-SIGNATURE: ' . base64_encode($signature),
    ]);
    if (($data['responseCode'] ?? '') !== '2007300' || empty($data['accessToken'])) {
        throw new RuntimeException('DOKU token ditolak: ' . ($data['responseMessage'] ?? 'unknown'));
    }
    $ttl = max(60, (int) ($data['expiresIn'] ?? 900)) - 30;
    file_put_contents($cacheFile, json_encode(['token' => $data['accessToken'], 'expires' => time() + $ttl]), LOCK_EX);
    return $data['accessToken'];
}

function doku_signature(string $path, string $token, string $json, string $timestamp, string $secret): string
{
    $payload = 'POST:' . $path . ':' . $token . ':' . hash('sha256', $json) . ':' . $timestamp;
    return base64_encode(hash_hmac('sha512', $payload, $secret, true));
}

function doku_post(string $path, array $body): array
{
    $token = doku_token();
    $json = json_encode($body, JSON_UNESCAPED_SLASHES);
    $timestamp = doku_timestamp();
    return doku_http($path, $json, [
        'Content-Type: application/json',
        'X-PARTNER-ID: ' . env('DOKU_CLIENT_ID'),
        'X-EXTERNAL-ID: ' . sprintf('%018d', random_int(0, 999999999999999999)),
        'X-TIMESTAMP: ' . $timestamp,
        'X-SIGNATURE: ' . doku_signature($path, $token, $json, $timestamp, env('DOKU_SECRET_KEY')),
        'Authorization: Bearer ' . $token,
        'CHANNEL-ID: H2H',
    ]);
}

function doku_generate_qr(string $partnerReferenceNo, int $amount, DateTimeImmutable $expires): array
{
    $data = doku_post(DOKU_GENERATE_PATH, [
        'partnerReferenceNo' => $partnerReferenceNo,
        'amount' => ['value' => $amount . '.00', 'currency' => 'IDR'],
        'merchantId' => env('DOKU_MERCHANT_ID'),
        'terminalId' => env('DOKU_TERMINAL_ID'),
        'validityPeriod' => $expires->setTimezone(new DateTimeZone('Asia/Jakarta'))->format(DATE_ATOM),
        'additionalInfo' => [
            'postalCode' => env('DOKU_POSTAL_CODE'),
            'feeType' => '1',
            'override_notification_url' => doku_notify_url(),
        ],
    ]);
    if (($data['responseCode'] ?? '') !== '2004700' || empty($data['referenceNo']) || empty($data['qrContent']) || ($data['partnerReferenceNo'] ?? '') !== $partnerReferenceNo) {
        throw new RuntimeException('DOKU gagal membuat QRIS: ' . ($data['responseMessage'] ?? 'unknown'));
    }
    return ['reference_no' => $data['referenceNo'], 'qr_content' => $data['qrContent']];
}

function doku_query(string $referenceNo, string $partnerReferenceNo): array
{
    $data = doku_post(DOKU_QUERY_PATH, [
        'originalReferenceNo' => $referenceNo,
        'originalPartnerReferenceNo' => $partnerReferenceNo,
        'serviceCode' => '47',
        'merchantId' => env('DOKU_MERCHANT_ID'),
    ]);
    if (($data['responseCode'] ?? '') !== '2005100') {
        throw new RuntimeException('DOKU query gagal: ' . ($data['responseMessage'] ?? 'unknown'));
    }
    $status = match ($data['latestTransactionStatus'] ?? '') {
        '00' => 'paid',
        '03' => 'pending',
        '04' => 'refunded',
        '05', '06' => 'failed',
        default => 'pending',
    };
    $amount = $data['amount']['value'] ?? '0';
    if (($data['amount']['currency'] ?? 'IDR') !== 'IDR' || !preg_match('/^\d+(\.0+)?$/', (string) $amount)) {
        throw new RuntimeException('Nominal pembayaran DOKU tidak valid');
    }
    return [
        'status' => $status,
        'amount' => (int) $amount,
        'payer_name' => $data['additionalInfo']['customerName'] ?? null,
        'issuer_name' => $data['additionalInfo']['issuerName'] ?? null,
    ];
}
