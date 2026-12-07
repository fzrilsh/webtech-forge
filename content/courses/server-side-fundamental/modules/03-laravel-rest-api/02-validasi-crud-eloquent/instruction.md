# Validasi 422 & Simpan Data Eloquent

Lengkapi `routes/api.php` dan `BookController.php` sesuai spesifikasi berikut:

| Method | Endpoint | Controller Method | Status Sukses | Status Error |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/books` | `BookController@store` | `201` (`data.book`) | `422` (`Invalid request data`) |
| `PUT` | `/api/books/{id}` | `BookController@update` | `200` (`data.book`) | `404` (tidak ditemukan), `422` (validasi gagal) |

Aturan validasi input menggunakan `Validator::make($request->all(), ...)`:

| Field | Aturan Validasi |
| :--- | :--- |
| `title` | `required\|string\|max:150` |
| `author` | `required\|string\|max:120` |
| `stock` | `required\|integer\|min:0` |

Format JSON respons:
- **Validasi gagal (`422`):**
  ```json
  {
    "status": "error",
    "message": "Invalid request data",
    "errors": { ... }
  }
  ```
- **Sukses `store` (`201`) / `update` (`200`):**
  ```json
  {
    "status": "success",
    "data": { "book": { ... } }
  }
  ```
