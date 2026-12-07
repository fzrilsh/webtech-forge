# Membaca Satu Data (Path Parameter & `404`)

Selain mengambil semua daftar (`/books`), kita sering hanya ingin melihat **satu item** tertentu menggunakan **Path Parameter**, misalnya `/books/1` untuk buku dengan `id = 1`.

Jika ID yang diminta ternyata tidak ada di database, server akan membalas dengan kode status **`404` (Not Found)**.

## Langkah Praktik

| Langkah | Method | Path | Status Diharapkan | Tujuan |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `GET` | `/books/1` | `200` | Mengambil detail buku dengan `id = 1` |
| 2 | `GET` | `/books/999` | `404` | Memicu respons `Not Found` untuk ID yang tidak ada |

Setelah kedua status (`200` dan `404`) Anda coba, tekan **Periksa Jawaban**.
