# Membuat Tabel Pertama (`CREATE TABLE`)

Sebelum bisa menyimpan data, kita harus merancang wadahnya terlebih dahulu berupa **tabel**.

## Tugas Anda

Buatlah sebuah tabel bernama **`students`** dengan kolom berikut:
1. `id` — bertipe `INT`, sebagai `PRIMARY KEY`, dan `AUTO_INCREMENT`
2. `nis` — bertipe `VARCHAR(20)`, wajib diisi (`NOT NULL`)
3. `full_name` — bertipe `VARCHAR(120)`, wajib diisi (`NOT NULL`)
4. `grade_level` — bertipe `INT`, wajib diisi (`NOT NULL`)
5. `enrolled_date` — bertipe `DATE`, boleh kosong (`NULL` diperbolehkan)

> **Tips Pemula:** `AUTO_INCREMENT` membuat nomor `id` terisi otomatis (`1, 2, 3, ...`) setiap kali ada data siswa baru masuk.
