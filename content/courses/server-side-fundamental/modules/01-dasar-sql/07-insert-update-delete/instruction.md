# Mengelola Data (`INSERT`, `UPDATE`, & `DELETE` Aman)

Di tabel `members` terdapat kolom `id`, `name`, `email`, dan `status`.

## Tugas Anda

Jalankan **3 perintah SQL berurutan** pada tabel `members`:

| Urutan | Perintah | Kondisi (`WHERE`) | Perubahan Data |
| :--- | :--- | :--- | :--- |
| 1 | `INSERT INTO members` | - | `id = 4`, `name = 'Siti Aminah'`, `email = 'siti@sekolah.id'`, `status = 'active'` |
| 2 | `UPDATE members` | `WHERE id = 2` | Ubah `status` menjadi `'active'` |
| 3 | `DELETE FROM members` | `WHERE id = 3` | Hapus baris anggota dengan `id = 3` |

> **Peringatan Penting:** Selalu sertakan `WHERE` pada `UPDATE` dan `DELETE`! Jika lupa menulis `WHERE`, seluruh data anggota lain akan ikut berubah atau terhapus.
