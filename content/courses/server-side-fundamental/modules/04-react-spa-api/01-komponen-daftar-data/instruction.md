# Menampilkan Daftar Data dari API & Menjaga `data-testid`

Lihat tab **`template.html`** (hanya-baca) untuk melihat struktur elemen dan atribut `data-testid` yang wajib dipertahankan.

## Tugas Anda

Lengkapi `src/App.jsx`:
1. Saat komponen pertama kali tampil (`useEffect`), ambil data dari `GET /api/books` (menggunakan `axios.get('/api/books')` atau `fetch('/api/books')`). Format respons API adalah:
   ```json
   {
     "status": "success",
     "data": {
       "books": [
         { "id": 1, "title": "Dasar Web", "author": "Andi", "stock": 5 }
       ]
     }
   }
   ```
2. Selama proses mengambil data, tampilkan elemen dengan `data-testid="loading-state"` berisi teks `"Memuat daftar buku..."`.
3. Jika daftar buku kosong, tampilkan elemen dengan `data-testid="empty-state"` berisi teks `"Belum ada buku tersedia."`.
4. Jika data tersedia, tampilkan tiap buku di dalam `<ul data-testid="book-list">` dengan masing-masing `<li data-testid="book-item">` yang memuat judul buku, nama penulis, dan stok.

> **Penting:** Jangan mengubah atau menghapus nilai atribut `data-testid`!
