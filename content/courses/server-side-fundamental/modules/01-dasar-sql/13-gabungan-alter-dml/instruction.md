# Kasus Gabungan: `ALTER TABLE`, `CHECK`, & `UPDATE` Bersyarat

Di tabel `products` tersimpan kolom `id`, `name`, `category`, dan `price`. Toko ingin mengadakan promo diskon khusus kategori `'Alat Tulis'`.

## Tugas Anda

Jalankan rangkaian perintah SQL berikut secara berurutan:

| Tahap | Perintah | Detail Perubahan / Aturan | Kondisi |
| :--- | :--- | :--- | :--- |
| 1 | `ALTER TABLE products` | Tambah kolom `discount_percent INT NOT NULL DEFAULT 0` | - |
| 2 | `ALTER TABLE products` | Tambah aturan `CHECK (discount_percent >= 0 AND discount_percent <= 50)` | - |
| 3 | `UPDATE products` | Set `discount_percent = 15` | `WHERE category = 'Alat Tulis'` (kategori lain tetap `0`) |
