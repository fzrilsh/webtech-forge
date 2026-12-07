# Logika Bisnis Controller: Kuota Pinjam, Status, & Denda

Controller yang baik tidak hanya melakukan CRUD polos, tetapi juga menjaga **aturan bisnis** agar data tidak pernah rusak. Di latihan ini sudah tersedia model `Member`, `Book`, dan `Loan` di tab hanya-baca.

## Tugas Anda

Lengkapi `routes/api.php` dan `app/Http/Controllers/LoanController.php`:

### 1. Endpoint `POST /api/loans` (`LoanController@borrow`)

| Kondisi / Langkah | Status HTTP | Ketentuan & Format JSON |
| :--- | :--- | :--- |
| Validasi `member_id` (`required\|integer\|exists:members,id`) dan `book_id` (`required\|integer\|exists:books,id`) gagal | `422` | `{"status": "error", "message": "Invalid request data", "errors": ...}` |
| Stok buku kosong (`$book->stock < 1`) | `409` | `{"status": "error", "message": "Book out of stock"}` |
| Anggota masih punya `>= 2` pinjaman berstatus `'borrowed'` | `409` | `{"status": "error", "message": "Borrow limit reached"}` |
| Pinjaman sah (kurangi `$book->stock` sebanyak `1`, buat `Loan` dengan `status = 'borrowed'`, `due_date = now()->addDays(7)->toDateString()`, `fine_amount = 0`) | `201` | `{"status": "success", "data": {"loan": ...}}` |

### 2. Endpoint `POST /api/loans/{id}/return` (`LoanController@returnBook`)

| Kondisi / Langkah | Status HTTP | Ketentuan & Format JSON |
| :--- | :--- | :--- |
| Data pinjaman tidak ditemukan | `404` | `{"status": "error", "message": "Loan not found"}` |
| Pinjaman sudah berstatus `'returned'` | `409` | `{"status": "error", "message": "Loan already returned"}` |
| Input `return_date` opsional (`nullable\|date_format:Y-m-d`) tidak valid | `422` | Respons error validasi JSON |
| Hitung denda: jika `return_date` (default hari ini `now()->toDateString()`) lebih dari `due_date`, `fine_amount = selisih_hari * 2000`; jika tidak terlambat `0`. Ubah `status = 'returned'`, isi `returned_at`, dan tambah `$book->stock` sebanyak `1`. | `200` | `{"status": "success", "data": {"loan": ...}}` |
