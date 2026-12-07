-- Hitung total_items dan total_revenue per kategori dari tabel sales
SELECT
    category,
    SUM(qty) AS total_items,
    SUM(total_amount) AS total_revenue
FROM sales
-- Tambahkan GROUP BY, HAVING, dan ORDER BY di bawah ini:
;
