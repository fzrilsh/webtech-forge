-- Tampilkan semua kategori meskipun belum punya produk memakai RIGHT JOIN
SELECT
    c.name AS category_name,
    p.name AS product_name,
    COALESCE(p.stock, 0) AS stock
FROM products p
-- Lanjutkan RIGHT JOIN categories c dan ORDER BY di bawah ini:
;
