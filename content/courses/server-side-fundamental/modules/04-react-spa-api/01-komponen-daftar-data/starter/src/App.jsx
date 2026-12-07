import React, { useEffect, useState } from 'react';
import axios from 'axios';

export default function App() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Ambil data dari GET /api/books menggunakan axios.get('/api/books')
    setLoading(false);
  }, []);

  if (loading) {
    return <p data-testid="loading-state">Memuat daftar buku...</p>;
  }

  return (
    <div className="container">
      <h1>Daftar Buku Perpustakaan</h1>
      {/* Tampilkan empty-state jika kosong, atau ul[data-testid="book-list"] dengan li[data-testid="book-item"] */}
    </div>
  );
}
