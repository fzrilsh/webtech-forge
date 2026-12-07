# Mengenal GET, POST, dan Status 404

Sebelum membangun server API sendiri, Anda perlu paham bagaimana aplikasi frontend berbicara dengan server lewat protokol **HTTP**.

Di panel kanan tersedia **Simulasi Klien HTTP** yang terhubung langsung ke server latihan pribadi Anda.

## Langkah Praktik

Lakukan 3 permintaan berikut secara berurutan (setiap permintaan otomatis dicatat):
1. **Ambil semua buku (`200 OK`):** Kirim `GET` ke path `/books`.
2. **Uji data tidak ditemukan (`404 Not Found`):** Kirim `GET` ke `/books/999` untuk melihat bagaimana server merespons ID yang tidak ada.
3. **Tambah buku baru (`201 Created`):** Pilih method `POST`, isi path `/books`, lalu kirim body JSON berisi `"title"` dan `"author"`.

Setelah ketiga langkah mendapat kode status yang diharapkan, tekan **Periksa Jawaban**.
