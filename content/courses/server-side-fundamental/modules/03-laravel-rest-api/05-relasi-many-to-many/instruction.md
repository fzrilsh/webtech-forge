# Relasi Many-to-Many (`belongsToMany`, Pivot, & `sync`)

Satu artikel bisa memiliki banyak tag, dan satu tag bisa menempel pada banyak artikel. Di database tersedia tabel perantara (pivot) bernama **`article_tag`** (`article_id`, `tag_id`) seperti pada tab migrasi.

## Tugas Anda

### 1. Definisikan Relasi `belongsToMany` di Model

| Model | Nama Method | Tipe & Relasi | Keterangan |
| :--- | :--- | :--- | :--- |
| `app/Models/Article.php` | `tags()` | `BelongsToMany` | `$this->belongsToMany(Tag::class, 'article_tag')` |
| `app/Models/Tag.php` | `articles()` | `BelongsToMany` | `$this->belongsToMany(Article::class, 'article_tag')` |

### 2. Lengkapi `routes/api.php` & `ArticleController.php`

| Method | Endpoint | Controller Method | Tugas & Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/articles` | `ArticleController@index` | Muat `Article::with('tags')`, saring `?tag=<slug>` via `whereHas('tags', ...)`, urut `orderBy('id')` (`200`) |
| `POST` | `/api/articles/{id}/tags` | `ArticleController@syncTags` | `404` jika artikel tidak ada; validasi `tag_ids` (`required\|array`) & `tag_ids.*` (`integer\|exists:tags,id`) -> `422`; panggil `$article->tags()->sync($tagIds)` -> `200` |

Format JSON respons:
- **`GET /api/articles` (`200`):**
  ```json
  {
    "status": "success",
    "data": { "articles": [ ... ] }
  }
  ```
- **`POST /api/articles/{id}/tags` (`200`):**
  ```json
  {
    "status": "success",
    "data": { "article": { ... } }
  }
  ```
  *(Pastikan relasi `tags` sudah termuat pada `article` dengan `$article->load('tags')`)*
