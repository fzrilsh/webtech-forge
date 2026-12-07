# Menambahkan Data Baru dengan `POST` & Status `201`

Untuk **membuat data baru** di server, kita memakai method **`POST`** disertai **Body JSON** yang berisi data yang mau disimpan.

Jika data berhasil dibuat, server membalas status **`201` (Created)**, bukan sekadar `200`.

## Langkah Praktik

| Langkah | Method | Path | Body JSON | Status Diharapkan |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `POST` | `/books` | Berisi `"title"` dan `"author"` | `201` |
| 2 | `GET` | `/books` | - | `200` (membuktikan data baru tersimpan) |

Lalu tekan **Periksa Jawaban**.
