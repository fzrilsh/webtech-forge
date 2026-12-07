# Aturan Data: `UNIQUE`, `DEFAULT`, dan `CHECK`

Database yang baik mencegah data salah masuk sebelum aplikasi sempat menyimpannya.

## Tugas Anda

Buatlah tabel **`products`** dengan spesifikasi kolom dan aturan berikut:

| Kolom | Tipe Data | Aturan / Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PRIMARY KEY`, `AUTO_INCREMENT` | ID unik produk |
| `sku` | `VARCHAR(40)` | `NOT NULL`, `UNIQUE` | Kode SKU produk tidak boleh ganda |
| `name` | `VARCHAR(120)` | `NOT NULL` | Nama produk |
| `price` | `INT` | `NOT NULL`, `CHECK (price > 0)` | Harga wajib lebih dari `0` |
| `stock` | `INT` | `NOT NULL`, `DEFAULT 0`, `CHECK (stock >= 0)` | Jika kosong otomatis `0`, tidak boleh negatif |
