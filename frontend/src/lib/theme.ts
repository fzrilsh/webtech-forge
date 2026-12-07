import { useEffect, useState } from 'react';

export type ThemeScheme = 'dark' | 'light';

const STORAGE_KEY = 'webtech-theme';

export function getSavedTheme(): ThemeScheme {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function applyTheme(scheme: ThemeScheme): void {
  try {
    localStorage.setItem(STORAGE_KEY, scheme);
  } catch {
    // ignore storage restriction
  }
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', scheme);
  }
  document.documentElement.setAttribute('data-theme', scheme);
}

export function useTheme(): [ThemeScheme, () => void] {
  const [theme, setTheme] = useState<ThemeScheme>(() => getSavedTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const next = e.newValue === 'light' ? 'light' : 'dark';
        setTheme(next);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toggle = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return [theme, toggle];
}
