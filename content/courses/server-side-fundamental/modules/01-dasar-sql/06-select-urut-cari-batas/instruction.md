# Pencarian Pola, Rentang, Urutan, & Batas

Di tabel `products` tersimpan kolom `id`, `name`, `category`, `price`, dan `stock`.

## Tugas Anda

Tampilkan **maksimal 3 produk termurah** yang memenuhi seluruh spesifikasi berikut:

| Bagian Query | Ketentuan |
| :--- | :--- |
| Kolom Output | Tepat 3 kolom: `name`, `price`, dan `stock` |
| Pencarian Teks (`LIKE`) | Nama produk mengandung kata `'Buku'` (`name LIKE '%Buku%'`) |
| Rentang Harga (`BETWEEN`) | Harga di antara `30000` dan `100000` (`price BETWEEN 30000 AND 100000`) |
| Urutan (`ORDER BY`) | Harga termurah ke termahal (`ORDER BY price ASC, id ASC`) |
| Batas Jumlah (`LIMIT`) | Maksimal `3` baris (`LIMIT 3`) |
