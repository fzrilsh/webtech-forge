-- Gunakan alias tabel b (books) dan c (categories) serta alias kolom AS
SELECT
    b.id AS book_id,
    b.title AS book_title,
    c.name AS category_name,
    b.stock AS stock
FROM books b
-- Lanjutkan INNER JOIN, WHERE, dan ORDER BY di bawah ini:
;
