# Merancang Tabel & Aturan Data

Di database awal sudah tersedia tabel `categories(id, name)`.
Sekarang buatlah tabel **`products`** dengan aturan berikut:

1. `id` — `INT`, `PRIMARY KEY`, `AUTO_INCREMENT`
2. `category_id` — `INT`, `NOT NULL`, terhubung sebagai **`FOREIGN KEY`** ke `categories(id)` dengan aturan **`ON DELETE CASCADE`**
3. `sku` — `VARCHAR(40)`, `NOT NULL`, **`UNIQUE`** (kode produk tidak boleh kembar)
4. `name` — `VARCHAR(120)`, `NOT NULL`
5. `price` — `INT`, `NOT NULL`, dengan aturan **`CHECK (price > 0)`** (harga tidak boleh 0 atau negatif)

> **Catatan:** Sistem penilai akan menguji struktur tabel Anda sekaligus mencoba memasukkan data valid maupun data ilegal (misalnya harga `0` atau `sku` ganda) untuk memastikan aturan benar-benar aktif!
