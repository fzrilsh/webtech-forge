-- Ubah struktur tabel articles tanpa DROP TABLE:
-- 1. ADD COLUMN views INT NOT NULL DEFAULT 0
-- 2. MODIFY COLUMN title VARCHAR(150) NOT NULL
-- 3. ADD CONSTRAINT uq_articles_slug UNIQUE (slug)
-- 4. DROP COLUMN legacy_note

ALTER TABLE articles
    ADD COLUMN views INT NOT NULL DEFAULT 0;
-- Lanjutkan perintah ALTER TABLE berikutnya di bawah ini:
