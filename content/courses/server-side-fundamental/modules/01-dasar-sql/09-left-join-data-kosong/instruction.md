# Mencari Data Tanpa Pasangan (`LEFT JOIN`)

Berbeda dengan `INNER JOIN` yang membuang baris tanpa pasangan, **`LEFT JOIN`** mempertahankan seluruh baris dari tabel sebelah kiri (`members`) meskipun belum memiliki catatan di tabel kanan (`loans`) — kolom dari `loans` akan bernilai `NULL`.

## Tugas Anda

Temukan anggota yang **belum pernah meminjam buku sama sekali**:
1. Tampilkan 2 kolom dengan alias:
   - `m.id` sebagai `member_id`
   - `m.name` sebagai `member_name`
2. Gunakan `FROM members m LEFT JOIN loans l ON l.member_id = m.id`.
3. Saring hanya baris yang belum punya catatan pinjaman (`WHERE l.id IS NULL`).
4. Urutkan berdasarkan `m.id ASC`.
