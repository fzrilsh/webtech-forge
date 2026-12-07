# Navigasi Route & Halaman Terproteksi

Aplikasi nyata memisahkan halaman publik dan halaman yang hanya boleh dibuka setelah pengguna masuk.

## Tugas Anda

Lengkapi `src/App.jsx` memakai `react-router-dom` (`BrowserRouter`, `Routes`, `Route`, `Navigate`) sesuai spesifikasi route berikut:

| Route Path | Kondisi | Elemen / Atribut `data-testid` | Perilaku yang Diharapkan |
| :--- | :--- | :--- | :--- |
| `/` | Semua | `<div data-testid="home-page">` | Menampilkan teks `"Halaman Utama"` |
| `/login` | Klik `login-btn` | `login-page` & `login-btn` | Simpan `'demo-token'` ke `localStorage.setItem('auth_token', 'demo-token')` lalu arahkan ke `/dashboard` |
| `/dashboard` | Token kosong | - | Redirect otomatis (`<Navigate to="/login" replace />`) |
| `/dashboard` | Token tersedia | `<div data-testid="dashboard-page">` | Menampilkan teks `"Selamat datang di Dashboard"` |
