# Navigasi Route & Halaman Terproteksi

Aplikasi nyata memisahkan halaman publik dan halaman yang hanya boleh dibuka setelah pengguna masuk.

## Tugas Anda

Lengkapi `src/App.jsx` memakai `react-router-dom` (`BrowserRouter`, `Routes`, `Route`, `Navigate`):
1. Path **`/`**: tampilkan `<div data-testid="home-page">Halaman Utama</div>`.
2. Path **`/login`**: tampilkan form login sederhana (`data-testid="login-page"`). Saat tombol `<button data-testid="login-btn">` diklik, simpan token `'demo-token'` ke `localStorage.setItem('auth_token', 'demo-token')` lalu arahkan pengguna ke `/dashboard`.
3. Path **`/dashboard`**:
   - Jika `localStorage.getItem('auth_token')` **kosong**, langsung arahkan (`<Navigate to="/login" replace />`) ke `/login`.
   - Jika token tersedia, tampilkan `<div data-testid="dashboard-page">Selamat datang di Dashboard</div>`.
