# Menggabungkan 2 Tabel (`INNER JOIN` & Alias)

Tabel `books(id, category_id, title, stock)` menyimpan ID kategori, sedangkan nama kategori tersimpan di tabel `categories(id, name)`.
Karena kedua tabel sama-sama punya kolom `id`, kita perlu memakai **alias tabel** (`b` untuk `books`, `c` untuk `categories`) dan **alias kolom** (`AS`).

## Tugas Anda

Tulis query `SELECT` dengan `INNER JOIN`:
1. Tampilkan tepat 4 kolom dengan nama alias berikut:
   - `b.id` sebagai `book_id`
   - `b.title` sebagai `book_title`
   - `c.name` sebagai `category_name`
   - `b.stock` sebagai `stock`
2. Gabungkan `books b` dengan `categories c` pada `b.category_id = c.id`.
3. Saring hanya buku yang stoknya minimal `1` (`b.stock > 0`), urutkan berdasarkan `b.id ASC`.
