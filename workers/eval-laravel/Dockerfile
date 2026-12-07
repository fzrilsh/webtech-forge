# Stage 1: Build Go Runner
FROM golang:1.25-alpine AS runner-builder
WORKDIR /build
COPY workers/eval-laravel/runner/go.mod workers/eval-laravel/runner/go.sum* ./
COPY workers/eval-laravel/runner/main.go ./
RUN go mod tidy && CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/eval-laravel-runner .

# Stage 2: Pre-warmed PHP 8.4 + Laravel 11 + Sanctum + Pest
FROM php:8.4-cli-alpine

RUN apk add --no-cache git unzip sqlite-dev libzip-dev oniguruma-dev \
    && docker-php-ext-install pdo_sqlite mbstring zip \
    && addgroup -g 1000 app \
    && adduser -D -u 1000 -G app app

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /opt
RUN composer create-project --no-interaction --prefer-dist laravel/laravel /opt/laravel-base \
    && cd /opt/laravel-base \
    && composer require --no-interaction laravel/sanctum \
    && php artisan install:api --no-interaction \
    && composer require --dev --no-interaction pestphp/pest pestphp/pest-plugin-laravel --with-all-dependencies \
    && rm -rf /root/.composer /opt/laravel-base/tests/Feature/* /opt/laravel-base/tests/Unit/* \
    && rm -rf /opt/laravel-base/vendor/pestphp/pest/.temp \
    && ln -s /tmp /opt/laravel-base/vendor/pestphp/pest/.temp

COPY workers/eval-laravel/phpunit.xml /opt/laravel-base/phpunit.xml
COPY workers/eval-laravel/Pest.php /opt/laravel-base/tests/Pest.php
COPY workers/eval-laravel/sandbox.ini /etc/php/sandbox.ini
COPY content /app/content
COPY --from=runner-builder /out/eval-laravel-runner /usr/local/bin/eval-laravel-runner

RUN chown -R app:app /opt/laravel-base /app/content /usr/local/bin/eval-laravel-runner

USER app
ENTRYPOINT ["/usr/local/bin/eval-laravel-runner"]
