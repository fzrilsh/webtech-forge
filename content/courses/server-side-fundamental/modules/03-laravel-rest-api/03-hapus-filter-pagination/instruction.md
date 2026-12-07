# Filter, Sorting, Pagination, & Hapus Aman

Di aplikasi nyata, endpoint daftar data tidak boleh langsung mengembalikan ribuan baris sekaligus. Kita perlu **pencarian (`search`)**, **penyaringan (`category`)**, **pengurutan (`sort`)**, dan **pembagian halaman (`paginate`)**, serta menjaga agar produk yang sudah masuk ke pesanan tidak bisa sembarangan dihapus.

Tersedia model `App\Models\Product` (punya relasi `orderItems()`) dan `App\Models\OrderItem` di tab hanya-baca.

## Tugas Anda

Lengkapi `routes/api.php` dan `app/Http/Controllers/ProductController.php`:

| Method | Endpoint | Controller Method | Status & Ketentuan |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products` | `ProductController@index` | `200`, mendukung `?search=`, `?category=`, `?sort=price_asc\|price_desc`, `?per_page=` (default `5`) |
| `DELETE` | `/api/products/{id}` | `ProductController@destroy` | `404` jika tidak ada, `409` jika masih dipakai `orderItems()`, `200` jika aman dihapus |

### 1. Detail `GET /api/products` (`index`)
- Mulai dari `Product::query()`.
- Jika `?search=` diisi, saring kolom `name` dengan `LIKE %search%`.
- Jika `?category=` diisi, saring `category` yang cocok persis.
- Jika `?sort=price_asc` urutkan `price` naik (`asc`); jika `?sort=price_desc` urutkan `price` turun (`desc`); selain itu default urut `id asc`.
- Gunakan `->paginate($perPage)` dengan `$perPage = max(1, (int) $request->integer('per_page', 5))` dan kembalikan format:
  ```json
  {
    "status": "success",
    "data": {
      "items": [ ... ]
    },
    "meta": {
      "current_page": 1,
      "per_page": 5,
      "total": 12,
      "last_page": 3
    }
  }
  ```

### 2. Detail `DELETE /api/products/{id}` (`destroy`)

| Kondisi | HTTP Status | Format JSON |
| :--- | :--- | :--- |
| Produk tidak ditemukan | `404` | `{"status": "error", "message": "Product not found"}` |
| Masih memiliki relasi `$product->orderItems()->exists()` | `409` | `{"status": "error", "message": "Product is still referenced by orders"}` |
| Aman dihapus (`$product->delete()`) | `200` | `{"status": "success", "message": "Product deleted"}` |
