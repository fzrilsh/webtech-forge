# Menampilkan Seluruh Tabel Kanan (`RIGHT JOIN`)

Jika `LEFT JOIN` mempertahankan seluruh baris tabel kiri, **`RIGHT JOIN`** mempertahankan seluruh baris dari tabel sebelah kanan (`categories`) walaupun belum ada produk yang merujuk kepadanya di tabel kiri (`products`).

## Tugas Anda

Tulis query menggunakan `RIGHT JOIN` dari `products p` ke `categories c`:
1. Tampilkan 3 kolom dengan alias:
   - `c.name` sebagai `category_name`
   - `p.name` sebagai `product_name` (bernilai `NULL` jika kategori belum punya produk)
   - `COALESCE(p.stock, 0)` sebagai `stock` (mengubah `NULL` menjadi `0`)
2. Gunakan `FROM products p RIGHT JOIN categories c ON c.id = p.category_id`.
3. Urutkan berdasarkan `c.id ASC, p.id ASC`.
