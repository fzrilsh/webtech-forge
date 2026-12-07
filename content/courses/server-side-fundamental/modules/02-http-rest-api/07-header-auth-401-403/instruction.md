# Autentikasi Header & Membedakan `401` vs `403`

Dua kode status keamanan yang wajib dibedakan saat membangun API:
- **`401 Unauthorized`**: Anda **belum login** (tidak mengirim `Authorization: Bearer <token>`).
- **`403 Forbidden`**: Anda **sudah login**, tetapi peran akun Anda tidak diizinkan membuka halaman tersebut (misalnya akun siswa mencoba membuka `/admin/reports`).

## Langkah Praktik

1. **Picu `401`:** Kirim `GET /auth/me` dalam keadaan header `Authorization` masih kosong.
2. **Login sebagai siswa (`200`):** Kirim `POST /auth/login` dengan body:
   ```json
   { "email": "siswa@sekolah.id", "password": "rahasia123" }
   ```
   Klik tombol **Pakai Token Hasil Login** yang muncul.
3. **Akses profil sendiri (`200`):** Kirim `GET /auth/me` menggunakan token tadi.
4. **Picu `403`:** Tetap memakai token siswa yang sama, kirim `GET /admin/reports`.

Setelah semua status (`401`, `200`, `403`) muncul, tekan **Periksa Jawaban**.
