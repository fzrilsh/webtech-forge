# Relasi Eloquent & JsonResource

Di database sudah tersedia model `Order` yang memiliki relasi `member()` (`BelongsTo Member`) dan `book()` (`BelongsTo Book`). Perhatikan file referensi `app/Models/Order.php` di tab hanya-baca.

## Tugas Anda

1. Daftarkan `GET /api/orders` di `routes/api.php` menuju `OrderController@index`.
2. Di `OrderResource.php`, format setiap item pesanan menjadi struktur berikut:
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
3. Di `OrderController@index`, gunakan `Order::with(['member', 'book'])->orderBy('id')->get()`, lalu kembalikan:
   ```json
   {
     "status": "success",
     "data": {
       "orders": [ ... ]
     }
   }
   ```
   *(Gunakan `OrderResource::collection($orders)` di dalam `"orders"`)*
