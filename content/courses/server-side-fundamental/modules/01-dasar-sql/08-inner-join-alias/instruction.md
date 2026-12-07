# Menggabungkan 2 Tabel (`INNER JOIN` & Alias)

Tabel `books(id, category_id, title, stock)` menyimpan ID kategori, sedangkan nama kategori tersimpan di tabel `categories(id, name)`.
Karena kedua tabel sama-sama punya kolom `id`, kita perlu memakai **alias tabel** (`b` untuk `books`, `c` untuk `categories`) dan **alias kolom** (`AS`).

## Tugas Anda

Tulis query `SELECT` dengan `INNER JOIN` menggunakan pemetaan kolom dan aturan berikut:

| Sumber Kolom | Alias Output |
| :--- | :--- |
| `b.id` | `book_id` |
| `b.title` | `book_title` |
| `c.name` | `category_name` |
| `b.stock` | `stock` |

| Aturan Query | Ketentuan |
| :--- | :--- |
| Penggabungan (`JOIN`) | `FROM books b INNER JOIN categories c ON b.category_id = c.id` |
| Filter (`WHERE`) | Hanya buku dengan stok tersedia (`b.stock > 0`) |
| Urutan (`ORDER BY`) | `b.id ASC` |
