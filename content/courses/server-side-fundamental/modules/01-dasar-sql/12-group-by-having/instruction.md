# Merangkum Laporan (`GROUP BY`, `SUM`, `COUNT`, `HAVING`)

Di tabel `sales` tercatat semua transaksi penjualan dengan kolom `id`, `category`, `qty`, dan `total_amount`.

## Tugas Anda

Buat laporan ringkasan penjualan per kategori sesuai spesifikasi berikut:

| Sumber Kolom / Agregat | Alias Output |
| :--- | :--- |
| `category` | `category` |
| `COUNT(*)` | `total_orders` |
| `SUM(qty)` | `total_items` |
| `SUM(total_amount)` | `total_revenue` |

| Aturan Query | Ketentuan |
| :--- | :--- |
| Pengelompokan (`GROUP BY`) | `GROUP BY category` |
| Filter Agregat (`HAVING`) | Hanya kategori dengan `SUM(total_amount) >= 100000` |
| Urutan (`ORDER BY`) | `total_revenue DESC` (terbesar ke terkecil) |
