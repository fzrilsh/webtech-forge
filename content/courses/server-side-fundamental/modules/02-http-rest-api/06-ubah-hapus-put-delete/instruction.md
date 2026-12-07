# Mengubah & Menghapus Data (`PUT` & `DELETE`)

Di HTTP:
- **`PUT`** dipakai untuk memperbarui data yang sudah ada pada URL item spesifik (misal `/items/1`).
- **`DELETE`** dipakai untuk menghapus data pada URL item spesifik (misal `/items/2`).

## Langkah Praktik

1. **Perbarui item 1:** Kirim `PUT /items/1` dengan body JSON `{"name": "Spidol Hitam", "stock": 25}` (Status `200`).
2. **Hapus item 2:** Kirim `DELETE /items/2` (Status `200`).
3. **Pastikan sudah terhapus:** Kirim `GET /items/2` dan pastikan server sekarang membalas **`404`**.

Setelah ketiga langkah selesai, tekan **Periksa Jawaban**.
