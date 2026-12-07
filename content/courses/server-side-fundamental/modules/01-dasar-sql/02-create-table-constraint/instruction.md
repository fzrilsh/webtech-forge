# Aturan Data: `UNIQUE`, `DEFAULT`, dan `CHECK`

Database yang baik mencegah data salah masuk sebelum aplikasi sempat menyimpannya.

## Tugas Anda

Buatlah tabel **`products`** dengan aturan berikut:
1. `id` — `INT`, `PRIMARY KEY`, `AUTO_INCREMENT`
2. `sku` — `VARCHAR(40)`, `NOT NULL`, **`UNIQUE`** (kode produk tidak boleh ganda)
3. `name` — `VARCHAR(120)`, `NOT NULL`
4. `price` — `INT`, `NOT NULL`, **`CHECK (price > 0)`** (harga wajib lebih dari 0)
5. `stock` — `INT`, `NOT NULL`, **`DEFAULT 0`**, **`CHECK (stock >= 0)`** (jika tidak diisi otomatis `0`, dan tidak boleh negatif)
