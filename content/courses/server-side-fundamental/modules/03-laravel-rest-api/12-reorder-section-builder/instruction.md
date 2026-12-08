# Mengubah Urutan Section Webpage Builder (`Reorder` & `Swap`)

Pada aplikasi **Webpage Builder**, setiap halaman terdiri dari beberapa *section* (misal `Hero`, `Fitur`, `Testimoni`, `Footer`) yang urutannya disimpan di kolom `sort_order` pada tabel `page_sections`. Ketika pengguna menggeser posisi section ke atas atau bawah, backend bertanggung jawab memperbarui `sort_order` di database secara konsisten dan atomik.

Tersedia model `App\Models\PageSection` (`$fillable = ['title', 'type', 'sort_order']`) dan migrasi tabel `page_sections` di tab hanya-baca.

## Tugas Anda

Lengkapi `routes/api.php` dan `app/Http/Controllers/SectionController.php`:

| Method | Endpoint | Controller Method | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/sections` | `SectionController@index` | Mengambil seluruh section urut `sort_order` menaik (`orderBy('sort_order')->orderBy('id')->get()`) |
| `PUT` | `/api/sections/reorder` | `SectionController@reorder` | Menyimpan urutan baru berdasarkan array `section_ids` (`1, 2, 3, ...`) |
| `POST` | `/api/sections/{id}/move` | `SectionController@move` | Menggeser satu section ke atas (`up`) atau bawah (`down`) dengan menukar `sort_order` tetangganya |

### 1. Aturan `PUT /api/sections/reorder` (`reorder`)
- Validasi `section_ids` menggunakan `Validator::make`:
  - `section_ids`: `required\|array\|min:1`
  - `section_ids.*`: `required\|integer\|distinct\|exists:page_sections,id`
  - Jika gagal, kembalikan `422` JSON (`{"status": "error", "message": "Invalid request data", "errors": ...}`).
- Pastikan seluruh section yang ada di tabel ikut dikirim (`count($ids) === PageSection::count()`). Jika kurang atau tidak lengkap, kembalikan `422` JSON:
  ```json
  {
    "status": "error",
    "message": "All section IDs must be included"
  }
  ```
- Di dalam `DB::transaction`, loop array `section_ids` (`$index => $sectionId`) lalu perbarui `sort_order = $index + 1`.
- Kembalikan HTTP `200` berisi daftar terbaru terurut:
  ```json
  {
    "status": "success",
    "data": { "sections": [ ... ] }
  }
  ```

### 2. Aturan `POST /api/sections/{id}/move` (`move`)

| Kondisi | Status | Ketentuan |
| :--- | :--- | :--- |
| Section tidak ditemukan | `404` | `{"status": "error", "message": "Section not found"}` |
| Input `direction` bukan `'up'` / `'down'` (`required\|in:up,down`) | `422` | Respons error validasi JSON |
| Tukar posisi dengan tetangga terdekat | `200` | Jika `up`: cari tetangga dengan `sort_order < $section->sort_order` terurut `sort_order desc`. Jika `down`: cari `sort_order > $section->sort_order` terurut `sort_order asc`. Jika ada, tukar `sort_order` keduanya di dalam `DB::transaction`. Jika sudah paling atas/bawah, biarkan tetap. Kembalikan daftar terbaru (`data.sections`). |
