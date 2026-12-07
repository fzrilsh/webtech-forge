# Upload & Validasi File Gambar (`image`, `mimes`, `between`, & `Storage`)

Saat menerima file lewat REST API (`multipart/form-data`), server wajib memvalidasi jenis file yang diizinkan serta batas ukuran minimal dan maksimalnya sebelum menyimpannya ke `Storage`.

Tersedia model `App\Models\Poster` (`$fillable = ['title', 'cover_path']`) dan tabel `posters` di tab hanya-baca.

## Tugas Anda

Lengkapi `routes/api.php` dan `app/Http/Controllers/PosterController.php`:

| Method | Endpoint | Controller Method | Ketentuan Utama |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/posters` | `PosterController@store` | Validasi input & gambar (`422` jika gagal), simpan file ke disk `'public'` folder `'covers'`, kembalikan `201` beserta `cover_url` |
| `DELETE` | `/api/posters/{id}` | `PosterController@destroy` | `404` jika tidak ditemukan, hapus file fisik lewat `Storage::disk('public')->delete(...)` lalu hapus record (`200`) |

### 1. Aturan Validasi `POST /api/posters`

| Field | Aturan Validasi (`Validator::make`) | Penjelasan |
| :--- | :--- | :--- |
| `title` | `required\|string\|max:150` | Judul poster wajib diisi |
| `cover` | `required\|file\|image\|mimes:jpg,jpeg,png,webp\|between:10,2048` | Wajib file gambar `jpg`/`jpeg`/`png`/`webp` berukuran antara `10` KB sampai `2048` KB (`2 MB`) |

- Jika validasi gagal, kembalikan `422` JSON:
  ```json
  {
    "status": "error",
    "message": "Invalid request data",
    "errors": { ... }
  }
  ```
- Jika lolos:
  - Simpan file dengan `$path = $request->file('cover')->store('covers', 'public');`.
  - Buat record `Poster::create(['title' => ..., 'cover_path' => $path])`.
  - Kembalikan `201` JSON:
    ```json
    {
      "status": "success",
      "data": {
        "poster": {
          "id": 1,
          "title": "Poster LKS",
          "cover_path": "covers/...",
          "cover_url": "http://localhost/storage/covers/..."
        }
      }
    }
    ```
  *(Gunakan `Storage::disk('public')->url($path)` untuk membuat `cover_url` agar frontend bisa langsung menampilkan gambar preview)*

### 2. Aturan `DELETE /api/posters/{id}`
- Jika poster tidak ditemukan: kembalikan `404` `{"status": "error", "message": "Poster not found"}`.
- Hapus file fisik dari storage jika `cover_path` ada: `Storage::disk('public')->delete($poster->cover_path);`.
- Hapus record dari database (`$poster->delete()`) dan kembalikan `200` `{"status": "success", "message": "Poster deleted"}`.
