# Product Requirements Document (PRD)
# WebTech Forge — Platform Pembelajaran & Evaluasi Web Technologies

- **Version:** 3.0 (Production Architecture Specification)
- **Status:** Approved for Production Implementation
- **Core Stack:** Go 1.25 (Backend & Orchestrator), React 19 + TypeScript (Frontend), Unified Docker Stack + GHCR
- **Initial Course:** Web Technologies Server-Side Fundamental (Persiapan LKS Web Technologies)

---

## 1. Product Overview & Objectives

**WebTech Forge** adalah platform pembelajaran interaktif berbasis praktik langsung (*hands-on coding*) dengan mesin evaluasi otomatis (*auto-grader*) berpenilaian parsial (*partial scoring*). Platform ini dibangun untuk membantu siswa SMK mempelajari fundamental Web Technologies secara bertahap dari nol sebelum menghadapi soal kompetisi.

Platform dirancang dengan arsitektur **course-agnostic dan pluggable**: sistem inti (Core LMS) tidak terikat pada satu teknologi atau satu jenis lomba saja. Kursus perdana **Server-Side Fundamental (SQL/MySQL, HTTP & REST API, Laravel Headless REST API, React SPA)** berperan sebagai **Course #1**, sementara course lain di masa depan (Client-Side, Speed Test, CMS/WordPress Plugin, dll.) dapat ditambahkan beserta plugin evaluator dan sandbox-nya tanpa merombak sistem inti.

### Target Utama Sistem
1. **Ramah Pemula & Bebas Setup Lokal:** Siswa cukup membuka browser untuk membaca materi bertahap, menulis kode di editor ala VS Code, menjalankan kode, dan langsung mendapat umpan balik per kriteria.
2. **Kurikulum Fundamental-First:** Materi dimulai dari konsep paling dasar menggunakan studi kasus nyata yang sederhana (perpustakaan, katalog buku, acara sekolah, toko sederhana) — bukan langsung menyalin soal lomba nasional.
3. **Antarmuka Sederhana & Nyaman di Mata:** Navigasi hanya terdiri dari **Dashboard** dan **Analitik**, menggunakan bahasa Indonesia yang ramah pemula, **tanpa badge/pill dekoratif maupun AI slop**, dengan tema **Dark Mode default** yang lembut di mata programmer (dan tombol pengalih ke Light Mode yang hangat).
4. **Siap Production di Balik Cloudflare Tunnel:** Seluruh layanan berjalan terisolasi di dalam Docker Compose menggunakan image resmi dari GHCR. Reverse proxy internal Caddy melayani HTTP polos (`auto_https off`) dan mempercayai header Cloudflare Tunnel (`CF-Connecting-IP`, `X-Forwarded-Proto`) yang sudah terpasang di server host.

---

## 2. User Roles & Permissions

| Role | Deskripsi | Hak Akses |
| :--- | :--- | :--- |
| **Student** | Peserta didik yang belajar fundamental web. | Mendaftar dengan **Kode Undangan**, mengakses kursus, membaca materi, menulis & menjalankan kode, mengirim jawaban untuk dinilai otomatis, melihat analitik belajar pribadi (`/analytics`), serta mengelola 1 database companion phpMyAdmin di dalam tugas SQL terkait. |
| **Mentor** | Guru pembimbing / pelatih. | Semua akses Student + tab **Rekap Siswa & Kode Undangan** di dalam halaman Analitik untuk memantau skor siswa, kriteria rubrik yang paling sering gagal, serta membuat/menonaktifkan kode undangan kelas. |
| **Admin** | Pengelola platform & kurikulum. | Semua akses Mentor + sinkronisasi Course-as-Code (`POST /api/admin/courses/sync`) dan pengelolaan sistem. |

---

## 3. Production System Architecture (v3.0)

### 3.1 Empat Layer Independen (Course-Agnostic)
1. **Core LMS Engine (Go):** Autentikasi berbasis session cookie (`HttpOnly`), registrasi dengan kode undangan, Course-as-Code sync, penyimpanan draft kode, orkestrasi evaluasi via Redis Streams, SSE streaming dengan heartbeat 15 detik, dan analitik pembelajaran.
2. **Workspace Registry (React Frontend):** Memetakan `workspace_type` pada challenge ke workspace yang sesuai:
   - `sql-ide` (Monaco SQL + schema-aware IntelliSense + tabel hasil query + panel companion phpMyAdmin opsional)
   - `http-client` (Mini HTTP Client interaktif terhadap Mock API Server terisolasi)
   - `multi-file-ide` (Monaco multi-tab untuk Laravel API + file referensi read-only)
   - `sandpack-react` (Monaco multi-tab + self-hosted React live preview iframe + evaluasi server-side Vitest)
3. **Evaluator Plugin Engine (Unified Server Execution Plane):**
   - **SQL Slot Pool (`eval-mysql`):** Dijalankan langsung oleh Go Worker Pool dengan slot database tetap (`eval_slot_1..N`) dan user terisolasi (`eval_worker_1..N`).
   - **HTTP Flow Grader (`eval-http-flow`):** Mengevaluasi jejak request/response user di Mock Server berbasis Redis.
   - **Laravel Worker (`eval-laravel-pest`):** Container worker terisolasi (`eval_isolated`, tanpa internet) dengan runner Go yang mengeksekusi PHP 8.4 + pre-warmed Laravel/Pest pada `tmpfs` `/dev/shm` menggunakan SQLite `:memory:` dan `cmd.Env` bersih.
   - **React Worker (`eval-react-vitest`):** Container worker terisolasi (`eval_isolated`, tanpa internet) dengan runner Go yang mengeksekusi Node 22 + Vitest + React Testing Library + jsdom + MSW Node pada `tmpfs` `/dev/shm`. Live preview tetap berjalan cepat di browser siswa, sedangkan penilaian resmi dijalankan di server agar 100% anti-manipulasi dan bebas bentrok header COOP/COEP.
4. **Task Companion Sandbox Registry (`SandboxProvider`):** Menyediakan resource eksternal terkelola di dalam konteks modul/tugas tertentu (bukan menu di navbar). Implementasi pertama: `mysql_phpmyadmin` dengan single-use Redis Signon token.

### 3.2 High-Level Production Topology

```text
               [ Browser Siswa / Mentor ]
                           |
              HTTPS (Cloudflare Edge + Tunnel)
               (Terpasang di Server Host)
                           |
        [ Caddy Reverse Proxy (Internal HTTP :80) ]
         |                                       |
  /, /api/*, /healthz                         /pma/*
         |                                       |
[ core-api (Go + React SPA) ]            [ phpMyAdmin ]
 - Session Auth & Invite Code             (Signon Auth)
 - Course-as-Code Sync                          |
 - SQL Grader (Slot Pool)                       |
 - HTTP Mock Grader                             |
 - Analytics & Sandbox Lifecycle                |
   |          |            \                    |
   v          v             v                   v
[PostgreSQL] [Redis 7]   [ MySQL 8.4 Sandbox/Eval ]
(Core DB)   (Streams,     (eval_slot_* & sb_u*)
             noeviction)
                 |
      (eval_isolated: internal=true, no internet)
          /                    \
         v                      v
[ eval-laravel ]          [ eval-react ]
Go runner + PHP 8.4       Go runner + Node 22
Pre-warmed Laravel/Pest   Pre-warmed Vitest/RTL/jsdom
```

---

## 4. Tech Stack Specification

| Komponen | Teknologi | Justifikasi Produksi |
| :--- | :--- | :--- |
| **Backend Core & Orchestrator** | Go 1.25 (`chi/v5`, `pgx/v5`, `go-sql-driver/mysql`, `go-redis/v9`) | Footprint rendah, worker pool goroutine ringan, static binary, aman untuk orchestrator & SQL auto-grader. |
| **Frontend Web Application** | React 19 + TypeScript + Vite | Ekosistem matang untuk Monaco Editor, self-hosted JSX live preview (`sucrase`), dan antarmuka modular bersih. |
| **Code Editor Engine** | Monaco Editor (`@monaco-editor/react`) | IntelliSense non-intrusif, custom completion/signature provider, Smart Tab indentation, dan shortcut VS Code standar. |
| **Core Database** | PostgreSQL 16 | Penyimpanan transaksional (`users`, `sessions`, `invite_codes`, `courses`, `modules`, `challenges`, `user_drafts`, `submissions`, `user_sandboxes`). |
| **Queue & Real-Time Broker** | Redis 7 (`appendonly yes`, `maxmemory-policy noeviction`) | Redis Streams (`XADD`/`XREADGROUP`/`XACK`) menjamin antrean job tidak pernah hilang; Pub/Sub + SSE heartbeat untuk update real-time. |
| **Grading & Sandbox DB** | MySQL 8.4 (Dedicated Instance) | Khusus untuk database ephemeral `eval_slot_*` dan sandbox pribadi siswa `sb_u*`. |
| **Database Admin Companion** | phpMyAdmin 5 (Signon Auth Mode) | Terhubung ke `sandbox-mysql` dengan single-use Redis token exchange via endpoint internal `/internal/pma/exchange`. |
| **Laravel Evaluator Worker** | Go Runner + PHP 8.4 CLI + Pre-warmed Laravel & Pest | Berjalan di jaringan `eval_isolated` (`internal: true`), `read_only: true`, `tmpfs` `/dev/shm`, clean `cmd.Env`. |
| **React Evaluator Worker** | Go Runner + Node 22 + Pre-warmed Vitest & RTL & MSW | Berjalan di jaringan `eval_isolated` (`internal: true`), `read_only: true`, `tmpfs` `/dev/shm`, clean `cmd.Env`. |
| **Reverse Proxy** | Caddy 2 (`auto_https off`) | Single entry point HTTP internal untuk SPA, API, SSE (`flush_interval -1`), dan subpath `/pma/` di belakang Cloudflare Tunnel host. |

---

## 5. UI/UX, Bahasa, & Sistem Warna

### 5.1 Navigasi & Prinsip Visual
- **Navbar Atas Minimalis:** Hanya menampilkan logo/nama **WebTech Forge**, dua tautan utama **Dashboard** (`/`) dan **Analitik** (`/analytics`), tombol pengalih tema (Gelap/Terang), nama pengguna, dan tombol **Keluar**.
- **Tanpa Badge & Tanpa AI Slop:** Dilarang menggunakan badge/pill warna-warni (`NEW`, `HARD`, `PRO`, `XP`), kartu dekoratif kosong, atau animasi berlebih. Hierarki dibangun murni melalui tipografi yang jelas, spasi, dan garis batas tipis (`1px`).
- **Bahasa UI Ramah Pemula (Bahasa Indonesia):** Istilah antarmuka menggunakan bahasa yang mudah dipahami awam teknologi (misal: *"Lanjutkan Belajar"*, *"Coba Jalankan"*, *"Periksa Jawaban"*, *"Bagian yang Perlu Diperbaiki"*, *"Buka Pengelola Database"*). Istilah teknis hanya diperkenalkan perlahan di dalam materi kursus.
- **Analitik Berfokus User (`/analytics`):**
  - Ringkasan progres belajar pribadi (jumlah latihan tuntas, rata-rata skor terbaik, total percobaan).
  - Penguasaan per modul dan per topik (`topic_tags`).
  - Daftar **Topik yang Perlu Dilatih Lagi** (kriteria rubrik yang paling sering gagal dengan penjelasan sederhana dan tautan langsung ke latihan).
  - Grafik tren skor dan riwayat percobaan terakhir.
  - Khusus Mentor/Admin: tab tambahan di dalam halaman yang sama untuk melihat rekap siswa & mengelola kode undangan.

### 5.2 Palet Warna Nyaman di Mata Programmer
Menggunakan `<meta name="color-scheme" content="dark">` sebagai default dengan toggle tersimpan di `localStorage`:
- **Dark Mode (Default — Soft Charcoal / Slate):**
  - Canvas: `#15181E`, Panel: `#1C2028`, Elevated: `#232833`, Border: `#2E3440`
  - Text utama: `#E5E9F0`, Text sekunder: `#9AA3B2`
  - Aksen primer: `#6B9EF2`
  - Status (teks/garis, tanpa badge): Lolos `#57C596`, Sebagian `#E2BA6F`, Perlu Diperbaiki `#E06C75`
- **Light Mode (Soft Warm Paper — Tidak Silau):**
  - Canvas: `#F6F5F1`, Panel: `#FDFCFA`, Elevated: `#EEECE6`, Border: `#DCD9D0`
  - Text utama: `#242933`, Text sekunder: `#5F6775`
  - Aksen primer: `#2D63C8`
  - Status: Lolos `#248A60`, Sebagian `#B07B19`, Perlu Diperbaiki `#C94A53`

---

## 6. Spesifikasi Code Editor ala VS Code (Monaco Editor)

1. **IntelliSense / Intelephense-Style Suggestions (Non-Intrusif):**
   - Popup suggestion muncul saat mengetik dan **hanya diterapkan jika user menekan `Enter` atau `Tab`** (`acceptSuggestionOnCommitCharacter: false`).
   - **PHP / Laravel Provider:** Completion kontekstual setelah `->`, `::`, `$`, dan `\`, dilengkapi **Signature Help** parameter saat mengetik `(`, hover docs ringkas, serta pengindeksan otomatis variabel/fungsi lokal yang ditulis user pada file aktif.
   - **SQL Provider:** Keyword & fungsi MySQL + **schema-aware completion** yang otomatis membaca nama tabel dan kolom dari `grader/seed.sql` tugas yang aktif + resolusi alias tabel.
   - **React / JS Provider:** TypeScript Language Service penuh dengan deklarasi tipe React 19, `react-router-dom`, dan `axios`.
2. **Shortcut Standar VS Code:**
   - `Ctrl+Space` (Windows/Linux/macOS) dan `Cmd+Space` (cadangan) untuk memunculkan suggestion manual.
   - `Ctrl+Z` / `Cmd+Z` (Undo), `Ctrl+Shift+Z` / `Cmd+Shift+Z` / `Ctrl+Y` (Redo).
   - `Ctrl+/` (Toggle Comment), `Ctrl+F` / `Ctrl+H` (Find/Replace).
   - `Ctrl+Enter` (Coba Jalankan), `Ctrl+Shift+Enter` (Periksa Jawaban).
3. **Smart Tab Indentation (Sekali Tab Langsung Pas):**
   - Saat user menekan `Tab` pada baris kosong atau baris yang indentasinya lebih dangkal daripada indentasi target blok pembungkus (`{`, `(`, `[` atau indentasi blok baris sebelumnya), editor langsung melompat ke kolom indentasi yang seharusnya dalam **sekali tekan `Tab`** (tidak perlu menekan Tab berulang-ulang dari kolom 0). `Shift+Tab` melakukan outdent satu level.
4. **Multi-Tab & Auto-Save Draft:** Mendukung tab file yang bisa diedit dan tab file referensi read-only, serta auto-save ke `localStorage` + sync debounced ke `PUT /api/challenges/:id/draft`.

---

## 7. Course #1: Web Technologies Server-Side Fundamental

Kurikulum disusun bertahap dari dasar menggunakan studi kasus sederhana yang dekat dengan keseharian:

1. **Modul 1 — Dasar Database & SQL (`01-dasar-sql`, `eval-mysql`, companion `mysql_phpmyadmin`, 14 Latihan):**
   - `01-create-table-dasar`: Membuat tabel pertama dengan tipe data, `PRIMARY KEY`, `AUTO_INCREMENT`, `NOT NULL`.
   - `02-create-table-constraint`: Aturan data `UNIQUE`, `DEFAULT`, dan `CHECK`.
   - `03-create-table-foreign-key`: Menghubungkan tabel dengan `FOREIGN KEY`, `REFERENCES`, `ON DELETE CASCADE`, dan `ON DELETE RESTRICT`.
   - `04-alter-table-struktur`: Mengubah struktur tabel memakai `ALTER TABLE` (`ADD COLUMN`, `MODIFY COLUMN`, `ADD CONSTRAINT UNIQUE`, `DROP COLUMN`).
   - `05-select-dasar-where`: Memilih kolom dan menyaring baris (`SELECT`, `WHERE`, `AND`, `OR`).
   - `06-select-urut-cari-batas`: Pencarian `LIKE`, rentang `BETWEEN`, pengurutan `ORDER BY`, dan batas `LIMIT`.
   - `07-insert-update-delete`: Mengelola data dengan aman (`INSERT`, `UPDATE`, `DELETE` + anti-collateral check).
   - `08-inner-join-alias`: Menggabungkan 2 tabel memakai `INNER JOIN`, alias tabel, dan alias kolom `AS`.
   - `09-left-join-data-kosong`: Mencari data tanpa pasangan memakai `LEFT JOIN` dan `IS NULL`.
   - `10-right-join-kategori`: Mempertahankan seluruh baris tabel kanan memakai `RIGHT JOIN` + `COALESCE`.
   - `11-multi-join-kompleks`: `JOIN` 3+ tabel dan 2 foreign key ke tabel yang sama (`creator` & `assignee` alias).
   - `12-group-by-having`: Agregasi laporan (`COUNT`, `SUM`, `GROUP BY`, `HAVING`, `ORDER BY`).
   - `13-gabungan-alter-dml`: Kasus gabungan `ALTER TABLE` + `CHECK` + `UPDATE` bersyarat.
   - `14-gabungan-join-groupby-laporan`: Kasus gabungan `JOIN` 3 tabel + alias + `GROUP BY` + `HAVING` + eksplorasi phpMyAdmin.
2. **Modul 2 — Cara Kerja HTTP & REST API (`02-http-rest-api`, `eval-http-flow`, 8 Latihan):**
   - `01-request-response-get`: Mengenal Request, Response, dan JSON melalui `GET`.
   - `02-path-param-dan-404`: Membaca satu data via Path Parameter dan status `404`.
   - `03-query-string-filter`: Menyaring daftar data menggunakan Query String (`?key=value`).
   - `04-mengirim-data-post-201`: Menambahkan data baru memakai `POST` JSON hingga status `201`.
   - `05-error-klien-400-422`: Membedakan error sintaks JSON (`400`) vs error validasi (`422`).
   - `06-ubah-hapus-put-delete`: Memperbarui (`PUT`), menghapus (`DELETE`), dan memverifikasi `404`.
   - `07-header-auth-401-403`: Header `Authorization` dan perbedaan `401 Unauthorized` vs `403 Forbidden`.
   - `08-alur-lengkap-api-terproteksi`: Kasus gabungan Login -> Bearer Token -> `GET`, `POST`, dan `DELETE`.
3. **Modul 3 — Membangun REST API dengan Laravel (`03-laravel-rest-api`, `eval-laravel-pest`):**
   - `01-route-json-pertama`: Route API pertama, response JSON konsisten, dan `404` JSON.
   - `02-validasi-crud-eloquent`: Validasi request (`422` format baku) dan simpan/ubah data via Eloquent Model.
   - `03-relasi-json-resource`: Eager Loading (`with()`) dan pemetaan output JSON menggunakan `JsonResource`.
   - `04-auth-sanctum-transaksi`: Autentikasi token (Register/Login/Logout), proteksi route, dan transaksi atomik `DB::transaction` + cek stok (`409 Conflict`).
4. **Modul 4 — Menghubungkan React ke REST API (`04-react-spa-api`, `eval-react-vitest`):**
   - `01-komponen-daftar-data`: Mengubah template HTML statis ke komponen React (menjaga `data-testid`), menampilkan data dari API beserta loading/empty state.
   - `02-form-validasi-api`: Membuat form dengan state, mengirim `POST` ke API, dan menampilkan pesan error `422` per kolom.
   - `03-routing-halaman-terproteksi`: Mengatur `react-router-dom` (`/`, `/login`, `/dashboard`) dan proteksi halaman berbasis token.
   - `04-alur-pemesanan-mini`: Alur transaksi lengkap: hitung total otomatis, kirim pesanan, tangani stok habis (`409`), dan tampilkan riwayat pesanan terformat.

---

## 8. Contracts, Database Schema, & Core API

### 8.1 Standardized Evaluator Contracts
- **`EvaluationJob`:** `{ submissionId, userId, challengeId, evaluatorType, mode, files, editableFiles, graderConfig }`
- **`EvaluationResult`:** `{ submissionId, status, score, maxScore, executionTimeMs, rubricResults: [{ criteriaId, title, topicTag, passed, score, maxScore, feedback }], runtimeOutput: { stdout, stderr, columns, rows, affectedRows } }`

### 8.2 Core Database Schema (PostgreSQL 16)
Mencakup tabel: `users`, `sessions`, `invite_codes`, `courses`, `modules`, `challenges` (termasuk `topic_tags`, `editable_files`, `reference_files`, `editor_hints`, `grader_config`), `user_drafts`, `submissions`, dan `user_sandboxes` (dengan unique partial index `idx_unique_active_sandbox_per_user`).

### 8.3 Core Endpoints
- Auth & Invite: `POST /api/auth/register` (wajib `invite_code`), `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`.
- Courses & Challenges: `GET /api/courses`, `GET /api/courses/:slug`, `GET /api/challenges/:id`, `PUT /api/challenges/:id/draft`.
- Execution & Results: `POST /api/challenges/:id/run`, `POST /api/challenges/:id/submit`, `GET /api/submissions/:id`, `GET /api/submissions/:id/stream` (SSE + 15s heartbeat), `GET /api/challenges/:id/submissions`.
- HTTP Playground Mock API: `ANY /api/mock/:challengeId/*`, `POST /api/mock/:challengeId/reset`.
- Companion Sandbox: `GET/POST/DELETE /api/sandboxes/mysql_phpmyadmin`, `POST /api/sandboxes/mysql_phpmyadmin/session`, `POST /internal/pma/exchange`.
- Analytics & Admin: `GET /api/analytics/me`, `GET /api/mentor/analytics`, `GET/POST/PATCH /api/admin/invite-codes`, `POST /api/admin/courses/sync`.

---

## 9. Security, Isolation, & Deployment (Docker + GHCR + Cloudflare Tunnel)

1. **Network & Container Hardening:**
   - `eval-laravel` dan `eval-react` hanya berada di network `eval_isolated` (`internal: true`, tanpa akses internet), berjalan sebagai non-root (`uid 1000`), `read_only: true`, `tmpfs` `/dev/shm` & `/tmp`, dan batas CPU/RAM/PIDs.
   - Runner Go di worker membangun `cmd.Env` minimal secara eksplisit (nol secret env host yang terbaca kode siswa) dan mematikan process group saat timeout.
   - Konfigurasi MySQL: `local_infile=0`, `secure_file_priv=/var/lib/mysql-files` (mengunci `LOAD_FILE` / `INTO OUTFILE` agar tidak bisa mengakses sistem file), `max_execution_time=2000`. Akun worker `eval_worker_*` dan akun sandbox `sb_u*` tidak memiliki privilege `FILE`, `SUPER`, `PROCESS`, `SHOW DATABASES`, atau `CREATE USER`.
3. **Cloudflare Tunnel Readiness:**
   - Tidak ada container `cloudflared` di `docker-compose.yml` maupun `docker-compose.prod.yml` karena Cloudflare Tunnel sudah terpasang langsung di server host.
   - Caddy (`gateway`) bind ke `${APP_BIND_HOST:-127.0.0.1}:${APP_PORT:-8080}:80` dengan `auto_https off` agar Cloudflare Tunnel di host dapat langsung meneruskan trafik ke `http://127.0.0.1:8080`.
4. **CI/CD & GHCR:**
   - GitHub Actions workflow `.github/workflows/docker-publish.yml` membuild dan mem-push 4 image ke GHCR:
     - `ghcr.io/fzrilsh/webtech-forge-core`
     - `ghcr.io/fzrilsh/webtech-forge-eval-laravel`
     - `ghcr.io/fzrilsh/webtech-forge-eval-react`
     - `ghcr.io/fzrilsh/webtech-forge-phpmyadmin`
   - Server production cukup menyalin `docker-compose.prod.yml` dan `.env`, lalu menjalankan `docker compose -f docker-compose.prod.yml pull && docker compose -f docker-compose.prod.yml up -d`.
