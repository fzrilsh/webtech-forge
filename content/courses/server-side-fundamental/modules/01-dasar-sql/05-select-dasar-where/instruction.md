# Membaca & Menyaring Data (`SELECT` & `WHERE`)

Di tabel `books` tersimpan kolom `id`, `title`, `category`, `stock`, dan `price`.

## Tugas Anda

Tulis **satu perintah `SELECT`** untuk mengambil buku yang siap dipinjam/dibeli dengan syarat:
1. Tampilkan tepat 3 kolom: `title`, `category`, dan `price`.
2. Saring hanya buku yang stoknya masih tersedia (`stock > 0`) **DAN** memenuhi salah satu kategori: `'Pemrograman'` **ATAU** `'Basis Data'` (`(category = 'Pemrograman' OR category = 'Basis Data')`).
3. Urutkan berdasarkan `id` menaik (`ORDER BY id ASC`).
