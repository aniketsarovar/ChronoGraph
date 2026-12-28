import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Clock,
  Database,
  FileSearch,
  FlaskConical,
  GitBranch,
  HardDrive,
  Laptop,
  LayoutGrid,
  Network,
  RefreshCw,
  ShieldAlert,
  User,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { ExpandableTabs } from '../components/ui/expandable-tabs';

const DETAIL_TABS = [
  { title: 'All Views', icon: LayoutGrid, view: 'all' },
  { type: 'separator' },
  { title: 'Overview', icon: FileSearch, view: 'overview' },
  { title: 'Sequence Rules', icon: AlertTriangle, view: 'rules' },
  { title: 'Entities', icon: Network, view: 'entities' },
  { title: 'Timeline', icon: Clock, view: 'timeline' },
];

const RISK_STYLE = {
  High: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  Medium: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  Low: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
};

const SEVERITY_DOT = {
  critical: 'bg-rose-500',
  high: 'bg-amber-500',
  medium: 'bg-sky-500',
  low: 'bg-muted-foreground/50',
};

function formatUtc(iso) {
  if (!iso) return '—';
  return `${iso.slice(0, 10)} ${iso.slice(11, 19)} UTC`;
}

function EntityGroup({ icon: Icon, label, values }) {
  if (!values?.length) return null;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{label}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {values.map((val) => (
          <span
            key={val}
            className="rounded-md border border-border bg-muted/70 px-2 py-0.5 font-mono text-[11px] text-foreground break-all"
          >
            {val}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ReconstructionPage() {
  const { isAuthenticated } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [graphBackend, setGraphBackend] = useState('local_sqlite_fallback');
  const [totalEvents, setTotalEvents] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activeTabIndex, setActiveTabIndex] = useState(0);

  const activeView = DETAIL_TABS[activeTabIndex]?.view || 'all';
  const showOverview = activeView === 'all' || activeView === 'overview';
  const showRules = activeView === 'all' || activeView === 'rules';
  const showEntities = activeView === 'all' || activeView === 'entities';
  const showTimeline = activeView === 'all' || activeView === 'timeline';

  const loadList = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.listReconstructions();
      setIncidents(data.items || []);
      setTotalEvents(data.total_events_analyzed || 0);
      setGraphBackend(data.graph_backend || 'local_sqlite_fallback');
      if (data.items?.length) {
        setSelectedId((prev) =>
          prev && data.items.some((item) => item.incident_id === prev)
            ? prev
            : data.items[0].incident_id
        );
      } else {
        setSelectedId(null);
        setDetail(null);
      }
    } catch (err) {
      setError(err.message || 'Failed to load reconstructed incidents.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    let active = true;
    setDetailLoading(true);
    api
      .getReconstruction(selectedId)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to fetch incident detail.');
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const handleSeedSample = async () => {
    setSeeding(true);
    setError('');
    setNotice('');
    try {
      const res = await api.seedEvents();
      setNotice(
        `Seeded ${res.inserted} synthetic events (${res.skipped_duplicates} duplicates skipped). Total in SQLite: ${res.total_events}.`
      );
      await loadList();
    } catch (err) {
      setError(err.message || 'Failed to seed sample dataset.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top status bar */}
      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge variant="warning" icon={FlaskConical}>
              {detail?.summary?.mode === 'llm_live'
                ? `Live AI (${detail.summary.provider})`
                : 'Demo Mode (Deterministic Engine)'}
            </StatusBadge>
            <StatusBadge variant="info" icon={GitBranch}>
              {graphBackend === 'local_sqlite_fallback'
                ? 'Local Temporal Graph'
                : graphBackend}
            </StatusBadge>
            <StatusBadge variant="neutral" icon={Database}>
              {totalEvents} SQLite Events
            </StatusBadge>
          </div>
          <p className="text-sm text-muted-foreground">
            Reconstructs chronological incidents from persisted SQLite events, splitting
            evidence into <strong>Before</strong>, <strong>During</strong>, and{' '}
            <strong>After</strong> phases with exact citations.
          </p>
        </div>

        <button
          type="button"
          onClick={loadList}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-foreground/10 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Analyzing persisted SQLite events…
        </div>
      )}

      {/* Honest empty state */}
      {!loading && incidents.length === 0 && (
        <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/10 text-sky-500">
            <Database className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">No events stored in SQLite yet</h2>
            <p className="mt-1 mx-auto max-w-lg text-sm text-muted-foreground">
              Incident Reconstruction never invents fake timelines. Load the included
              12-event <strong>synthetic demonstration dataset</strong> into SQLite to
              inspect a reconstructed incident.
            </p>
          </div>
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleSeedSample}
              disabled={seeding}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500 disabled:opacity-60 cursor-pointer"
            >
              <Database className="h-4 w-4" aria-hidden="true" />
              {seeding ? 'Loading into SQLite…' : 'Load Synthetic Sample Dataset'}
            </button>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500"
            >
              Sign In to Load Sample Dataset
            </Link>
          )}
        </div>
      )}

      {/* Main reconstruction workspace */}
      {!loading && incidents.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left incident list */}
          <aside className="space-y-3 lg:col-span-4">
            <h2 className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Reconstructed Incidents ({incidents.length})
            </h2>
            {incidents.map((item) => {
              const active = item.incident_id === selectedId;
              return (
                <button
                  key={item.incident_id}
                  type="button"
                  onClick={() => setSelectedId(item.incident_id)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-sky-500/50 bg-sky-500/5'
                      : 'border-border bg-card hover:bg-muted/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-sky-600 dark:text-sky-400">
                      {item.incident_id}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                        RISK_STYLE[item.risk.level] || RISK_STYLE.Low
                      }`}
                    >
                      {item.risk.level} · {item.risk.score}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-foreground">{item.title}</p>
                  <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                    {item.event_count} events · {item.primary_actors.join(', ')}
                  </p>
                </button>
              );
            })}
          </aside>

          {/* Right detail view */}
          <div className="space-y-5 lg:col-span-8">
            {detailLoading && (
              <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
                Reconstructing incident timeline…
              </div>
            )}

            {!detailLoading && detail && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <ExpandableTabs
                    tabs={DETAIL_TABS}
                    value={activeTabIndex}
                    collapseOnOutsideClick={false}
                    activeColor="text-sky-600 dark:text-sky-400"
                    onChange={(index) => {
                      if (index !== null && DETAIL_TABS[index]?.view) {
                        setActiveTabIndex(index);
                      }
                    }}
                  />
                  <span className="font-mono text-[11px] text-muted-foreground">
                    Showing: {DETAIL_TABS[activeTabIndex]?.title || 'All Views'}
                  </span>
                </div>

                {/* Incident Overview Card */}
                {showOverview && (
                <section className="rounded-xl border border-border bg-card p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-sky-600 dark:text-sky-400">
                          {detail.incident_id}
                        </span>
                        {detail.is_synthetic && (
                          <StatusBadge variant="info" icon={ShieldAlert}>
                            Synthetic Data
                          </StatusBadge>
                        )}
                      </div>
                      <h2 className="mt-1 text-xl font-bold tracking-tight">
                        {detail.title}
                      </h2>
                      <p className="mt-1 font-mono text-xs text-muted-foreground">
                        {formatUtc(detail.start_time)} → {formatUtc(detail.end_time)}
                      </p>
                    </div>

                    <div
                      className={`rounded-xl border px-3 py-2 text-right ${
                        RISK_STYLE[detail.risk.level] || RISK_STYLE.Low
                      }`}
                    >
                      <span className="block font-mono text-[10px] uppercase">Risk</span>
                      <span className="font-mono text-lg font-bold tabular-nums">
                        {detail.risk.level} ({detail.risk.score}/100)
                      </span>
                    </div>
                  </div>

                  {/* Honest explanation box */}
                  <div className="rounded-lg border border-border bg-muted/40 p-4 space-y-3 text-sm">
                    <p className="font-medium text-foreground">{detail.summary.headline}</p>
                    <div className="grid gap-3 sm:grid-cols-3 text-xs">
                      <div className="rounded-lg border border-border bg-card p-3">
                        <span className="font-mono text-[10px] font-semibold uppercase text-sky-600 dark:text-sky-400">
                          Before
                        </span>
                        <p className="mt-1 leading-relaxed text-muted-foreground">
                          {detail.summary.before_summary}
                        </p>
                      </div>
                      <div className="rounded-lg border border-rose-500/25 bg-card p-3">
                        <span className="font-mono text-[10px] font-semibold uppercase text-rose-600 dark:text-rose-400">
                          During (Peak)
                        </span>
                        <p className="mt-1 leading-relaxed text-muted-foreground">
                          {detail.summary.during_summary}
                        </p>
                      </div>
                      <div className="rounded-lg border border-amber-500/25 bg-card p-3">
                        <span className="font-mono text-[10px] font-semibold uppercase text-amber-600 dark:text-amber-400">
                          After
                        </span>
                        <p className="mt-1 leading-relaxed text-muted-foreground">
                          {detail.summary.after_summary}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                      <strong>Interpretation:</strong> {detail.summary.interpretation}
                      <p className="mt-1 opacity-80">{detail.summary.disclaimer}</p>
                    </div>
                  </div>
                </section>
                )}

                {/* Suspicious Sequence Rules */}
                {showRules && detail.patterns.length > 0 && (
                  <section className="rounded-xl border border-border bg-card p-5 space-y-3">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-500" aria-hidden="true" />
                      <h3 className="text-sm font-semibold">Detected Sequence Rules</h3>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {detail.patterns.map((p) => (
                        <div
                          key={p.rule}
                          className="rounded-lg border border-border bg-muted/40 p-3 text-xs"
                        >
                          <p className="font-medium text-foreground">{p.title}</p>
                          <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">
                            Evidence: {p.evidence_ids.join(', ')}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Suspicious Sequence Rules empty state when tab focused */}
                {activeView === 'rules' && detail.patterns.length === 0 && (
                  <section className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
                    No suspicious sequence rules triggered for this incident.
                  </section>
                )}

                {/* Involved Entities */}
                {showEntities && (
                <section className="rounded-xl border border-border bg-card p-5 space-y-4">
                  <h3 className="text-sm font-semibold">Involved Entities</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <EntityGroup icon={User} label="Users / Actors" values={detail.entities.users} />
                    <EntityGroup icon={Laptop} label="Devices" values={detail.entities.devices} />
                    <EntityGroup icon={Network} label="IP Addresses" values={detail.entities.ip_addresses} />
                    <EntityGroup
                      icon={HardDrive}
                      label="Files & Targets"
                      values={detail.entities.files_and_targets}
                    />
                  </div>
                </section>
                )}

                {/* Chronological Timeline + Evidence References */}
                {showTimeline && (
                <section className="rounded-xl border border-border bg-card p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">
                      Confirmed Chronological Timeline
                    </h3>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {detail.graph.node_count} graph nodes · {detail.graph.edge_count} edges
                    </span>
                  </div>

                  <ol className="relative space-y-3 border-l border-border pl-5">
                    {detail.timeline.map((ev) => (
                      <li key={ev.id} className="relative">
                        <span
                          aria-hidden="true"
                          className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-card ${
                            SEVERITY_DOT[ev.severity] || SEVERITY_DOT.low
                          }`}
                        />
                        <div className="rounded-lg border border-border bg-muted/40 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-sky-600 dark:text-sky-400">
                                {ev.id}
                              </span>
                              <span className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                {ev.event_type}
                              </span>
                              <span className="font-mono text-[10px] uppercase text-muted-foreground">
                                {ev.severity}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                              {formatUtc(ev.timestamp)}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm text-foreground">
                            <strong>{ev.actor}</strong> → <code className="text-xs">{ev.action}</code>{' '}
                            on <code className="text-xs break-all">{ev.target}</code>
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                            {[ev.device, ev.ip_address, ev.application]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
