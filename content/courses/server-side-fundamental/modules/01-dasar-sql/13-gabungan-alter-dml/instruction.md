# Kasus Gabungan: `ALTER TABLE`, `CHECK`, & `UPDATE` Bersyarat

Di tabel `products` tersimpan kolom `id`, `name`, `category`, dan `price`. Toko ingin mengadakan promo diskon khusus kategori `'Alat Tulis'`.

## Tugas Anda

Jalankan rangkaian perintah SQL berikut:
1. **`ALTER TABLE products`:**
   - Tambahkan kolom `discount_percent` bertipe `INT NOT NULL DEFAULT 0`.
   - Tambahkan aturan `CHECK (discount_percent >= 0 AND discount_percent <= 50)`.
2. **`UPDATE products`:**
   - Ubah `discount_percent` menjadi `15` **hanya** untuk baris dengan `category = 'Alat Tulis'`.
   - Pastikan produk kategori lain tetap memiliki `discount_percent = 0`.
