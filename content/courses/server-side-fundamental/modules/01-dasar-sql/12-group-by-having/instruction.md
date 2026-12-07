# Merangkum Laporan (`GROUP BY`, `SUM`, `COUNT`, `HAVING`)

Di tabel `sales` tercatat semua transaksi penjualan dengan kolom `id`, `category`, `qty`, dan `total_amount`.

## Tugas Anda

Buat laporan ringkasan penjualan per kategori:
1. Tampilkan 4 kolom dengan alias:
   - `category`
   - `COUNT(*)` sebagai `total_orders`
   - `SUM(qty)` sebagai `total_items`
   - `SUM(total_amount)` sebagai `total_revenue`
2. Kelompokkan berdasarkan `category` (`GROUP BY category`).
3. Tampilkan **hanya kategori dengan `SUM(total_amount) >= 100000`** (`HAVING SUM(total_amount) >= 100000`).
4. Urutkan berdasarkan `total_revenue` dari yang **terbesar ke terkecil** (`DESC`).
