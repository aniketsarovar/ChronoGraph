import { CheckCircle2, Circle, Clock } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';

const MILESTONES = [
  { day: 1, title: 'Project initialization and Git setup', status: 'done' },
  { day: 2, title: 'Folder structure and architecture docs', status: 'done' },
  { day: 3, title: 'React + Vite + Tailwind frontend setup', status: 'current' },
  { day: 4, title: 'Dashboard layout and sidebar navigation', status: 'pending' },
  { day: 5, title: 'Dashboard cards and Recharts analytics', status: 'pending' },
  { day: 6, title: 'FastAPI backend & SQLite setup', status: 'pending' },
  { day: 7, title: 'Initial REST API endpoints & auth', status: 'pending' },
  { day: 8, title: 'Event management CRUD module', status: 'pending' },
  { day: 9, title: 'CSV and JSON event ingestion', status: 'pending' },
  { day: 10, title: 'Temporal event timeline view', status: 'pending' },
  { day: 11, title: 'Neo4j graph database integration', status: 'pending' },
  { day: 12, title: 'Knowledge graph generation', status: 'pending' },
  { day: 13, title: 'Interactive React Flow graph explorer', status: 'pending' },
  { day: 14, title: 'ChromaDB vector database integration', status: 'pending' },
  { day: 15, title: 'Document processing & embeddings', status: 'pending' },
  { day: 16, title: 'Evidence-grounded RAG pipeline', status: 'pending' },
  { day: 17, title: 'AI investigation chatbot UI', status: 'pending' },
  { day: 18, title: 'Temporal GraphRAG integration', status: 'pending' },
  { day: 19, title: 'Testing, debugging, and reports', status: 'pending' },
  { day: 20, title: 'Documentation, README, and demo prep', status: 'pending' },
];

export function RoadmapPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          20-Day Development Roadmap
        </h1>
        <p className="mt-1 text-sm text-[var(--cg-text-muted)]">
          Incremental milestone plan following the rule of maximum 1 genuine Git commit
          per local calendar day.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {MILESTONES.map((item) => {
          const isDone = item.status === 'done';
          const isCurrent = item.status === 'current';

          return (
            <div
              key={item.day}
              className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${
                isCurrent
                  ? 'border-sky-500/40 bg-sky-500/5'
                  : 'border-[var(--cg-border)] bg-[var(--cg-surface)]'
              }`}
            >
              <div className="flex items-center gap-3">
                {isDone && (
                  <CheckCircle2
                    className="h-5 w-5 shrink-0 text-emerald-500"
                    aria-hidden="true"
                  />
                )}
                {isCurrent && (
                  <Clock
                    className="h-5 w-5 shrink-0 text-sky-500"
                    aria-hidden="true"
                  />
                )}
                {item.status === 'pending' && (
                  <Circle
                    className="h-5 w-5 shrink-0 text-slate-400 dark:text-slate-600"
                    aria-hidden="true"
                  />
                )}

                <div>
                  <span className="block text-xs font-medium text-[var(--cg-text-muted)]">
                    Day {item.day}
                  </span>
                  <span className="text-sm font-medium">{item.title}</span>
                </div>
              </div>

              <StatusBadge
                variant={isDone ? 'success' : isCurrent ? 'info' : 'neutral'}
              >
                {isDone ? 'Done' : isCurrent ? 'Today' : 'Planned'}
              </StatusBadge>
            </div>
          );
        })}
      </div>
    </div>
  );
}
