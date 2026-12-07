# Autentikasi Header & Membedakan `401` vs `403`

Dua kode status keamanan yang wajib dibedakan saat membangun API:

| Kode Status | Arti | Kondisi |
| :--- | :--- | :--- |
| `401 Unauthorized` | Belum login | Tidak mengirim header `Authorization: Bearer <token>` |
| `403 Forbidden` | Akses ditolak | Sudah login, tetapi peran akun tidak punya izin membuka endpoint |

## Langkah Praktik

| Langkah | Method | Path | Header / Body | Status Diharapkan |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `GET` | `/auth/me` | Tanpa header `Authorization` | `401` |
| 2 | `POST` | `/auth/login` | `{"email": "siswa@sekolah.id", "password": "rahasia123"}` lalu klik **Pakai Token Hasil Login** | `200` |
| 3 | `GET` | `/auth/me` | Memakai Bearer token | `200` |
| 4 | `GET` | `/admin/reports` | Memakai Bearer token siswa yang sama | `403` |

Setelah semua status (`401`, `200`, `403`) muncul, tekan **Periksa Jawaban**.
