# Autentikasi Token & Transaksi Atomik

Di sistem ini sudah tersedia model `User` (sudah memakai `HasApiTokens` Sanctum), `Product(id, name, price, stock)`, dan `Purchase(id, user_id, product_id, reference_code, quantity, total_amount)`.

## Tugas Anda

Lengkapi endpoint autentikasi dan transaksi pembelian sesuai spesifikasi berikut:

| Method | Endpoint | Middleware | Controller Method | Ketentuan Utama |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/login` | Publik | `AuthController@login` | Validasi `email` & `password` (`422`), cek `Hash::check` (`401` jika salah), terbitkan token Sanctum (`200`) |
| `POST` | `/api/purchases` | `auth:sanctum` | `PurchaseController@store` | Validasi `product_id` & `quantity`, jalankan `DB::transaction` dengan `Product::lockForUpdate()` |

Rincian aturan & kode status:

| Kondisi | Kode Status | Format JSON |
| :--- | :--- | :--- |
| Kredensial login salah | `401` | `{"status": "error", "message": "Invalid credentials"}` |
| Login berhasil | `200` | `{"status": "success", "data": {"token": "..."}}` |
| `POST /api/purchases` tanpa token valid | `401` | Otomatis ditolak oleh middleware `auth:sanctum` |
| Input `product_id` (`required\|integer\|exists:products,id`) / `quantity` (`required\|integer\|min:1`) gagal | `422` | Respons validasi error JSON |
| Stok produk tidak cukup (`$product->stock < $quantity`) | `409` | `{"status": "error", "message": "Not enough stock"}` |
| Pembelian sukses (stok dikurangi, `total_amount = price * quantity`, `reference_code` format `PUR-XXXX`) | `201` | `{"status": "success", "data": {"purchase": ...}}` |
