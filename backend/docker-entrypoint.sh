#!/bin/sh
set -e
mkdir -p /var/www/html/public/uploads
chown -R www-data:www-data /var/www/html/public/uploads
php /var/www/html/bin/seed.php
exec apache2-foreground
