-- Gabungkan orders (o), customers (c), dan products (p), lalu agregasi laporan
SELECT
    c.name AS customer_name,
    COUNT(o.id) AS total_orders,
    SUM(o.qty) AS total_qty,
    SUM(o.qty * p.price) AS total_spent
FROM orders o
-- Lanjutkan INNER JOIN, WHERE, GROUP BY, HAVING, dan ORDER BY di bawah ini:
;
