# Drag & Drop Urutan Section Webpage Builder

Setelah backend menyediakan `GET /api/sections` dan `PUT /api/sections/reorder`, di sisi React kita memasang fitur **HTML5 Drag and Drop** agar pengguna bisa menarik (*drag*) kartu section dan melepasnya (*drop*) di posisi baru, lalu langsung menyimpannya ke server.

## Tugas Anda

Lengkapi `src/App.jsx` sesuai spesifikasi elemen dan event berikut:

| Elemen / Event | Atribut `data-testid` / Ketentuan | Perilaku yang Diharapkan |
| :--- | :--- | :--- |
| Daftar section (`<ul>`) | `section-list` | Memuat data awal dari `GET /api/sections` (`data.sections`) saat komponen tampil |
| Kartu section (`<li>`) | `section-item`, wajib `draggable={true}` dan `data-section-id={sec.id}` | Menampilkan nomor urut dan `sec.title` (urut sesuai `sort_order` / posisi terbaru) |
| `onDragStart` | Dipasang di tiap `section-item` | Menyimpan ID / indeks item yang sedang ditarik (bisa lewat state React maupun `e.dataTransfer`) |
| `onDragOver` | Dipasang di tiap `section-item` | **Wajib** memanggil `e.preventDefault()` agar browser mengizinkan target menerima drop |
| `onDrop` | Dipasang di tiap `section-item` | Memindahkan item yang ditarik ke posisi item tujuan, memperbarui state UI, lalu mengirim `PUT /api/sections/reorder` dengan body `{"section_ids": [...]}` |
| Status simpan (`<p>`) | `save-status` | Tampil setelah `PUT /api/sections/reorder` sukses (`200`), misal teks `"Urutan tersimpan"` |

> **Penting:** Pastikan memanggil `e.preventDefault()` di `onDragOver`, dan hitung ulang urutan array dengan tepat baik saat menarik dari **atas ke bawah** maupun dari **bawah ke atas**.
