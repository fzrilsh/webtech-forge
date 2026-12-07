# `JOIN` Multi-Tabel & Relasi Ganda dengan Alias

Sering kali satu tabel memiliki **dua foreign key** yang sama-sama merujuk ke tabel `users`.
Di database tersedia:
- `users(id, name)`
- `projects(id, name)`
- `tasks(id, project_id, creator_id, assignee_id, title, status)`

Karena `creator_id` dan `assignee_id` sama-sama merujuk ke `users(id)`, Anda wajib melakukan `JOIN` ke `users` **dua kali dengan alias berbeda** (`creator` dan `assignee`), lalu memberi alias kolom agar tidak bentrok.

## Tugas Anda

Tulis query `SELECT` untuk tugas yang belum selesai (`t.status != 'done'`):
1. Tampilkan 5 kolom dengan alias tepat:
   - `t.id` sebagai `task_id`
   - `t.title` sebagai `task_title`
   - `p.name` sebagai `project_name`
   - `creator.name` sebagai `creator_name`
   - `assignee.name` sebagai `assignee_name`
2. Hubungkan `tasks t` ke `projects p`, `users creator`, dan `users assignee`.
3. Saring `WHERE t.status != 'done'` dan urutkan berdasarkan `t.id ASC`.
