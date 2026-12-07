# Route API & Respons JSON Pertama

Pada latihan ini sudah tersedia model `App\Models\Book` dan tabel `books` (`id`, `title`, `author`, `stock`). Lihat tab `app/Models/Book.php` (hanya-baca) untuk referensi.

## Tugas Anda

Lengkapi `routes/api.php` dan `app/Http/Controllers/BookController.php` sesuai spesifikasi endpoint berikut:

| Method | Endpoint | Controller Method | Kondisi & Status | Ketentuan |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/books` | `BookController@index` | `200` | Ambil seluruh buku urut `orderBy('id')` |
| `GET` | `/api/books/{id}` | `BookController@show` | `200` (ada) / `404` (tidak ada) | Kembalikan detail buku atau pesan `Book not found` |

Format JSON masing-masing respons:

- **`GET /api/books` (`200`):**
  ```json
  {
    "status": "success",
    "data": {
      "books": [ ... ]
    }
  }
  ```
- **`GET /api/books/{id}` (`200` jika ditemukan):**
  ```json
  {
    "status": "success",
    "data": {
      "book": { ... }
    }
  }
  ```
- **`GET /api/books/{id}` (`404` jika tidak ditemukan):**
  ```json
  {
    "status": "error",
    "message": "Book not found"
  }
  ```
