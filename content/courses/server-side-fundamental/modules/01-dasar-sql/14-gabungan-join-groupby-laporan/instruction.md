# Kasus Gabungan: `JOIN` 3 Tabel, Alias, `GROUP BY`, & `HAVING`

Di database tersedia 3 tabel transaksi:

| Tabel | Kolom |
| :--- | :--- |
| `customers` | `id`, `name` |
| `products` | `id`, `name`, `price` |
| `orders` | `id`, `customer_id`, `product_id`, `qty`, `status` |

## Tugas Anda

Buat laporan **pelanggan prioritas** dari pesanan yang sudah dibayar:

| Sumber Kolom / Agregat | Alias Output |
| :--- | :--- |
| `c.name` | `customer_name` |
| `COUNT(o.id)` | `total_orders` |
| `SUM(o.qty)` | `total_qty` |
| `SUM(o.qty * p.price)` | `total_spent` |

| Aturan Query | Ketentuan |
| :--- | :--- |
| Penggabungan (`JOIN`) | Hubungkan `orders o`, `customers c`, dan `products p` memakai `INNER JOIN` |
| Filter Baris (`WHERE`) | Hanya pesanan berstatus `'paid'` (`o.status = 'paid'`) |
| Pengelompokan (`GROUP BY`) | `GROUP BY c.id, c.name` |
| Filter Agregat (`HAVING`) | Hanya pelanggan dengan total belanja minimal `150000` (`SUM(o.qty * p.price) >= 150000`) |
| Urutan (`ORDER BY`) | `total_spent DESC, c.id ASC` |

> **Eksplorasi phpMyAdmin:** Anda juga dapat membuka **Pengelola Database (phpMyAdmin)** di panel kanan bawah untuk berlatih mengelola skema serta import/export `.sql` pada database latihan pribadi Anda.
