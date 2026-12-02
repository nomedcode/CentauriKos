<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('GET');

$user = current_user();
ok($user ? public_user($user) : null);
