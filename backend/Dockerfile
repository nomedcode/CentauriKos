FROM php:8.5.0-apache

RUN docker-php-ext-install pdo_mysql \
    && sed -ri 's!/var/www/html!/var/www/html/public!g' /etc/apache2/sites-available/000-default.conf \
    && echo "ServerName localhost" > /etc/apache2/conf-enabled/servername.conf \
    && printf "upload_max_filesize=6M\npost_max_size=8M\nexpose_php=Off\n" > /usr/local/etc/php/conf.d/app.ini

WORKDIR /var/www/html
COPY . .
RUN chmod +x docker-entrypoint.sh

EXPOSE 80
ENTRYPOINT ["/var/www/html/docker-entrypoint.sh"]
