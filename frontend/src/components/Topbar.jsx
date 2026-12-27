import { useLocation } from 'react-router-dom';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  FlaskConical,
  LogIn,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  Sun,
  User,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { useAuth } from '../context/AuthContext';

export function Topbar({
  currentItem,
  sidebarCollapsed,
  onToggleCollapse,
  onOpenMobile,
  theme,
  onToggleTheme,
}) {
  const { isAuthenticated, user, logout } = useAuth();
  const { pathname } = useLocation();
  const isAuthPage = pathname === '/auth';
  const pageTitle = currentItem
    ? currentItem.label
    : isAuthPage
      ? 'Account'
      : 'Page Not Found';
  const groupLabel = currentItem
    ? currentItem.groupLabel
    : isAuthPage
      ? 'Authentication'
      : 'Navigation';

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[var(--cg-border)] bg-[var(--cg-surface)]/90 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {/* Mobile drawer trigger */}
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)] transition-colors hover:bg-[var(--cg-surface-muted)] hover:text-[var(--cg-text)] lg:hidden cursor-pointer"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Desktop collapse trigger */}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)] transition-colors hover:bg-[var(--cg-surface-muted)] hover:text-[var(--cg-text)] lg:inline-flex cursor-pointer"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {/* Breadcrumb / active route title */}
        <div className="min-w-0">
          <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--cg-text-muted)]">
            <span className="truncate">ChronoGraph</span>
            <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{groupLabel}</span>
          </div>
          <h1 className="truncate text-sm font-semibold leading-tight sm:text-base">
            {pageTitle}
          </h1>
        </div>
      </div>

      {/* Right actions & honest runtime badges */}
      <div className="flex shrink-0 items-center gap-2">
        <div className="hidden items-center gap-2 xl:flex">
          <StatusBadge variant="warning" icon={FlaskConical}>
            Demo Mode
          </StatusBadge>
          <StatusBadge variant="info" icon={ShieldAlert}>
            Synthetic Data
          </StatusBadge>
        </div>

        {isAuthenticated && user ? (
          <div className="flex items-center gap-1.5">
            <Link
              to="/auth"
              className="hidden items-center gap-1.5 rounded-md border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-2.5 py-1.5 text-xs font-medium text-[var(--cg-text)] sm:inline-flex"
              title={user.email}
            >
              <User className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
              <span className="max-w-[120px] truncate">{user.full_name}</span>
            </Link>
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--cg-border)] bg-[var(--cg-surface)] text-[var(--cg-text-muted)] transition-colors hover:bg-[var(--cg-surface-muted)] hover:text-rose-500 cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <Link
            to="/auth"
            className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/35 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-700 transition-colors hover:bg-sky-500/20 dark:text-sky-300"
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Sign In</span>
          </Link>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--cg-border)] bg-[var(--cg-surface)] text-slate-700 transition-colors hover:bg-[var(--cg-surface-muted)] dark:text-slate-200 cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
}
