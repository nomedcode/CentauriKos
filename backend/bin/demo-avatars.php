<?php
$source = dirname(__DIR__) . '/database/demo/avatars';
$target = dirname(__DIR__) . '/public/uploads/avatars';
if (!is_dir($source)) {
    return;
}
if (!is_dir($target)) {
    mkdir($target, 0775, true);
}
foreach (glob("$source/*.jpg") as $file) {
    $email = basename($file, '.jpg') . '@kost.local';
    if (!value('SELECT id FROM users WHERE email = ? AND avatar IS NULL', [$email])) {
        continue;
    }
    $name = 'demo-' . basename($file);
    copy($file, "$target/$name");
    q('UPDATE users SET avatar = ? WHERE email = ?', ["/uploads/avatars/$name", $email]);
}
