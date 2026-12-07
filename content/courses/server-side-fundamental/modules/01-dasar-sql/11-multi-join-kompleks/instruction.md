# `JOIN` Multi-Tabel & Relasi Ganda dengan Alias

Sering kali satu tabel memiliki **dua foreign key** yang sama-sama merujuk ke tabel `users`. Di database tersedia:

| Tabel | Kolom |
| :--- | :--- |
| `users` | `id`, `name` |
| `projects` | `id`, `name` |
| `tasks` | `id`, `project_id`, `creator_id`, `assignee_id`, `title`, `status` |

Karena `creator_id` dan `assignee_id` sama-sama merujuk ke `users(id)`, Anda wajib melakukan `JOIN` ke `users` **dua kali dengan alias berbeda** (`creator` dan `assignee`), lalu memberi alias kolom agar tidak bentrok.

## Tugas Anda

Tulis query `SELECT` untuk tugas yang belum selesai:

| Sumber Kolom | Alias Output |
| :--- | :--- |
| `t.id` | `task_id` |
| `t.title` | `task_title` |
| `p.name` | `project_name` |
| `creator.name` | `creator_name` |
| `assignee.name` | `assignee_name` |

| Aturan Query | Ketentuan |
| :--- | :--- |
| Relasi Tabel (`JOIN`) | Hubungkan `tasks t` ke `projects p`, `users creator`, dan `users assignee` |
| Filter (`WHERE`) | Hanya tugas belum selesai (`t.status != 'done'`) |
| Urutan (`ORDER BY`) | `t.id ASC` |
