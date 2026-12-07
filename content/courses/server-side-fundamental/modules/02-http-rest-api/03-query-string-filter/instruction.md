# Menyaring Data dengan Query String (`?key=value`)

Kalau Path Parameter (`/books/1`) dipakai untuk menunjuk **satu data spesifik**, maka **Query String** (ditulis setelah tanda `?`, misalnya `/books?category=Pemrograman`) dipakai untuk **menyaring atau mencari** daftar data.

## Langkah Praktik

| Langkah | Method | Path | Status Diharapkan | Tujuan |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `GET` | `/books?category=Pemrograman` | `200` | Menyaring daftar buku kategori `'Pemrograman'` |
| 2 | `GET` | `/books?author=Budi` | `200` | Menyaring daftar buku penulis `'Budi'` |

Setelah kedua pencarian berhasil (`200 OK`), tekan **Periksa Jawaban**.
