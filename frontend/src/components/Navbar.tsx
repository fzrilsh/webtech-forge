import { Link, useLocation } from 'react-router-dom';
import { Moon, Sun, LogOut, Terminal } from 'lucide-react';
import { useAuth } from '../lib/authContext';
import type { ThemeScheme } from '../lib/theme';

interface NavbarProps {
  theme: ThemeScheme;
  onToggleTheme: () => void;
}

export function Navbar({ theme, onToggleTheme }: NavbarProps) {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isDashboard = location.pathname === '/' || location.pathname.startsWith('/courses') || location.pathname.startsWith('/challenges');
  const isAnalytics = location.pathname.startsWith('/analytics');

  return (
    <header
      style={{
        height: 56,
        backgroundColor: 'var(--bg-panel)',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        position: 'sticky',
        top: 0,
        zIndex: 30,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
        <Link
          to="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            color: 'var(--text-primary)',
            fontWeight: 650,
            fontSize: 15,
            letterSpacing: '-0.01em',
            textDecoration: 'none',
          }}
        >
          <Terminal size={18} color="var(--accent)" />
          <span>WebTech Forge</span>
        </Link>

        <nav aria-label="Navigasi utama" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Link
            to="/"
            style={{
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              fontSize: 13.5,
              fontWeight: isDashboard ? 600 : 500,
              color: isDashboard ? 'var(--text-primary)' : 'var(--text-secondary)',
              backgroundColor: isDashboard ? 'var(--bg-elevated)' : 'transparent',
              textDecoration: 'none',
            }}
          >
            Dashboard
          </Link>
          <Link
            to="/analytics"
            style={{
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              fontSize: 13.5,
              fontWeight: isAnalytics ? 600 : 500,
              color: isAnalytics ? 'var(--text-primary)' : 'var(--text-secondary)',
              backgroundColor: isAnalytics ? 'var(--bg-elevated)' : 'transparent',
              textDecoration: 'none',
            }}
          >
            Analitik
          </Link>
        </nav>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Ganti ke tema terang lembut' : 'Ganti ke tema gelap'}
          aria-label={theme === 'dark' ? 'Ganti ke tema terang lembut' : 'Ganti ke tema gelap'}
          style={{ padding: '6px 10px' }}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        {user && (
          <>
            <span
              style={{
                fontSize: 13.5,
                color: 'var(--text-secondary)',
                paddingRight: 4,
              }}
            >
              {user.name}
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void logout()}
              style={{ padding: '6px 12px', fontSize: 13 }}
            >
              <LogOut size={14} />
              <span>Keluar</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
