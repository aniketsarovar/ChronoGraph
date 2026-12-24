import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BrainCircuit,
  Database,
  FileSearch,
  FlaskConical,
  GitBranch,
  Server,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import { APP_CONFIG } from '../services/config';
import { StatusBadge } from '../components/StatusBadge';

const ARCHITECTURE_LAYERS = [
  {
    title: 'React + Vite Frontend',
    role: 'Investigation UI, timeline views, interactive React Flow graph explorer, and chatbot.',
    status: 'In Progress (Day 4)',
    badgeVariant: 'success',
    icon: Timer,
  },
  {
    title: 'FastAPI Backend',
    role: 'REST API layer, Pydantic validation, auth, ingestion pipelines, and orchestration.',
    status: 'Scheduled (Day 6)',
    badgeVariant: 'neutral',
    icon: Server,
  },
  {
    title: 'SQLite Operational DB',
    role: 'Canonical storage for users, forensic events, investigations, and uploaded doc metadata.',
    status: 'Scheduled (Day 6)',
    badgeVariant: 'neutral',
    icon: Database,
  },
  {
    title: 'Neo4j Knowledge Graph',
    role: 'Models Users, Files, Devices, IPs, Events, and temporal FOLLOWED_BY relationships.',
    status: 'Scheduled (Day 11)',
    badgeVariant: 'neutral',
    icon: GitBranch,
  },
  {
    title: 'ChromaDB Vector Store',
    role: 'Stores document chunk embeddings for semantic evidence search and metadata filtering.',
    status: 'Scheduled (Day 14)',
    badgeVariant: 'neutral',
    icon: FileSearch,
  },
  {
    title: 'Temporal GraphRAG',
    role: 'Combines graph context, semantic retrieval, and LLM reasoning with cited evidence.',
    status: 'Scheduled (Day 16–18)',
    badgeVariant: 'neutral',
    icon: BrainCircuit,
  },
];

const CORE_QUESTIONS = [
  'Who performed an action?',
  'What happened and on which target?',
  'When did it happen (exact UTC sequence)?',
  'What happened before and after an incident?',
  'Which users, devices, IPs, and files are connected?',
  'Which evidence IDs support the answer?',
];

export function HomePage() {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge variant="success">Day 4 · Dashboard Shell Ready</StatusBadge>
          <StatusBadge variant="warning" icon={FlaskConical}>
            Demo Mode (Backend Pending)
          </StatusBadge>
          <StatusBadge variant="info" icon={ShieldAlert}>
            Synthetic Data Only
          </StatusBadge>
        </div>

        <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          ChronoGraph
        </h2>
        <p className="mt-1 text-base font-medium text-sky-600 dark:text-sky-400">
          {APP_CONFIG.subtitle}
        </p>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--cg-text-muted)] sm:text-base">
          An enterprise forensic investigation platform designed to connect time-ordered
          events, entity relationships, and semantic document retrieval so investigators
          get evidence-backed answers instead of unverified guesses.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            to="/roadmap"
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500"
          >
            View 20-Day Roadmap
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <div className="rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface-muted)] px-3 py-2 text-xs text-[var(--cg-text-muted)]">
            Configured API Target:{' '}
            <code className="text-[var(--cg-text)]">{APP_CONFIG.apiBaseUrl}</code>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5 lg:col-span-2">
          <h2 className="text-lg font-semibold">System Architecture Modules</h2>
          <p className="mt-1 text-sm text-[var(--cg-text-muted)]">
            Current implementation readiness across all six architectural layers.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {ARCHITECTURE_LAYERS.map((layer) => {
              const Icon = layer.icon;
              return (
                <article
                  key={layer.title}
                  className="rounded-lg border border-[var(--cg-border)] bg-[var(--cg-surface-muted)]/50 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-400">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <StatusBadge variant={layer.badgeVariant}>{layer.status}</StatusBadge>
                  </div>
                  <h3 className="mt-3 text-sm font-semibold">{layer.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--cg-text-muted)]">
                    {layer.role}
                  </p>
                </article>
              );
            })}
          </div>
        </div>

        <aside className="flex flex-col justify-between gap-5 rounded-xl border border-[var(--cg-border)] bg-[var(--cg-surface)] p-5">
          <div>
            <h2 className="text-lg font-semibold">Investigation Goals</h2>
            <p className="mt-1 text-sm text-[var(--cg-text-muted)]">
              Core forensic questions ChronoGraph is built to answer with citations.
            </p>

            <ul className="mt-4 space-y-2.5 text-sm">
              {CORE_QUESTIONS.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500"
                    aria-hidden="true"
                  />
                  <span className="text-[var(--cg-text-muted)]">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
            <strong className="font-semibold">Honest Status:</strong> The responsive
            dashboard shell, sidebar navigation, and route map are live. KPI cards and
            Recharts analytics are scheduled for <strong>Day 5</strong>, followed by the
            FastAPI backend on <strong>Day 6</strong>.
          </div>
        </aside>
      </section>
    </div>
  );
}
