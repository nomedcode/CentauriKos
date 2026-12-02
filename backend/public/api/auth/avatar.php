<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

$user = require_user();
$path = save_image($_FILES['photo'] ?? [], 'avatars');
q('UPDATE users SET avatar = ? WHERE id = ?', [$path, $user['id']]);
if ($user['avatar']) {
    delete_upload($user['avatar']);
}
ok(public_user(row('SELECT * FROM users WHERE id = ?', [$user['id']])));
