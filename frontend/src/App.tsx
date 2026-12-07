import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/authContext';
import { useTheme } from './lib/theme';
import { Navbar } from './components/Navbar';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ChallengePage } from './pages/ChallengePage';

function ProtectedShell({ children, theme, onToggleTheme }: {
  children: React.ReactNode;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div style={{ padding: 36, color: 'var(--text-secondary)' }}>
        Memuat sesi Anda...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return (
    <>
      <Navbar theme={theme} onToggleTheme={onToggleTheme} />
      {children}
    </>
  );
}

function GuestOnly({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  const [theme, toggleTheme] = useTheme();

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <GuestOnly>
                <LoginPage theme={theme} onToggleTheme={toggleTheme} />
              </GuestOnly>
            }
          />
          <Route
            path="/register"
            element={
              <GuestOnly>
                <RegisterPage theme={theme} onToggleTheme={toggleTheme} />
              </GuestOnly>
            }
          />
          <Route
            path="/"
            element={
              <ProtectedShell theme={theme} onToggleTheme={toggleTheme}>
                <DashboardPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/analytics"
            element={
              <ProtectedShell theme={theme} onToggleTheme={toggleTheme}>
                <AnalyticsPage />
              </ProtectedShell>
            }
          />
          <Route
            path="/challenges/:id"
            element={
              <ProtectedShell theme={theme} onToggleTheme={toggleTheme}>
                <ChallengePage theme={theme} />
              </ProtectedShell>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
