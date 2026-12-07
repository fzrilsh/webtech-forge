# Menampilkan Daftar Data dari API & Menjaga `data-testid`

Lihat tab **`template.html`** (hanya-baca) untuk melihat struktur elemen dan atribut `data-testid` yang wajib dipertahankan.

## Tugas Anda

Lengkapi `src/App.jsx` agar mengambil data dari `GET /api/books` saat komponen pertama kali tampil (`useEffect`, memakai `axios.get('/api/books')` atau `fetch('/api/books')`).

Format respons API:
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

Pastikan tampilan mengikuti tabel atribut `data-testid` berikut:

| Kondisi | Atribut `data-testid` | Konten yang Ditampilkan |
| :--- | :--- | :--- |
| Sedang memuat data | `loading-state` | Teks `"Memuat daftar buku..."` |
| Daftar buku kosong | `empty-state` | Teks `"Belum ada buku tersedia."` |
| Data buku tersedia | `book-list` (`<ul>`) & `book-item` (`<li>`) | Judul buku, nama penulis, dan stok per item |

> **Penting:** Jangan mengubah atau menghapus nilai atribut `data-testid`!
