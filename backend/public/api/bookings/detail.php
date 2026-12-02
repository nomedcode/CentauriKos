<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('GET');

$user = require_user();
$id = query_int('id');
find_booking($id, $user);
expire_overdue($id);
$booking = format_booking(find_booking($id, $user));
$booking['payment'] = format_payment(latest_payment($id));
$booking['review'] = row('SELECT id, rating, comment, created_at FROM reviews WHERE booking_id = ?', [$id]);
ok($booking);
