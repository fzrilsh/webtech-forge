# Kasus Gabungan: Alur Login, Baca, Tambah, & Hapus Terproteksi

Sekarang gabungkan semua konsep HTTP yang sudah Anda pelajari dalam satu skenario nyata!

## Langkah Praktik

| Langkah | Method | Path | Header / Body | Status Diharapkan |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `POST` | `/auth/login` | `{"email": "siswa@sekolah.id", "password": "rahasia123"}` lalu klik **Pakai Token Hasil Login** | `200` |
| 2 | `GET` | `/notes` | Bearer token | `200` |
| 3 | `POST` | `/notes` | Bearer token, body `{"title": "Siap Belajar Laravel"}` | `201` |
| 4 | `DELETE` | `/notes/1` | Bearer token | `200` |

Setelah keempat langkah sukses, tekan **Periksa Jawaban**.
