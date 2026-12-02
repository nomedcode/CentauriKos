<?php

function save_image(array $file, string $folder): string
{
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        fail('Gagal mengunggah file', 422);
    }
    if ($file['size'] > 5 * 1024 * 1024) {
        fail('Ukuran foto maksimal 5MB', 422);
    }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $ext = match ($mime) {
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        default => fail('Format foto harus JPG, PNG, atau WEBP', 422),
    };
    $dir = dirname(__DIR__) . '/public/uploads/' . $folder;
    if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
        throw new RuntimeException('Tidak dapat membuat folder upload');
    }
    $name = random_code(16) . '.' . $ext;
    if (!move_uploaded_file($file['tmp_name'], "$dir/$name")) {
        throw new RuntimeException('Gagal menyimpan file');
    }
    return "/uploads/$folder/$name";
}

function delete_upload(string $path): void
{
    if (!str_starts_with($path, '/uploads/') || str_contains($path, '..')) {
        return;
    }
    $full = dirname(__DIR__) . '/public' . $path;
    if (is_file($full)) {
        unlink($full);
    }
}
