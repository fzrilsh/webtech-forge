# Menggabungkan Tabel dengan JOIN

Pada database perpustakaan terdapat 3 tabel yang saling terhubung:
- `members(id, name)`
- `books(id, title)`
- `loans(id, member_id, book_id, status)`

## Tugas Anda

Tulis query `SELECT` menggunakan `INNER JOIN` untuk menampilkan daftar peminjaman yang masih berlangsung (`status = 'borrowed'`):
1. Tampilkan tepat 3 kolom dengan nama alias berikut:
   - `loans.id` sebagai `loan_id`
   - `members.name` sebagai `member_name`
   - `books.title` sebagai `book_title`
2. Saring hanya baris yang `loans.status = 'borrowed'`.
3. Urutkan berdasarkan `loans.id` secara menaik (`ASC`).
