-- Hitung total_orders, total_items, dan total_revenue per kategori
SELECT
    category,
    COUNT(*) AS total_orders,
    SUM(qty) AS total_items,
    SUM(total_amount) AS total_revenue
FROM sales
-- Lanjutkan GROUP BY, HAVING, dan ORDER BY di bawah ini:
;
