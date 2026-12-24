import { Link, NavLink } from 'react-router-dom';
import { Clock, FlaskConical, X } from 'lucide-react';
import { APP_CONFIG } from '../services/config';
import { NAV_GROUPS } from '../services/navigation';

function SidebarContent({ collapsed, onNavigate, onCloseMobile }) {
  return (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-[var(--cg-border)] ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 overflow-hidden"
          title={APP_CONFIG.name}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white shadow-sm">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold tracking-tight">
                {APP_CONFIG.name}
              </span>
              <span className="block truncate text-[11px] text-[var(--cg-text-muted)]">
                Temporal GraphRAG
              </span>
            </div>
          )}
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--cg-text-muted)] hover:bg-[var(--cg-surface-muted)] hover:text-[var(--cg-text)] lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Grouped navigation */}
      <nav
        aria-label="Sidebar navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.id}>
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--cg-text-muted)]">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isPlanned = item.status === 'planned';
                return (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      end={Boolean(item.end)}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `group flex items-center rounded-lg text-sm font-medium transition-colors ${
                          collapsed
                            ? 'h-10 w-10 mx-auto justify-center'
                            : 'justify-between gap-2 px-2.5 py-2'
                        } ${
                          isActive
                            ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                            : 'text-[var(--cg-text-muted)] hover:bg-[var(--cg-surface-muted)] hover:text-[var(--cg-text)]'
                        }`
                      }
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </span>

                      {!collapsed && isPlanned && (
                        <span className="shrink-0 rounded border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--cg-text-muted)]">
                          {item.targetDay}
                        </span>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Honest runtime footer */}
      <div className="shrink-0 border-t border-[var(--cg-border)] p-3">
        {collapsed ? (
          <div
            title={`Day ${APP_CONFIG.currentDay}/${APP_CONFIG.totalDays} · Demo Mode`}
            className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300"
          >
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
          </div>
        ) : (
          <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-3 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-200">
              <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Demo Mode</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-amber-800/80 dark:text-amber-200/80">
              Day {APP_CONFIG.currentDay} of {APP_CONFIG.totalDays} · Backend & LLM
              connect in upcoming milestones.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[var(--cg-border)] bg-[var(--cg-surface)] transition-[width] duration-200 lg:flex lg:flex-col ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen flex flex-col">
          <SidebarContent collapsed={collapsed} />
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex h-full w-72 max-w-[85vw] flex-col border-r border-[var(--cg-border)] bg-[var(--cg-surface)] shadow-xl">
            <SidebarContent
              collapsed={false}
              onNavigate={onCloseMobile}
              onCloseMobile={onCloseMobile}
            />
          </aside>
        </div>
      )}
    </>
  );
}
