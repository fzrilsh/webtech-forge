-- Temukan anggota yang belum pernah meminjam buku memakai LEFT JOIN dan IS NULL
SELECT
    m.id AS member_id,
    m.name AS member_name
FROM members m
-- Lanjutkan LEFT JOIN, WHERE l.id IS NULL, dan ORDER BY:
;
