# Alur Pemesanan Mini: Hitung Total, `409` Stok, & Format Rupiah

Pada latihan penutup ini, tersedia file utilitas `src/utils.js` (lihat tab hanya-baca) yang menyediakan `formatRupiah(amount)`.

## Tugas Anda

Lengkapi `src/App.jsx`:
1. Harga satuan produk adalah `25000`. Sediakan input jumlah (`data-testid="qty-input"`, default `1`) dan tampilkan total harga otomatis menggunakan `formatRupiah(qty * 25000)` pada `<p data-testid="total-display">`.
2. Saat tombol `<button data-testid="order-btn">` diklik, kirim `POST /api/purchases` dengan `{ product_id: 1, quantity: Number(qty) }`.
3. Jika API membalas **`201`**, tampilkan kode referensi dari `data.purchase.reference_code` di `<p data-testid="order-success">`.
4. Jika API membalas **`409`** (stok habis/tidak cukup), tampilkan pesan error dari API (`err.response.data.message`) di `<p data-testid="order-error">`.
