# Validasi 422 & Simpan Data Eloquent

Lengkapi `routes/api.php` dan `BookController.php` untuk menambah dan mengubah data buku.

## Tugas Anda

1. **`POST /api/books`** (`BookController@store`):
   - Validasi input memakai `Validator::make($request->all(), ...)`:
     - `title`: `required|string|max:150`
     - `author`: `required|string|max:120`
     - `stock`: `required|integer|min:0`
   - Jika validasi gagal, kembalikan HTTP **`422`** dengan format JSON baku:
     ```json
     {
       "status": "error",
       "message": "Invalid request data",
       "errors": { ... }
     }
     ```
   - Jika valid, simpan ke database (`Book::create(...)`) dan kembalikan HTTP **`201`**:
     ```json
     {
       "status": "success",
       "data": { "book": { ... } }
     }
     ```
2. **`PUT /api/books/{id}`** (`BookController@update`):
   - Kembalikan `404` JSON jika buku tidak ditemukan.
   - Validasi `title`, `author`, `stock` (sama seperti `store`), kembalikan `422` jika gagal.
   - Perbarui buku dan kembalikan HTTP **`200`** dengan `{"status": "success", "data": {"book": ...}}`.
