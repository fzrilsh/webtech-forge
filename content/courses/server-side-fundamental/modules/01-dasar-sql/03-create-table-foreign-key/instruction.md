# Menghubungkan Tabel (`FOREIGN KEY` & `REFERENCES`)

Di database sudah tersedia dua tabel induk:
- `members(id, name)`
- `books(id, title)`

Sekarang buatlah tabel **`loans`** untuk mencatat peminjaman buku dengan aturan berikut:
1. `id` — `INT`, `PRIMARY KEY`, `AUTO_INCREMENT`
2. `member_id` — `INT`, `NOT NULL`, terhubung ke `members(id)` dengan **`ON DELETE CASCADE`** (jika anggota dihapus, catatan pinjamannya ikut terhapus).
3. `book_id` — `INT`, `NOT NULL`, terhubung ke `books(id)` dengan **`ON DELETE RESTRICT`** (buku tidak boleh dihapus selama masih ada di tabel peminjaman).
4. `borrowed_at` — `DATE`, `NOT NULL`
5. `status` — `VARCHAR(20)`, `NOT NULL`, `DEFAULT 'borrowed'`
