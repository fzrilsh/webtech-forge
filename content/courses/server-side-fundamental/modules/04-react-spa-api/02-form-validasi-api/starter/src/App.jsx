import React, { useState } from 'react';
import axios from 'axios';

export default function App() {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    // Kirim POST /api/books, tangani status 201 dan error 422
  }

  return (
    <div className="container">
      <h1>Tambah Buku Baru</h1>
      <form data-testid="book-form" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="title">Judul Buku</label>
          <input
            id="title"
            data-testid="input-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          {errors.title && <p data-testid="error-title">{errors.title[0]}</p>}
        </div>

        <div>
          <label htmlFor="author">Penulis</label>
          <input
            id="author"
            data-testid="input-author"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
          />
          {errors.author && <p data-testid="error-author">{errors.author[0]}</p>}
        </div>

        <button type="submit" data-testid="submit-btn">Simpan Buku</button>
      </form>
      {success && <p data-testid="success-message">{success}</p>}
    </div>
  );
}
