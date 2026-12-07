# Mengubah Struktur Tabel (`ALTER TABLE`)

Saat aplikasi berkembang, sering kali tabel sudah berisi struktur lama yang perlu disesuaikan **tanpa menghapus tabelnya**. Untuk itu digunakan perintah `ALTER TABLE`.

Di database sudah tersedia tabel **`articles`** dengan struktur awal:

| Kolom Awal | Tipe Data | Aturan Saat Ini |
| :--- | :--- | :--- |
| `id` | `INT` | `PRIMARY KEY`, `AUTO_INCREMENT` |
| `title` | `VARCHAR(60)` | `NULL` |
| `slug` | `VARCHAR(120)` | `NOT NULL` |
| `legacy_note` | `VARCHAR(255)` | `NULL` |

## Tugas Anda

Tulis perintah **`ALTER TABLE articles`** untuk melakukan 4 perubahan berikut:

| No | Aksi | Target Kolom | Spesifikasi SQL |
| :--- | :--- | :--- | :--- |
| 1 | Tambah kolom | `views` | `ADD COLUMN views INT NOT NULL DEFAULT 0` |
| 2 | Ubah kolom | `title` | `MODIFY COLUMN title VARCHAR(150) NOT NULL` |
| 3 | Tambah constraint | `slug` | `ADD CONSTRAINT uq_articles_slug UNIQUE (slug)` |
| 4 | Hapus kolom | `legacy_note` | `DROP COLUMN legacy_note` |
