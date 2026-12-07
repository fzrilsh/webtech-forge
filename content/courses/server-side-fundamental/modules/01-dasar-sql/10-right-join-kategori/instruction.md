# Menampilkan Seluruh Tabel Kanan (`RIGHT JOIN`)

Jika `LEFT JOIN` mempertahankan seluruh baris tabel kiri, **`RIGHT JOIN`** mempertahankan seluruh baris dari tabel sebelah kanan (`categories`) walaupun belum ada produk yang merujuk kepadanya di tabel kiri (`products`).

## Tugas Anda

Tulis query menggunakan `RIGHT JOIN` dari `products p` ke `categories c` dengan ketentuan berikut:

| Sumber Kolom / Ekspresi | Alias Output | Keterangan |
| :--- | :--- | :--- |
| `c.name` | `category_name` | Nama kategori |
| `p.name` | `product_name` | Bernilai `NULL` jika kategori belum punya produk |
| `COALESCE(p.stock, 0)` | `stock` | Mengubah nilai `NULL` menjadi `0` |

| Aturan Query | Ketentuan |
| :--- | :--- |
| Penggabungan (`JOIN`) | `FROM products p RIGHT JOIN categories c ON c.id = p.category_id` |
| Urutan (`ORDER BY`) | `c.id ASC, p.id ASC` |
