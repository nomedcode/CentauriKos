#!/bin/sh
set -e
mkdir -p /var/www/html/public/uploads
php /var/www/html/bin/seed.php
chown -R www-data:www-data /var/www/html/public/uploads
exec apache2-foreground
