import { Link, NavLink, Outlet } from 'react-router-dom';
import { Clock, FlaskConical, Moon, ShieldAlert, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { APP_CONFIG } from '../services/config';
import { StatusBadge } from '../components/StatusBadge';

const navLinkClass = ({ isActive }) =>
  `rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-sky-500/10 text-sky-700 dark:text-sky-300'
      : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
  }`;

export function BaseLayout() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--cg-bg)] text-[var(--cg-text)]">
      <header className="sticky top-0 z-20 border-b border-[var(--cg-border)] bg-[var(--cg-surface)]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-600 text-white shadow-sm">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-semibold tracking-tight">
                {APP_CONFIG.name}
              </span>
              <span className="hidden text-xs text-[var(--cg-text-muted)] sm:block">
                Temporal GraphRAG Forensics
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-1" aria-label="Main navigation">
            <NavLink to="/" end className={navLinkClass}>
              Overview
            </NavLink>
            <NavLink to="/roadmap" className={navLinkClass}>
              Roadmap
            </NavLink>
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 md:flex">
              <StatusBadge variant="warning" icon={FlaskConical}>
                Demo Mode
              </StatusBadge>
              <StatusBadge variant="info" icon={ShieldAlert}>
                Synthetic Data
              </StatusBadge>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--cg-border)] bg-[var(--cg-surface)] text-slate-700 transition-colors hover:bg-[var(--cg-surface-muted)] dark:text-slate-200 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      <footer className="border-t border-[var(--cg-border)] bg-[var(--cg-surface)]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-4 text-xs text-[var(--cg-text-muted)] sm:flex-row sm:items-center sm:px-6">
          <span>
            {APP_CONFIG.name} · Day {APP_CONFIG.currentDay} of {APP_CONFIG.totalDays} ·
            Frontend Shell Ready
          </span>
          <span>
            All demonstration datasets are synthetic. No live enterprise data is used.
          </span>
        </div>
      </footer>
    </div>
  );
}
