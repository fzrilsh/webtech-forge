import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';

function ProtectedRoute({ children }) {
  // Periksa localStorage.getItem('auth_token'); jika tidak ada, arahkan ke /login
  return children;
}

function LoginPage() {
  const navigate = useNavigate();

  function handleLogin() {
    // Simpan 'demo-token' ke localStorage 'auth_token' lalu navigate('/dashboard')
  }

  return (
    <div data-testid="login-page">
      <h1>Masuk Akun</h1>
      <button type="button" data-testid="login-btn" onClick={handleLogin}>
        Masuk
      </button>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<div data-testid="home-page">Halaman Utama</div>} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <div data-testid="dashboard-page">Selamat datang di Dashboard</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
