import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Terminal, Sun, Moon } from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api';
import { useAuth } from '../lib/authContext';
import type { User } from '../types/api';
import type { ThemeScheme } from '../lib/theme';

interface LoginPageProps {
  theme: ThemeScheme;
  onToggleTheme: () => void;
}

export function LoginPage({ theme, onToggleTheme }: LoginPageProps) {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setUser(res.user);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal masuk ke akun.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        position: 'relative',
      }}
    >
      <button
        type="button"
        className="btn btn-ghost"
        onClick={onToggleTheme}
        aria-label="Ubah tema warna"
        style={{ position: 'absolute', top: 20, right: 20 }}
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div
        style={{
          width: '100%',
          maxWidth: 420,
          backgroundColor: 'var(--bg-panel)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          padding: 32,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Terminal size={20} color="var(--accent)" />
          <span style={{ fontSize: 16, fontWeight: 650 }}>WebTech Forge</span>
        </div>

        <h1 style={{ fontSize: 21, fontWeight: 650, margin: '8px 0 6px' }}>Masuk untuk Belajar</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: '0 0 24px' }}>
          Lanjutkan latihan dasar pemrograman web langsung dari browser Anda.
        </p>

        {error && (
          <div
            role="alert"
            style={{
              padding: '10px 12px',
              marginBottom: 18,
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--status-fail-soft)',
              borderLeft: '3px solid var(--status-fail)',
              color: 'var(--status-fail)',
              fontSize: 13.5,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="field-group">
            <label htmlFor="login-email" className="field-label">Alamat Email</label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              className="field-input"
              placeholder="nama@sekolah.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label htmlFor="login-password" className="field-label">Kata Sandi</label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              className="field-input"
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={busy}
            style={{ width: '100%', padding: '11px 16px', marginTop: 6 }}
          >
            {busy ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <p style={{ marginTop: 20, marginBottom: 0, fontSize: 13.5, color: 'var(--text-secondary)', textAlign: 'center' }}>
          Belum punya akun?{' '}
          <Link to="/register" style={{ fontWeight: 500 }}>
            Daftar dengan kode undangan
          </Link>
        </p>
      </div>
    </div>
  );
}
