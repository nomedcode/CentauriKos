<?php
const SKIP_CSRF = true;
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

$body = input();
$refs = array_filter(array_unique(array_map('strval', [
    $body['originalPartnerReferenceNo'] ?? '',
    $body['partnerReferenceNo'] ?? '',
    $body['originalReferenceNo'] ?? '',
    $body['referenceNo'] ?? '',
    $body['order']['invoice_number'] ?? '',
    $body['INVOICE'] ?? '',
    $body['REFERENCEID'] ?? '',
    $_GET['INVOICE'] ?? '',
    $_GET['REFERENCEID'] ?? '',
])));

$payment = null;
foreach ($refs as $ref) {
    $payment = row('SELECT * FROM payments WHERE partner_reference_no = ? OR reference_no = ? ORDER BY id DESC LIMIT 1', [$ref, $ref]);
    if ($payment) {
        break;
    }
}
if (!$payment) {
    json_out(['responseCode' => '4045200', 'responseMessage' => 'Transaction not found'], 404);
}

try {
    $payment = reconcile_payment($payment);
} catch (Throwable $e) {
    error_log('doku notify: ' . $e->getMessage());
    json_out(['responseCode' => '5005200', 'responseMessage' => 'Reconcile failed'], 500);
}
if ($payment['status'] === 'pending') {
    json_out(['responseCode' => '5035200', 'responseMessage' => 'Pembayaran masih diproses'], 503);
}
json_out(['responseCode' => '2005200', 'responseMessage' => 'Successful']);
