# Kasus Gabungan: `JOIN` 3 Tabel, Alias, `GROUP BY`, & `HAVING`

Di database tersedia 3 tabel transaksi:
- `customers(id, name)`
- `products(id, name, price)`
- `orders(id, customer_id, product_id, qty, status)`

## Tugas Anda

Buat laporan **pelanggan prioritas** hanya dari pesanan yang berstatus `'paid'`:
1. Tampilkan 4 kolom dengan alias tepat:
   - `c.name` sebagai `customer_name`
   - `COUNT(o.id)` sebagai `total_orders`
   - `SUM(o.qty)` sebagai `total_qty`
   - `SUM(o.qty * p.price)` sebagai `total_spent`
2. Gabungkan `orders o`, `customers c`, dan `products p` memakai `INNER JOIN`.
3. Saring hanya pesanan `WHERE o.status = 'paid'`.
4. Kelompokkan per pelanggan (`GROUP BY c.id, c.name`).
5. Saring hanya pelanggan yang total belanjanya **minimal `150000`** (`HAVING SUM(o.qty * p.price) >= 150000`).
6. Urutkan dari `total_spent DESC, c.id ASC`.

> **Eksplorasi phpMyAdmin:** Anda juga dapat membuka **Pengelola Database (phpMyAdmin)** di panel kanan bawah untuk berlatih mengelola skema serta import/export `.sql` pada database latihan pribadi Anda.
