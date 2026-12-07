# Autentikasi Token & Transaksi Atomik

Di sistem ini sudah tersedia model `User` (sudah memakai `HasApiTokens` Sanctum), `Product(id, name, price, stock)`, dan `Purchase(id, user_id, product_id, reference_code, quantity, total_amount)`.

## Tugas Anda

1. **`POST /api/login`** (`AuthController@login`):
   - Validasi `email` & `password` (kembalikan `422` jika kosong).
   - Cek kecocokan `Hash::check($request->password, $user->password)`. Jika salah, kembalikan `401` JSON: `{"status": "error", "message": "Invalid credentials"}`.
   - Jika benar, terbitkan token `$token = $user->createToken('api')->plainTextToken` dan kembalikan `200`:
     ```json
     {
       "status": "success",
       "data": { "token": "..." }
     }
     ```
2. **`POST /api/purchases`** (`PurchaseController@store`, wajib `middleware('auth:sanctum')`):
   - Jika tanpa token valid, Laravel otomatis menolak dengan `401` (pastikan middleware `auth:sanctum` terpasang).
   - Validasi `product_id` (`required|integer|exists:products,id`) dan `quantity` (`required|integer|min:1`).
   - Jalankan di dalam `DB::transaction(function () { ... })`:
     - Ambil produk dengan `Product::lockForUpdate()->findOrFail(...)`.
     - Jika `$product->stock < $quantity`, kembalikan HTTP **`409`**:
       ```json
       {
         "status": "error",
         "message": "Not enough stock"
       }
       ```
     - Jika stok cukup: kurangi `$product->stock -= $quantity` dan simpan, hitung `$totalAmount = $product->price * $quantity` di server, buat `Purchase` dengan `reference_code` berformat `PUR-XXXX` (contoh `PUR-0001`), lalu kembalikan HTTP **`201`** dengan `{"status": "success", "data": {"purchase": ...}}`.
