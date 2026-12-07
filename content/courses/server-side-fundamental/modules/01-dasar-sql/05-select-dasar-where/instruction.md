# Membaca & Menyaring Data (`SELECT` & `WHERE`)

Di tabel `books` tersimpan kolom `id`, `title`, `category`, `stock`, dan `price`.

## Tugas Anda

Tulis **satu perintah `SELECT`** untuk mengambil buku yang siap dipinjam/dibeli sesuai spesifikasi berikut:

| Bagian Query | Ketentuan |
| :--- | :--- |
| Kolom Output | Tepat 3 kolom: `title`, `category`, dan `price` |
| Filter Stok (`WHERE`) | Stok masih tersedia (`stock > 0`) |
| Filter Kategori (`AND`/`OR`) | Termasuk `'Pemrograman'` atau `'Basis Data'` (`(category = 'Pemrograman' OR category = 'Basis Data')`) |
| Urutan (`ORDER BY`) | Urutkan berdasarkan `id ASC` |
