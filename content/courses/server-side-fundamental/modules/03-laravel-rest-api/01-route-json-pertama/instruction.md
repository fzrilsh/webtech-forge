# Route API & Respons JSON Pertama

Pada latihan ini sudah tersedia model `App\Models\Book` dan tabel `books` (`id`, `title`, `author`, `stock`). Lihat tab `app/Models/Book.php` (hanya-baca) untuk referensi.

## Tugas Anda

Lengkapi `routes/api.php` dan `app/Http/Controllers/BookController.php`:

1. **`GET /api/books`** (`BookController@index`):
   - Ambil seluruh buku diurutkan berdasarkan `id` menaik (`orderBy('id')`).
   - Kembalikan HTTP `200` dengan format:
     ```json
     {
       "status": "success",
       "data": {
         "books": [ ... ]
       }
     }
     ```
2. **`GET /api/books/{id}`** (`BookController@show`):
   - Jika buku ditemukan, kembalikan HTTP `200` dengan format:
     ```json
     {
       "status": "success",
       "data": {
         "book": { ... }
       }
     }
     ```
   - Jika buku **tidak ditemukan**, kembalikan HTTP `404` dengan JSON:
     ```json
     {
       "status": "error",
       "message": "Book not found"
     }
     ```
