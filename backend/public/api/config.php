<?php
require dirname(__DIR__, 2) . '/src/bootstrap.php';
method('GET');

ok(public_settings() + [
    'payments_enabled' => doku_configured() || demo_mode(),
    'demo_mode' => demo_mode(),
]);
