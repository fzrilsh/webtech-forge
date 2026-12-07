import React, { useEffect, useState } from 'react';
import axios from 'axios';

export default function App() {
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // TODO: validasi tipe (jpg/png/webp) & ukuran (10 KB - 2 MB) saat pilih file, buat preview via URL.createObjectURL, kirim FormData ke POST /api/posters
  return (
    <form data-testid="upload-form">
      <input data-testid="input-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Judul Poster" />
      <input data-testid="file-input" type="file" accept="image/jpeg,image/png,image/webp" />
      <button data-testid="upload-btn" type="submit">Unggah Poster</button>
    </form>
  );
}
