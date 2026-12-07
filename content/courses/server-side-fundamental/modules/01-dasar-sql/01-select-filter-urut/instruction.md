# Membaca & Menyaring Daftar Buku

Sebuah perpustakaan sekolah menyimpan daftar koleksi di tabel `books` dengan kolom:
- `id`
- `title` (judul buku)
- `category` (kategori, misalnya `Pemrograman`, `Jaringan`, `Desain`)
- `stock` (jumlah buku tersedia)
- `published_year` (tahun terbit)

## Tugas Anda

Tulis **satu perintah `SELECT`** untuk menampilkan daftar buku dengan syarat berikut:
1. Tampilkan **hanya 3 kolom** secara berurutan: `title`, `category`, dan `stock`.
2. Saring hanya buku yang kategorinya `'Pemrograman'` **dan** stoknya lebih dari `0` (`stock > 0`).
3. Urutkan hasilnya berdasarkan `stock` dari yang **terbanyak ke tersedikit** (`DESC`).

> **Tips Pemula:** Gunakan `Coba Jalankan` (`Ctrl+Enter`) untuk melihat isi tabel sementara sebelum menekan `Periksa Jawaban`.
