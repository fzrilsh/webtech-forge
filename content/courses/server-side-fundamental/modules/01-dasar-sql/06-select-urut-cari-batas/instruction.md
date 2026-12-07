# Pencarian Pola, Rentang, Urutan, & Batas

Di tabel `products` tersimpan kolom `id`, `name`, `category`, `price`, dan `stock`.

## Tugas Anda

Tampilkan **maksimal 3 produk termurah (`LIMIT 3`)** yang memenuhi seluruh syarat berikut:
1. Tampilkan kolom `name`, `price`, dan `stock`.
2. Nama produk mengandung kata `'Buku'` (`name LIKE '%Buku%'`).
3. Harga berada di antara `30000` dan `100000` (`price BETWEEN 30000 AND 100000`).
4. Urutkan dari **harga termurah ke termahal** (`ORDER BY price ASC, id ASC`).
