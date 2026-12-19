import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { applyTheme, loadTheme, saveTheme, type ThemeMode } from '../services/theme';

export const ThemeToggle: React.FC<{ className?: string }> = ({ className }) => {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <button
      type="button"
      onClick={() => {
        const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
        setTheme(next);
        saveTheme(next);
      }}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
      data-testid="theme-toggle"
      className={`inline-flex items-center justify-center p-2 text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--wall)] transition-colors cursor-pointer ${className ?? ''}`}
    >
      {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
};
