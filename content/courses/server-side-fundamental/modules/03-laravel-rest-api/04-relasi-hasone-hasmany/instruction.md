# Relasi Eloquent: `hasOne`, `hasMany`, & `belongsTo`

Dalam database sekolah (lihat tab migrasi di hanya-baca):
- Satu siswa (`students`) memiliki **satu** biodata (`profiles`) menggunakan `hasOne`.
- Satu siswa (`students`) memiliki **banyak** nilai ujian (`scores`) menggunakan `hasMany`.
- Sebaliknya, `Profile` dan `Score` merujuk balik ke `Student` menggunakan `belongsTo`.

## Tugas Anda

### 1. Lengkapi Relasi di Model Eloquent

| Model | Nama Method Relasi | Tipe Return & Relasi | Target Model |
| :--- | :--- | :--- | :--- |
| `app/Models/Student.php` | `profile()` | `HasOne` (`$this->hasOne(...)`) | `Profile::class` |
| `app/Models/Student.php` | `scores()` | `HasMany` (`$this->hasMany(...)`) | `Score::class` |
| `app/Models/Profile.php` | `student()` | `BelongsTo` (`$this->belongsTo(...)`) | `Student::class` |
| `app/Models/Score.php` | `student()` | `BelongsTo` (`$this->belongsTo(...)`) | `Student::class` |

### 2. Lengkapi `routes/api.php` & `StudentController.php`

| Method | Endpoint | Controller Method | Tugas & Format Respons |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/students/{id}` | `StudentController@show` | Ambil `Student::with(['profile', 'scores'])->find($id)`. Jika tidak ada: `404` (`Student not found`). Jika ada: `200` dengan `data.student` dan `data.average_score` (rata-rata nilai `round(..., 2)`, atau `0` jika belum ada nilai). |
| `POST` | `/api/students/{id}/scores` | `StudentController@storeScore` | Jika siswa tidak ada: `404`. Validasi `subject` (`required\|string\|max:80`) dan `value` (`required\|integer\|min:0\|max:100`), kembalikan `422` jika gagal. Simpan lewat `$student->scores()->create(...)` dan kembalikan `201` dengan `{"status": "success", "data": {"score": ...}}`. |

Contoh JSON `GET /api/students/{id}` (`200`):
```json
{
  "status": "success",
  "data": {
    "student": {
      "id": 1,
      "nis": "2026001",
      "name": "Budi",
      "profile": { "id": 1, "phone": "08123", "address": "Bandung" },
      "scores": [
        { "id": 1, "subject": "PHP", "value": 90 }
      ]
    },
    "average_score": 90
  }
}
```
