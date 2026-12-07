# Membuat Tabel Pertama (`CREATE TABLE`)

Sebelum bisa menyimpan data, kita harus merancang wadahnya terlebih dahulu berupa **tabel**.

## Tugas Anda

Buatlah sebuah tabel bernama **`students`** dengan struktur kolom berikut:

| Kolom | Tipe Data | Aturan | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `PRIMARY KEY`, `AUTO_INCREMENT` | Nomor urut otomatis |
| `nis` | `VARCHAR(20)` | `NOT NULL` | Nomor induk siswa (wajib diisi) |
| `full_name` | `VARCHAR(120)` | `NOT NULL` | Nama lengkap siswa |
| `grade_level` | `INT` | `NOT NULL` | Tingkat kelas |
| `enrolled_date` | `DATE` | `NULL` (opsional) | Tanggal masuk (boleh kosong) |

> **Tips Pemula:** `AUTO_INCREMENT` membuat nomor `id` terisi otomatis (`1, 2, 3, ...`) setiap kali ada data siswa baru masuk.
