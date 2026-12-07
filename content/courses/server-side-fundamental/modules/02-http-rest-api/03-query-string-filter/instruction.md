# Menyaring Data dengan Query String (`?key=value`)

Kalau Path Parameter (`/books/1`) dipakai untuk menunjuk **satu data spesifik**, maka **Query String** (ditulis setelah tanda `?`, misalnya `/books?category=Pemrograman`) dipakai untuk **menyaring atau mencari** daftar data.

## Langkah Praktik

1. Kirim `GET /books?category=Pemrograman` dan perhatikan hanya buku berkategori `'Pemrograman'` yang dikembalikan server.
2. Kirim `GET /books?author=Budi` untuk menyaring berdasarkan nama penulis `'Budi'`.

Setelah kedua pencarian berhasil (`200 OK`), tekan **Periksa Jawaban**.
