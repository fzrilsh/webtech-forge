# WebTech Forge

Platform pembelajaran dan evaluasi otomatis Web Technologies berbasis praktik langsung (*hands-on coding*) untuk persiapan LKS Web Technologies dari tingkat fundamental.

## Arsitektur Singkat

- **Core API & SPA (`core-api`):** Go 1.25 + React 19 + Monaco Editor.
- **Reverse Proxy (`gateway`):** Caddy 2 HTTP internal (`:80`, `auto_https off`) siap di-proxy langsung oleh Cloudflare Tunnel yang sudah berjalan di server host.
- **Database:** PostgreSQL 16 (Core LMS), Redis 7 (`noeviction` + Streams), MySQL 8.4 (Sandbox & SQL Auto-Grader terisolasi).
- **Worker Evaluasi Terisolasi (`eval_isolated` tanpa internet):**
  - `eval-laravel`: Go runner + PHP 8.4 + Laravel/Pest pre-warmed.
  - `eval-react`: Go runner + Node 22 + Vitest + React Testing Library + MSW pre-warmed.
- **Companion DB (`phpmyadmin`):** Signon token sekali pakai untuk modul SQL.

## Menjalankan Secara Lokal

```bash
cp .env.example .env
docker compose up -d --build
```

Buka `http://127.0.0.1:8080`. Login mentor awal sesuai `.env` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`), atau daftar akun siswa baru memakai kode undangan awal (`INITIAL_INVITE_CODE`, default `WEBTECH2026`).

## Deployment Production (GHCR + Cloudflare Tunnel Existing)

1. Siapkan direktori di server dan salin `docker-compose.prod.yml`, `docker/caddy/Caddyfile`, dan `.env.example` menjadi `.env`.
2. Isi seluruh secret pada `.env` (terutama `APP_ENCRYPTION_KEY`, `INTERNAL_API_SECRET`, `POSTGRES_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `ADMIN_PASSWORD`, `APP_SECURE_COOKIE=true`).
3. Jalankan stack:

```bash
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```

4. Arahkan *Public Hostname* pada konfigurasi Cloudflare Tunnel di server Anda ke service `http://127.0.0.1:8080`.
