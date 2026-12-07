FROM phpmyadmin:5-apache

COPY config.user.inc.php /etc/phpmyadmin/config.user.inc.php
COPY signon.php /var/www/html/signon.php

RUN chown www-data:www-data /var/www/html/signon.php && chmod 0644 /var/www/html/signon.php
