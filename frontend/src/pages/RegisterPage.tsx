import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Terminal, Sun, Moon } from 'lucide-react';
import { apiRequest, ApiError } from '../lib/api';
import { useAuth } from '../lib/authContext';
import type { User } from '../types/api';
import type { ThemeScheme } from '../lib/theme';

interface RegisterPageProps {
  theme: ThemeScheme;
  onToggleTheme: () => void;
}

export function RegisterPage({ theme, onToggleTheme }: RegisterPageProps) {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setBusy(true);
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, inviteCode }),
      });
      setUser(res.user);
      navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fields) setFieldErrors(err.fields);
      } else {
        setError('Gagal membuat akun baru.');
      }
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
          maxWidth: 440,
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

        <h1 style={{ fontSize: 21, fontWeight: 650, margin: '8px 0 6px' }}>Buat Akun Baru</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: '0 0 22px' }}>
          Masukkan data diri dan kode undangan yang diberikan oleh pembimbing Anda.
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
            <label htmlFor="reg-name" className="field-label">Nama Lengkap</label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              className="field-input"
              placeholder="Contoh: Budi Santoso"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
          </div>

          <div className="field-group">
            <label htmlFor="reg-email" className="field-label">Alamat Email</label>
            <span id="reg-email-hint" className="field-hint">Format: nama@sekolah.id</span>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              aria-describedby="reg-email-hint"
              className="field-input"
              placeholder="nama@sekolah.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {fieldErrors.email && <p className="field-error">{fieldErrors.email}</p>}
          </div>

          <div className="field-group">
            <label htmlFor="reg-password" className="field-label">Kata Sandi</label>
            <span id="reg-pass-hint" className="field-hint">Minimal 8 karakter</span>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              aria-describedby="reg-pass-hint"
              className="field-input"
              placeholder="Minimal 8 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {fieldErrors.password && <p className="field-error">{fieldErrors.password}</p>}
          </div>

          <div className="field-group">
            <label htmlFor="reg-invite" className="field-label">Kode Undangan</label>
            <span id="reg-invite-hint" className="field-hint">Tanyakan kode kelas kepada pembimbing atau kakak tingkat Anda</span>
            <input
              id="reg-invite"
              type="text"
              required
              aria-describedby="reg-invite-hint"
              className="field-input"
              placeholder="Contoh: WEBTECH2026"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.03em' }}
            />
            {fieldErrors.inviteCode && <p className="field-error">{fieldErrors.inviteCode}</p>}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={busy}
            style={{ width: '100%', padding: '11px 16px', marginTop: 6 }}
          >
            {busy ? 'Mendaftarkan Akun...' : 'Daftar & Mulai Belajar'}
          </button>
        </form>

        <p style={{ marginTop: 20, marginBottom: 0, fontSize: 13.5, color: 'var(--text-secondary)', textAlign: 'center' }}>
          Sudah punya akun?{' '}
          <Link to="/login" style={{ fontWeight: 500 }}>
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
