import React, { useState } from 'react';
import axios from 'axios';
import { formatRupiah } from './utils';

const UNIT_PRICE = 25000;

export default function App() {
  const [qty, setQty] = useState(1);
  const [successRef, setSuccessRef] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleOrder() {
    // Kirim POST /api/purchases, tangani respons 201 dan error 409
  }

  return (
    <div className="container">
      <h1>Pesan Buku Panduan</h1>
      <p>Harga Satuan: {formatRupiah(UNIT_PRICE)}</p>

      <label htmlFor="qty">Jumlah</label>
      <input
        id="qty"
        type="number"
        min="1"
        data-testid="qty-input"
        value={qty}
        onChange={(e) => setQty(Number(e.target.value) || 1)}
      />

      <p data-testid="total-display">{formatRupiah(qty * UNIT_PRICE)}</p>

      <button type="button" data-testid="order-btn" onClick={handleOrder}>
        Pesan Sekarang
      </button>

      {successRef && <p data-testid="order-success">{successRef}</p>}
      {errorMsg && <p data-testid="order-error">{errorMsg}</p>}
    </div>
  );
}
