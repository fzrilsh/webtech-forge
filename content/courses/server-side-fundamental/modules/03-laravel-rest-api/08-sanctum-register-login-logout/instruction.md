# Siklus Autentikasi Sanctum: Register, Login, Profile, & Logout

Di Laravel API modern, autentikasi memakai token personal dari **Laravel Sanctum** (`HasApiTokens` sudah terpasang di model `App\Models\User`).

## Tugas Anda

Lengkapi `routes/api.php` dan `app/Http/Controllers/AuthController.php` dengan 4 endpoint berikut:

| Method | Endpoint | Middleware | Controller Method | Status Sukses & Error |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Publik | `AuthController@register` | `201` (berhasil) / `422` (validasi gagal) |
| `POST` | `/api/auth/login` | Publik | `AuthController@login` | `200` (berhasil) / `422` (kosong) / `401` (salah) |
| `GET` | `/api/auth/me` | `auth:sanctum` | `AuthController@me` | `200` / `401` (tanpa token valid) |
| `POST` | `/api/auth/logout` | `auth:sanctum` | `AuthController@logout` | `200` / `401` (tanpa token valid) |

### Aturan Tiap Endpoint

1. **`POST /api/auth/register`**
   - Validasi memakai `Validator::make($request->all(), ...)`:
     - `name`: `required\|string\|max:100`
     - `email`: `required\|email\|unique:users,email`
     - `password`: `required\|string\|min:8\|confirmed`
   - Simpan user dengan `Hash::make($request->password)` dan terbitkan token `$user->createToken('api')->plainTextToken`.
   - Kembalikan HTTP `201`:
     ```json
     {
       "status": "success",
       "data": { "user": { ... }, "token": "..." }
     }
     ```
2. **`POST /api/auth/login`**
   - Validasi `email` (`required\|email`) dan `password` (`required\|string`) -> `422` jika gagal.
   - Cek `User::where('email', ...)->first()` dan `Hash::check(...)`. Jika salah, kembalikan `401`: `{"status": "error", "message": "Invalid credentials"}`.
   - Jika benar, terbitkan token baru dan kembalikan `200` dengan `{"status": "success", "data": {"user": ..., "token": ...}}`.
3. **`GET /api/auth/me`**
   - Dilindungi `middleware('auth:sanctum')`, kembalikan `200`: `{"status": "success", "data": {"user": $request->user()}}`.
4. **`POST /api/auth/logout`**
   - Dilindungi `middleware('auth:sanctum')`, cabut token yang sedang dipakai lewat `$request->user()->currentAccessToken()->delete()`.
   - Kembalikan `200`: `{"status": "success", "message": "Logged out"}`.
