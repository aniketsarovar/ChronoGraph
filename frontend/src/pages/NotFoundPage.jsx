import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-8 text-center">
      <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
        404
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-2 text-sm text-[var(--cg-text-muted)]">
        The route you requested does not exist in the current Day 3 frontend shell.
      </p>
      <Link
        to="/"
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Overview
      </Link>
    </div>
  );
}
