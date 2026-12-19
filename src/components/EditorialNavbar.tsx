import React, { useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { EgakuLogo } from './EgakuLogo';
import { ThemeToggle } from './ThemeToggle';

export type AppRoute = '/' | '/gallery' | '/studio' | '/docs';

export interface EditorialNavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, anchorId?: string) => void;
}

export const EditorialNavbar: React.FC<EditorialNavbarProps> = ({
  currentRoute,
  onNavigate,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLink = (route: AppRoute, anchorId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(route, anchorId);
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 pointer-events-none">
      <div className="relative w-full px-4 sm:px-6 pt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => handleLink('/')}
          aria-label="egaku home"
          className="pointer-events-auto h-12 w-12 rounded-full bg-[var(--surface)]/92 backdrop-blur-sm border border-[var(--line)] flex items-center justify-center cursor-pointer shrink-0 overflow-hidden"
        >
          <EgakuLogo
            size={36}
            variant={1}
            showWordmark={false}
          />
        </button>

        <nav
          aria-label="Primary"
          className="pointer-events-auto hidden md:flex md:absolute md:left-1/2 md:-translate-x-1/2 items-center gap-1 h-10 px-1.5 rounded-lg bg-[var(--surface)]/92 backdrop-blur-sm border border-[var(--line)] text-sm font-medium text-[var(--muted)]"
        >
          <button
            type="button"
            onClick={() => handleLink('/')}
            className={`px-3 py-1 rounded-md hover:text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer ${
              currentRoute === '/' ? 'text-[var(--ink)] bg-[var(--wall)]' : ''
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleLink('/gallery')}
            className={`px-3 py-1 rounded-md hover:text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer ${
              currentRoute === '/gallery' ? 'text-[var(--ink)] bg-[var(--wall)]' : ''
            }`}
          >
            Gallery
          </button>
          <button
            type="button"
            onClick={() => handleLink('/docs')}
            className={`px-3 py-1 rounded-md hover:text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer ${
              currentRoute === '/docs' ? 'text-[var(--ink)] bg-[var(--wall)]' : ''
            }`}
          >
            Docs
          </button>
        </nav>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 h-10 px-1.5 rounded-lg bg-[var(--surface)]/92 backdrop-blur-sm border border-[var(--line)]">
            <a
              href="https://github.com/Nirikshak01/egaku"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-block text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors whitespace-nowrap px-2.5 py-1"
            >
              GitHub
            </a>
            <ThemeToggle />
          </div>
          <button
            type="button"
            onClick={() => handleLink('/studio')}
            className="inline-flex items-center gap-2 h-10 px-3.5 text-sm font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open studio</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden h-10 w-10 grid place-items-center text-[var(--ink)] rounded-lg border border-[var(--line)] bg-[var(--surface)]/92 backdrop-blur-sm cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <nav
          aria-label="Mobile navigation"
          className="pointer-events-auto md:hidden mx-4 mt-2 rounded-lg border border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-sm px-3 py-2 flex flex-col gap-0.5 text-sm font-medium text-[var(--ink)]"
        >
          <button
            type="button"
            onClick={() => handleLink('/')}
            className={`px-2 py-2 rounded-md text-left hover:text-[var(--accent)] cursor-pointer ${
              currentRoute === '/' ? 'text-[var(--accent)] bg-[var(--wall)]' : ''
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleLink('/gallery')}
            className={`px-2 py-2 rounded-md text-left hover:text-[var(--accent)] cursor-pointer ${
              currentRoute === '/gallery' ? 'text-[var(--accent)] bg-[var(--wall)]' : ''
            }`}
          >
            Gallery
          </button>
          <button
            type="button"
            onClick={() => handleLink('/docs')}
            className={`px-2 py-2 rounded-md text-left hover:text-[var(--accent)] cursor-pointer ${
              currentRoute === '/docs' ? 'text-[var(--accent)] bg-[var(--wall)]' : ''
            }`}
          >
            Docs
          </button>
          <a
            href="https://github.com/Nirikshak01/egaku"
            target="_blank"
            rel="noopener noreferrer"
            className="px-2 py-2 text-[var(--muted)] hover:text-[var(--ink)]"
          >
            GitHub
          </a>
        </nav>
      ) : null}
    </header>
  );
};
