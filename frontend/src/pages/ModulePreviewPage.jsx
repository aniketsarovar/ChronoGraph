import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarClock, Layers, Map } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';

/**
 * Honest preview page for modules scheduled in upcoming roadmap days.
 * Ensures every sidebar route works cleanly without fake data or dead buttons.
 */
export function ModulePreviewPage({ moduleItem }) {
  const Icon = moduleItem.icon;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge variant="info" icon={CalendarClock}>
            Scheduled · {moduleItem.targetDay}
          </StatusBadge>
          <StatusBadge variant="neutral">Not Connected Yet</StatusBadge>
        </div>

        <div className="mt-5 flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
            <Icon className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{moduleItem.label}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--cg-text-muted)]">
              {moduleItem.description}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Dashboard
          </Link>
          <Link
            to="/roadmap"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-4 py-2 text-sm font-medium text-[var(--cg-text)] transition-colors hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            <Map className="h-4 w-4" aria-hidden="true" />
            View Full Roadmap
          </Link>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5">
          <h3 className="text-base font-semibold">Planned Capabilities</h3>
          <ul className="mt-3 space-y-2.5 text-sm text-[var(--cg-text-muted)]">
            {moduleItem.capabilities.map((capability) => (
              <li key={capability} className="flex items-start gap-2">
                <span
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500"
                  aria-hidden="true"
                />
                <span>{capability}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-sky-500" aria-hidden="true" />
            <h3 className="text-base font-semibold">Planned Stack Connections</h3>
          </div>
          <p className="mt-1 text-xs text-[var(--cg-text-muted)]">
            Layers that will power this screen once implemented on {moduleItem.targetDay}.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {moduleItem.layers.map((layer) => (
              <StatusBadge key={layer} variant="info">
                {layer}
              </StatusBadge>
            ))}
          </div>

          <div className="mt-5 rounded-lg border border-amber-500/25 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
            <strong className="font-semibold">Honest Placeholder:</strong> No mock tables,
            fake API responses, or non-functional buttons are shown here. Real functionality
            will be wired directly to FastAPI starting from the backend milestones.
          </div>
        </div>
      </section>
    </div>
  );
}
