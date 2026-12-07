# Autentikasi Token (401 & Bearer Header)

Endpoint privat tidak boleh dibuka sembarangan. Server akan mengecek header `Authorization: Bearer <TOKEN>` sebelum mengizinkan akses.

## Langkah Praktik

1. **Akses tanpa token (`401`):** Kirim `GET /notes` tanpa header `Authorization` untuk melihat respons `401 Unauthorized`.
2. **Masuk untuk ambil token (`200`):** Kirim `POST /auth/login` dengan body:
   ```json
   {
     "email": "siswa@sekolah.id",
     "password": "rahasia123"
   }
   ```
   Salin nilai `data.token` dari respons (atau klik tombol **Simpan Token** yang muncul).
3. **Akses endpoint terproteksi dengan token (`200`):** Kirim `GET /notes` dengan header `Authorization: Bearer {{token}}`.

Setelah selesai, tekan **Periksa Jawaban**.
