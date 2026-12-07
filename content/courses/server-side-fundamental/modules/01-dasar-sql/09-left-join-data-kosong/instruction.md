# Mencari Data Tanpa Pasangan (`LEFT JOIN`)

Berbeda dengan `INNER JOIN` yang membuang baris tanpa pasangan, **`LEFT JOIN`** mempertahankan seluruh baris dari tabel sebelah kiri (`members`) meskipun belum memiliki catatan di tabel kanan (`loans`). Kolom dari `loans` akan bernilai `NULL`.

## Tugas Anda

Temukan anggota yang **belum pernah meminjam buku sama sekali** sesuai spesifikasi berikut:

| Sumber Kolom | Alias Output |
| :--- | :--- |
| `m.id` | `member_id` |
| `m.name` | `member_name` |

| Aturan Query | Ketentuan |
| :--- | :--- |
| Penggabungan (`JOIN`) | `FROM members m LEFT JOIN loans l ON l.member_id = m.id` |
| Filter (`WHERE`) | Hanya baris tanpa pinjaman (`l.id IS NULL`) |
| Urutan (`ORDER BY`) | `m.id ASC` |
