<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

$email = strtolower((string) str_in('email', 190, true, 'Email'));
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    fail('Format email tidak valid', 422);
}
q('INSERT IGNORE INTO newsletter_subscribers (email) VALUES (?)', [$email]);
ok(['subscribed' => true]);
