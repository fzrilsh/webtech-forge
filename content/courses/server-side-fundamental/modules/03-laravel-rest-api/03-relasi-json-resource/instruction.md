# Relasi Eloquent & JsonResource

Di database sudah tersedia model `Order` yang memiliki relasi `member()` (`BelongsTo Member`) dan `book()` (`BelongsTo Book`). Perhatikan file referensi `app/Models/Order.php` di tab hanya-baca.

## Tugas Anda

Lengkapi route, resource, dan controller sesuai tabel spesifikasi berikut:

| Komponen | File | Tugas Utama |
| :--- | :--- | :--- |
| Route API | `routes/api.php` | Daftarkan `GET /api/orders` menuju `OrderController@index` |
| Resource | `app/Http/Resources/OrderResource.php` | Format setiap item pesanan dengan relasi `member` dan `book` |
| Controller | `app/Http/Controllers/OrderController.php` | Ambil `Order::with(['member', 'book'])->orderBy('id')->get()` dan kembalikan `OrderResource::collection($orders)` di key `"orders"` |

Struktur JSON tiap item di `OrderResource.php`:
```json
{
  "id": 1,
  "order_code": "ORD-001",
  "quantity": 2,
  "total_price": 100000,
  "member": {
    "id": 1,
    "name": "Andi"
  },
  "book": {
    "id": 3,
    "title": "Dasar Laravel"
  }
}
```

Format respons akhir dari `OrderController@index` (`200`):
```json
{
  "status": "success",
  "data": {
    "orders": [ ... ]
  }
}
```
