# Validasi Input (422), PUT, dan DELETE

Saat pengguna mengirim data yang tidak lengkap, REST API tidak boleh crash — server akan membalas dengan kode status **`422 Unprocessable Entity`** beserta daftar error per kolom.

## Langkah Praktik

1. **Picu error validasi (`422`):** Kirim `POST /items` dengan body kosong `{}` (tanpa `name` dan `stock`) untuk melihat struktur JSON `ERR422`.
2. **Perbarui item (`200`):** Kirim `PUT /items/1` dengan body JSON misalnya `{"name": "Spidol Hitam", "stock": 25}`.
3. **Hapus item (`200`):** Kirim `DELETE /items/2` untuk menghapus item bernomor 2.

Setelah selesai, tekan **Periksa Jawaban**.
