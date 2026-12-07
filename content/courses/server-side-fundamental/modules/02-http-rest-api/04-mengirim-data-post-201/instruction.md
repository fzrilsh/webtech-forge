# Menambahkan Data Baru dengan `POST` & Status `201`

Untuk **membuat data baru** di server, kita memakai method **`POST`** disertai **Body JSON** yang berisi data yang mau disimpan.

Jika data berhasil dibuat, server membalas status **`201` (Created)** — bukan sekadar `200`.

## Langkah Praktik

1. Kirim **`POST /books`** dengan body JSON berisi `"title"` dan `"author"` (pastikan Status **`201`** muncul).
2. Setelah itu, kirim **`GET /books`** untuk membuktikan buku baru Anda benar-benar sudah tersimpan di dalam daftar!

Lalu tekan **Periksa Jawaban**.
