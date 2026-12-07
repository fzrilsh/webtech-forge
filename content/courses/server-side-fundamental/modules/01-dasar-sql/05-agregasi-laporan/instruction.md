# Merangkum Laporan dengan GROUP BY & HAVING

Sebuah toko kecil mencatat setiap transaksi pada tabel `sales(id, category, qty, total_amount)`.

## Tugas Anda

Buat laporan ringkasan penjualan per kategori:
1. Tampilkan 3 kolom:
   - `category`
   - `SUM(qty)` dengan alias `total_items`
   - `SUM(total_amount)` dengan alias `total_revenue`
2. Kelompokkan berdasarkan `category` (`GROUP BY category`).
3. Tampilkan **hanya kategori yang total pendapatannya (`SUM(total_amount)`) minimal `100000`** (`HAVING SUM(total_amount) >= 100000`).
4. Urutkan berdasarkan `total_revenue` dari yang **terbesar ke terkecil** (`DESC`).

> **Eksplorasi phpMyAdmin:** Di panel kanan bawah, Anda juga bisa membuka **Pengelola Database (phpMyAdmin)** untuk mencoba membuat tabel, import/export `.sql`, dan melihat isi database pribadi Anda secara visual.
