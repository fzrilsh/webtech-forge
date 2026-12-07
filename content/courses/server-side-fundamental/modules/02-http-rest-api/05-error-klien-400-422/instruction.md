# Membedakan Error `400` (JSON Rusak) & `422` (Validasi)

Pemula sering bingung membedakan error **`400`** dan **`422`**:

| Kode Status | Arti | Penyebab Umum |
| :--- | :--- | :--- |
| `400 Bad Request` | Format JSON rusak | Kurung tidak lengkap atau koma berlebih sehingga tidak terbaca |
| `422 Unprocessable Entity` | Validasi data gagal | Format JSON sah, tetapi field wajib kosong atau salah aturan |

## Langkah Praktik

| Langkah | Method | Path | Body JSON | Status Diharapkan |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `POST` | `/items` | `{"name": "Spidol",` (JSON rusak) | `400` |
| 2 | `POST` | `/items` | `{}` (kosong) | `422` |
| 3 | `POST` | `/items` | `{"name": "Spidol", "stock": 10}` | `201` |

Setelah mencoba ketiga kondisi tersebut, tekan **Periksa Jawaban**.
