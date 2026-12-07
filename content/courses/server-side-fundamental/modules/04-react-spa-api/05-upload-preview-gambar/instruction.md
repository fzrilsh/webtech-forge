# Upload File Gambar, Validasi Ukuran, & Live Preview (`FormData`)

Sebelum mengirim file gambar ke backend Laravel (`POST /api/posters`), aplikasi React yang baik akan memvalidasi format serta ukuran gambar di browser dan menampilkan **preview gambar secara langsung** memakai `URL.createObjectURL(file)`.

## Tugas Anda

Lengkapi `src/App.jsx` sesuai spesifikasi elemen dan aturan berikut:

| Elemen / Kondisi | Atribut `data-testid` | Ketentuan |
| :--- | :--- | :--- |
| Form upload | `upload-form` (`<form>`) | Menangani `onSubmit` dan mengirim `FormData` (`title`, `cover`) ke `POST /api/posters` |
| Input judul | `input-title` (`<input type="text">`) | Menyimpan judul poster |
| Input file | `file-input` (`<input type="file">`) | Membaca file terpilih (`e.target.files[0]`) dan memvalidasinya langsung saat dipilih (`onChange`) |
| Preview gambar | `image-preview` (`<img />`) | Tampil **hanya jika file valid**, memakai `src` dari `URL.createObjectURL(file)` |
| Pesan error file / API | `file-error` (`<p>`) | Tampil jika format atau ukuran file tidak sah, atau jika server membalas `422` |
| Tombol kirim | `upload-btn` (`<button>`) | Mengirim form |
| Pesan sukses (`201`) | `upload-success` (`<p>`) | Menampilkan teks sukses beserta `data.poster.cover_url` dari server |

### Aturan Validasi Client-Side Saat Memilih File
1. **Tipe file (`file.type`):** Hanya izinkan `image/jpeg`, `image/png`, atau `image/webp`. Jika format lain dipilih:
   - Kosongkan preview (`<img data-testid="image-preview">` tidak dirender).
   - Tampilkan teks `"Format file harus JPG, PNG, atau WebP."` di `<p data-testid="file-error">`.
2. **Ukuran file (`file.size`):** Harus antara `10 KB` (`10240` byte) sampai `2 MB` (`2097152` byte). Jika di luar rentang:
   - Kosongkan preview.
   - Tampilkan teks `"Ukuran gambar harus antara 10 KB sampai 2 MB."` di `<p data-testid="file-error">`.
3. **Preview & Cleanup:** Gunakan `URL.createObjectURL(file)` saat file lolos validasi, dan panggil `URL.revokeObjectURL(url)` di cleanup `useEffect` agar memori browser tidak bocor.
