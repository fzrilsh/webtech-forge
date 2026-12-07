# Membedakan Error `400` (JSON Rusak) & `422` (Validasi)

Pemula sering bingung antara error **`400`** dan **`422`**:
- **`400 Bad Request`**: Format JSON-nya sendiri rusak (misalnya kurung kurawal tidak ditutup atau koma berlebih), sehingga server bahkan tidak bisa membacanya.
- **`422 Unprocessable Entity`**: Format JSON-nya sah, tetapi isinya melanggar aturan (misalnya kolom wajib `name` atau `stock` kosong).

## Langkah Praktik

1. **Picu `400`:** Kirim `POST /items` dengan JSON rusak seperti `{"name": "Spidol",` (kurang tutup kurung).
2. **Picu `422`:** Perbaiki format JSON menjadi `{}` (JSON sah, tetapi kosong) lalu kirim lagi `POST /items`.
3. **Kirim data valid (`201`):** Isi `{"name": "Spidol", "stock": 10}` dan kirim `POST /items`.

Setelah mencoba ketiga kondisi tersebut, tekan **Periksa Jawaban**.
