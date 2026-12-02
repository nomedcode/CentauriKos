<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

$user = require_user('seeker');
$id = int_in('booking_id', 1);
$rating = int_in('rating', 1, 5, true, 'Rating');
$comment = str_in('comment', 1000);
$booking = find_booking($id, $user);
if ($booking['status'] !== 'paid') {
    fail('Ulasan hanya dapat diberikan untuk booking yang sudah dibayar', 409);
}
if (value('SELECT id FROM reviews WHERE booking_id = ?', [$id])) {
    fail('Anda sudah memberi ulasan untuk booking ini', 409);
}
q('INSERT INTO reviews (booking_id, kos_id, seeker_id, rating, comment) VALUES (?, ?, ?, ?, ?)', [$id, $booking['kos_id'], $user['id'], $rating, $comment]);
ok(row('SELECT id, rating, comment, created_at FROM reviews WHERE booking_id = ?', [$id]));
