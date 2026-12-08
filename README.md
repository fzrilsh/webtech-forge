# WebTech Forge

[![Build & Publish Docker Images to GHCR](https://github.com/fzrilsh/webtech-forge/actions/workflows/docker-publish.yml/badge.svg)](https://github.com/fzrilsh/webtech-forge/actions/workflows/docker-publish.yml)
![Go](https://img.shields.io/badge/Go-1.25-00ADD8?style=flat-square&logo=go&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![Laravel](https://img.shields.io/badge/Laravel-11-FF2D20?style=flat-square&logo=laravel&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.4-4479A1?style=flat-square&logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)

A self-hosted, hands-on Web Technologies learning and automated grading platform built to take students from core fundamentals to production-ready REST APIs and frontend integration.

---

## Key Features

- **In-Browser Coding Workspace:** Powered by Monaco Editor with context-aware IntelliSense (`Ctrl+Space`), smart indentation, and undo/redo shortcuts for SQL, PHP/Laravel, and React.
- **Automated Weighted Rubric Grading:** Every submission is graded automatically against structured rubrics with partial scoring (`0` to `100`), real-time SSE status streaming, and actionable per-criterion feedback.
- **Isolated Execution Workers:** Laravel (Pest PHP) and React (Vitest + MSW) grading runners execute inside read-only containers attached to an internal, no-internet Docker network.
- **Ephemeral SQL Grading & phpMyAdmin Companion:** Dedicated MySQL 8.4 evaluation slots plus per-student sandbox databases accessible via single-use phpMyAdmin signon tokens.
- **Interactive HTTP & REST API Playground:** Built-in request builder with stateful server simulation, bearer token auth inspection, and trace-based grading.
- **Classroom Management:** Invite-code registration, student progress analytics, account activation/deactivation, and safe account deletion for mentors and admins.

---

## Curriculum Overview (40 Challenges)

| Module | Topic Coverage | Challenges | Evaluator |
| :--- | :--- | :--- | :--- |
| **1. Database & SQL Fundamentals** | `CREATE TABLE`, constraints (`UNIQUE`, `CHECK`, `FOREIGN KEY`), `ALTER TABLE`, `SELECT`, `INSERT/UPDATE/DELETE`, `INNER`/`LEFT`/`RIGHT`/multi `JOIN`, `GROUP BY`, `HAVING` | 14 | Isolated MySQL 8.4 |
| **2. HTTP & REST API Fundamentals** | `GET`, path params, `404`, query filters, `POST 201`, `400` vs `422`, `PUT`/`DELETE`, `401` vs `403`, protected flows | 8 | Stateful HTTP Tracer |
| **3. Building REST APIs with Laravel** | JSON envelopes, `Validator`, pagination & filtering, Eloquent relations (`hasOne`, `hasMany`, `belongsToMany`), `JsonResource`, business logic, Sanctum lifecycle, multi-guard `config/auth.php`, file/image upload validation, section reordering, atomic `DB::transaction` | 12 | Pest PHP 8.4 Worker |
| **4. React SPA Integration** | Data fetching (`loading`/`empty`), API `422` form errors, protected routing, checkout state, image upload & live preview (`FormData`), drag-and-drop section ordering | 6 | Vitest + MSW Worker |

---

## Architecture

| Service | Stack / Role | Network |
| :--- | :--- | :--- |
| `gateway` | Caddy 2 HTTP reverse proxy routing SPA, API, SSE streams, and `/pma/` | `app_net` |
| `core-api` | Go 1.25 REST API, auth/sessions, SQL/HTTP graders, Redis Streams orchestrator, static SPA | `app_net`, `eval_isolated` |
| `core-db` | PostgreSQL 16 (users, invite codes, courses, drafts, submissions, sandboxes) | `app_net` |
| `redis` | Redis 7 (`noeviction` AOF) for evaluation queues, rate limits, and ephemeral tokens | `app_net`, `eval_isolated` |
| `sandbox-mysql` | MySQL 8.4 hosting isolated evaluation slots and per-student sandbox databases | `app_net` |
| `phpmyadmin` | phpMyAdmin 5 with single-use signon exchange against `core-api` | `app_net` |
| `eval-laravel` | Pre-warmed PHP 8.4 + Laravel 11 + Sanctum + Pest runner (`read_only`, no internet) | `eval_isolated` |
| `eval-react` | Pre-warmed Node 22 + React 19 + Vitest + MSW runner (`read_only`, no internet) | `eval_isolated` |

---

## Quick Start (Local Development)

### Prerequisites
- Docker and Docker Compose v2

### Run Locally
```bash
git clone https://github.com/fzrilsh/webtech-forge.git
cd webtech-forge
cp .env.example .env
docker compose up -d --build
```

Once healthy, open `http://127.0.0.1:8080`:
- **Mentor / Admin Login:** use `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`.
- **Student Registration:** register with `INITIAL_INVITE_CODE` (default `WEBTECH2026`).

---

## Production Deployment

Pre-built multi-container images are published to GitHub Container Registry (`ghcr.io/fzrilsh/webtech-forge-*`) via GitHub Actions on every push to `main`.

1. On your server, create a deployment directory containing:
   - `docker-compose.prod.yml`
   - `docker/caddy/Caddyfile` (mounted into `gateway` at `/etc/caddy/Caddyfile`)
   - `.env` (copied from `.env.example`)
2. Configure strong secrets in `.env` and set `APP_SECURE_COOKIE=true` when serving over HTTPS.
3. Pull and start the stack:
   ```bash
   docker compose -f docker-compose.prod.yml pull
   docker compose -f docker-compose.prod.yml up -d
   ```
4. Place the `gateway` service (`127.0.0.1:8080` or internal Docker network port `80`) behind your preferred reverse proxy or TLS terminator (Nginx, Caddy, Traefik, cloud load balancer, or tunnel). Make sure SSE responses on `/api/submissions/*/stream` are not buffered.

---

## Configuration Reference

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `APP_BIND_HOST` | Host bind address for the `gateway` container | `127.0.0.1` |
| `APP_PORT` | Host port exposed by `gateway` | `8080` |
| `APP_SECURE_COOKIE` | Set `true` when served over HTTPS | `false` (`true` in prod) |
| `APP_ENCRYPTION_KEY` | 64-char hex key (`openssl rand -hex 32`) for AES-256-GCM credential encryption | Required in prod |
| `INTERNAL_API_SECRET` | Shared secret between phpMyAdmin signon and `core-api` (`openssl rand -hex 24`) | Required in prod |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | PostgreSQL core LMS credentials | `webtech` / `...` / `webtech_forge` |
| `MYSQL_ROOT_PASSWORD` | Root password for `sandbox-mysql` | Required in prod |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Initial admin account seeded on first startup | `mentor@webtech.local` |
| `INITIAL_INVITE_CODE` / `INITIAL_INVITE_LABEL` | Initial student registration invite code seeded on first startup | `WEBTECH2026` |
| `SQL_WORKER_CONCURRENCY` | Number of isolated MySQL evaluation slots | `4` (`2` on 1-vCPU hosts) |
| `GHCR_OWNER` / `IMAGE_TAG` | Container registry owner and image tag used by `docker-compose.prod.yml` | `fzrilsh` / `latest` |
