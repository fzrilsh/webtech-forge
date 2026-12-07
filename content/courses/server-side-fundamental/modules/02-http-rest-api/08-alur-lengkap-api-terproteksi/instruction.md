# Kasus Gabungan: Alur Login, Baca, Tambah, & Hapus Terproteksi

Sekarang gabungkan semua konsep HTTP yang sudah Anda pelajari dalam satu skenario nyata!

## Langkah Praktik

1. **Login (`200`):** Kirim `POST /auth/login` dengan `email: "siswa@sekolah.id"` dan `password: "rahasia123"`, lalu klik **Pakai Token Hasil Login**.
2. **Baca Daftar (`200`):** Kirim `GET /notes` dengan Bearer token.
3. **Tambah Catatan Baru (`201`):** Kirim `POST /notes` dengan body `{"title": "Siap Belajar Laravel"}` dan Bearer token.
4. **Hapus Catatan Lama (`200`):** Kirim `DELETE /notes/1` dengan Bearer token.

Setelah keempat langkah sukses, tekan **Periksa Jawaban**.
