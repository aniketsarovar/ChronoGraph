import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Topbar } from '../components/Topbar';
import { useTheme } from '../hooks/useTheme';
import { APP_CONFIG } from '../services/config';
import { getNavItemByPath } from '../services/navigation';

const SIDEBAR_STORAGE_KEY = 'chronograph-sidebar-collapsed';

export function DashboardLayout() {
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const currentItem = getNavItemByPath(pathname);

  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
  }, [collapsed]);

  // Close mobile drawer automatically on route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Close mobile drawer when Escape is pressed
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen bg-[var(--cg-bg)] text-[var(--cg-text)]">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          currentItem={currentItem}
          sidebarCollapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
          onOpenMobile={() => setMobileOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>

        <footer className="border-t border-[var(--cg-border)] bg-[var(--cg-surface)]">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-4 text-xs text-[var(--cg-text-muted)] sm:flex-row sm:items-center sm:px-6">
            <span>
              {APP_CONFIG.name} · Day {APP_CONFIG.currentDay} of {APP_CONFIG.totalDays}{' '}
              · Dashboard Shell Ready
            </span>
            <span>
              All demonstration datasets are synthetic. No live enterprise data is used.
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
