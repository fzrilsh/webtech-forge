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
    <header className="app-navbar">
      <div className="app-navbar-left">
        <Link to="/" className="app-navbar-brand">
          <Terminal size={18} color="var(--accent)" />
          <span>WebTech Forge</span>
        </Link>

        <nav aria-label="Navigasi utama" className="app-navbar-nav">
          <Link
            to="/"
            className="app-navbar-nav-link"
            style={{
              fontWeight: isDashboard ? 600 : 500,
              color: isDashboard ? 'var(--text-primary)' : 'var(--text-secondary)',
              backgroundColor: isDashboard ? 'var(--bg-elevated)' : 'transparent',
            }}
          >
            Dashboard
          </Link>
          <Link
            to="/analytics"
            className="app-navbar-nav-link"
            style={{
              fontWeight: isAnalytics ? 600 : 500,
              color: isAnalytics ? 'var(--text-primary)' : 'var(--text-secondary)',
              backgroundColor: isAnalytics ? 'var(--bg-elevated)' : 'transparent',
            }}
          >
            Analitik
          </Link>
        </nav>
      </div>

      <div className="app-navbar-right">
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
            <span className="navbar-username">{user.name}</span>
            <button
              type="button"
              className="btn btn-secondary"
              aria-label="Keluar"
              onClick={() => void logout()}
              style={{ padding: '6px 12px', fontSize: 13 }}
            >
              <LogOut size={14} />
              <span className="navbar-logout-text">Keluar</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
