# Membaca Satu Data (Path Parameter & `404`)

Selain mengambil semua daftar (`/books`), kita sering hanya ingin melihat **satu item** tertentu menggunakan **Path Parameter**, misalnya `/books/1` untuk buku dengan `id = 1`.

Jika ID yang diminta ternyata tidak ada di database, server akan membalas dengan kode status **`404` (Not Found)**.

## Langkah Praktik

1. Kirim `GET /books/1` untuk mengambil detail satu buku (harus mendapat **Status 200**).
2. Kirim `GET /books/999` (ID yang tidak tersedia) untuk melihat respons **`404`**.

Setelah kedua status (`200` dan `404`) Anda coba, tekan **Periksa Jawaban**.
