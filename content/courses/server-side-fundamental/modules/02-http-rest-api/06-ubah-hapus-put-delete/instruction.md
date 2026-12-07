# Mengubah & Menghapus Data (`PUT` & `DELETE`)

Di HTTP:
- **`PUT`** dipakai untuk memperbarui data yang sudah ada pada URL item spesifik (misal `/items/1`).
- **`DELETE`** dipakai untuk menghapus data pada URL item spesifik (misal `/items/2`).

## Langkah Praktik

| Langkah | Method | Path | Body JSON | Status Diharapkan | Tujuan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `PUT` | `/items/1` | `{"name": "Spidol Hitam", "stock": 25}` | `200` | Memperbarui data item 1 |
| 2 | `DELETE` | `/items/2` | - | `200` | Menghapus item 2 |
| 3 | `GET` | `/items/2` | - | `404` | Memastikan item 2 sudah hilang |

Setelah ketiga langkah selesai, tekan **Periksa Jawaban**.
