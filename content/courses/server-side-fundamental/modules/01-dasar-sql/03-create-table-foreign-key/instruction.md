# Menghubungkan Tabel (`FOREIGN KEY` & `REFERENCES`)

Di database sudah tersedia dua tabel induk:

| Tabel Induk | Kolom |
| :--- | :--- |
| `members` | `id`, `name` |
| `books` | `id`, `title` |

## Tugas Anda

Buatlah tabel **`loans`** untuk mencatat peminjaman buku dengan spesifikasi berikut:

| Kolom | Tipe Data | Aturan & Relasi | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PRIMARY KEY`, `AUTO_INCREMENT` | ID peminjaman |
| `member_id` | `INT` | `NOT NULL`, `REFERENCES members(id) ON DELETE CASCADE` | Jika anggota dihapus, pinjamannya ikut terhapus |
| `book_id` | `INT` | `NOT NULL`, `REFERENCES books(id) ON DELETE RESTRICT` | Buku tidak boleh dihapus selama masih tercatat dipinjam |
| `borrowed_at` | `DATE` | `NOT NULL` | Tanggal pinjam |
| `status` | `VARCHAR(20)` | `NOT NULL`, `DEFAULT 'borrowed'` | Status awal otomatis `'borrowed'` |
