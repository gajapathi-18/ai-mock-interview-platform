import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const AppContext = createContext(null);

const DEFAULT_PREFS = { autoSpeak: true, speechRate: 1, recognitionLang: 'en-US' };

function readPrefs() {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem('ami_prefs') || '{}') };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('ami_theme');
    if (saved) return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  const [prefs, setPrefsState] = useState(readPrefs);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('ami_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('ami_prefs', JSON.stringify(prefs));
  }, [prefs]);

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  const setPrefs = useCallback((patch) => setPrefsState((p) => ({ ...p, ...patch })), []);

  const value = useMemo(() => ({ theme, setTheme, toggleTheme, prefs, setPrefs }), [theme, toggleTheme, prefs, setPrefs]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
