# Multi-Entity Auth: `User` & `Admin` di `config/auth.php` + Sanctum

Dalam aplikasi nyata sering ada **lebih dari satu entitas akun** dengan tabel terpisah, misalnya **`users`** dan **`admins`**. Agar token milik `User` tidak bisa mengakses route `Admin` (dan sebaliknya), Anda harus mengatur **guard** dan **provider** di `config/auth.php` lalu mengikatnya ke middleware masing-masing.

Tersedia tabel `users` dan `admins` serta model `App\Models\User` (lihat tab hanya-baca).

## Tugas Anda

### 1. Atur `config/auth.php` & Model `app/Models/Admin.php`

| Bagian Konfigurasi | Key | Pengaturan yang Diwajibkan |
| :--- | :--- | :--- |
| `providers` | `'admins'` | `['driver' => 'eloquent', 'model' => App\Models\Admin::class]` |
| `guards` | `'user'` | `['driver' => 'sanctum', 'provider' => 'users']` |
| `guards` | `'admin'` | `['driver' => 'sanctum', 'provider' => 'admins']` |
| `app/Models/Admin.php` | class `Admin` | Extend `Authenticatable`, pasang trait `HasApiTokens`, `$fillable = ['name', 'email', 'password']`, `$hidden = ['password']` |

> **Cara Kerja Sanctum Multi-Guard:** Saat middleware memakai `auth:admin`, Sanctum membaca `provider => 'admins'` dari `config/auth.php` dan memverifikasi `$tokenable instanceof App\Models\Admin`. Jika yang dikirim adalah token milik `User`, Laravel otomatis menolak dengan status `401`.

### 2. Lengkapi `routes/api.php` & `MultiAuthController.php`

| Method | Endpoint | Middleware | Controller Method | Ketentuan & Format JSON |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/user/login` | Publik | `MultiAuthController@userLogin` | Validasi `email` & `password` (`422`), cek `User` + `Hash::check` (`401`), kembalikan `200` `{"status":"success","data":{"token":"...","user":...}}` |
| `POST` | `/api/admin/login` | Publik | `MultiAuthController@adminLogin` | Validasi `email` & `password` (`422`), cek `Admin` + `Hash::check` (`401`), kembalikan `200` `{"status":"success","data":{"token":"...","admin":...}}` |
| `GET` | `/api/user/me` | `auth:user` | `MultiAuthController@userMe` | Kembalikan `200` `{"status":"success","data":{"actor_type":"user","user":$request->user('user')}}` |
| `GET` | `/api/admin/dashboard` | `auth:admin` | `MultiAuthController@adminDashboard` | Kembalikan `200` `{"status":"success","data":{"actor_type":"admin","admin":$request->user('admin'),"total_users":User::count()}}` |
