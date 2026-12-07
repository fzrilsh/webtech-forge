# Alur Pemesanan Mini: Hitung Total, `409` Stok, & Format Rupiah

Pada latihan penutup ini, tersedia file utilitas `src/utils.js` (lihat tab hanya-baca) yang menyediakan `formatRupiah(amount)`.

## Tugas Anda

Lengkapi `src/App.jsx` (harga satuan produk adalah `25000`):

| Elemen / Kondisi | Atribut `data-testid` | Ketentuan |
| :--- | :--- | :--- |
| Input jumlah | `qty-input` | Nilai awal default `1` |
| Tampilan total harga | `total-display` (`<p>`) | Hitung otomatis dengan `formatRupiah(qty * 25000)` |
| Tombol pesan | `order-btn` (`<button>`) | Kirim `POST /api/purchases` dengan `{ product_id: 1, quantity: Number(qty) }` |
| Respons sukses (`201`) | `order-success` (`<p>`) | Tampilkan `data.purchase.reference_code` |
| Respons stok kurang (`409`) | `order-error` (`<p>`) | Tampilkan pesan error `err.response.data.message` |
