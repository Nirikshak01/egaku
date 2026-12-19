import React, { useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { EgakuLogo } from './EgakuLogo';
import { ThemeToggle } from './ThemeToggle';

export type AppRoute = '/' | '/studio' | '/docs';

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
    <header className="sticky top-0 z-40 bg-[var(--surface)]/95 backdrop-blur-sm border-b border-[var(--line)]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <button
          type="button"
          onClick={() => handleLink('/')}
          aria-label="egaku home"
          className="flex items-center text-left cursor-pointer whitespace-nowrap shrink-0 py-2"
        >
          <EgakuLogo
            size={22}
            variant={1}
            wordmarkClassName="font-semibold text-[19px] leading-none"
          />
        </button>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[var(--muted)]"
        >
          <button
            type="button"
            onClick={() => handleLink('/', 'showcase')}
            className="hover:text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer py-2"
          >
            Gallery
          </button>
          <button
            type="button"
            onClick={() => handleLink('/', 'demo')}
            className="hover:text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer py-2"
          >
            Live demo
          </button>
          <button
            type="button"
            onClick={() => handleLink('/', 'monid')}
            className="hover:text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer py-2"
          >
            Monid
          </button>
          <button
            type="button"
            onClick={() => handleLink('/docs')}
            className={`hover:text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer py-2 ${
              currentRoute === '/docs' ? 'text-[var(--ink)]' : ''
            }`}
          >
            Docs
          </button>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <a
            href="https://github.com/Nirikshak01/egaku"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-block text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors whitespace-nowrap px-2 py-2"
          >
            GitHub
          </a>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => handleLink('/studio')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open studio</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2 text-[var(--ink)] border border-[var(--line)] bg-[var(--surface)] cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[var(--line)] bg-[var(--surface)] px-4 py-4 flex flex-col gap-1 text-sm font-medium text-[var(--ink)]"
        >
          <button
            type="button"
            onClick={() => handleLink('/', 'showcase')}
            className="py-2 text-left hover:text-[var(--accent)] cursor-pointer"
          >
            Gallery
          </button>
          <button
            type="button"
            onClick={() => handleLink('/', 'demo')}
            className="py-2 text-left hover:text-[var(--accent)] cursor-pointer"
          >
            Live demo
          </button>
          <button
            type="button"
            onClick={() => handleLink('/', 'monid')}
            className="py-2 text-left hover:text-[var(--accent)] cursor-pointer"
          >
            Monid
          </button>
          <button
            type="button"
            onClick={() => handleLink('/docs')}
            className="py-2 text-left hover:text-[var(--accent)] cursor-pointer"
          >
            Docs
          </button>
          <a
            href="https://github.com/Nirikshak01/egaku"
            target="_blank"
            rel="noopener noreferrer"
            className="py-2 text-[var(--muted)] hover:text-[var(--ink)]"
          >
            GitHub
          </a>
        </nav>
      ) : null}
    </header>
  );
};
