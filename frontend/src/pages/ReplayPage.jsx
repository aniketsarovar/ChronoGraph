import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Database,
  Filter,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { ReplayGraph } from '../components/ReplayGraph';

const SPEED_OPTIONS = [
  { label: '0.5×', ms: 3200 },
  { label: '1×', ms: 1800 },
  { label: '2×', ms: 900 },
  { label: '4×', ms: 450 },
];

const SEVERITY_BADGE = {
  critical: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  high: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  medium: 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  low: 'border-border bg-muted text-muted-foreground',
};

function formatUtc(iso) {
  if (!iso) return '—';
  return `${iso.slice(0, 10)} ${iso.slice(11, 19)} UTC`;
}

export function ReplayPage() {
  const { isAuthenticated } = useAuth();
  const [events, setEvents] = useState([]);
  const [graphMeta, setGraphMeta] = useState({ nodeCount: 0, edgeCount: 0 });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1800);

  // Filters sent to backend API
  const [eventType, setEventType] = useState('');
  const [fromTs, setFromTs] = useState('');
  const [toTs, setToTs] = useState('');

  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadReplay = useCallback(async () => {
    setLoading(true);
    setPlaying(false);
    setError('');
    try {
      const params = {
        order: 'asc',
        limit: 500,
        event_type: eventType || undefined,
        from_ts: fromTs ? new Date(fromTs).toISOString() : undefined,
        to_ts: toTs ? new Date(toTs).toISOString() : undefined,
      };
      const [evRes, graphRes] = await Promise.all([
        api.listEvents(params),
        api.eventsGraph(params),
      ]);
      const items = evRes.items || [];
      setEvents(items);
      setGraphMeta({
        nodeCount: graphRes.node_count || 0,
        edgeCount: graphRes.edge_count || 0,
      });
      setCurrentIndex(0);
    } catch (err) {
      setError(err.message || 'Failed to load replay events.');
    } finally {
      setLoading(false);
    }
  }, [eventType, fromTs, toTs]);

  useEffect(() => {
    loadReplay();
  }, [loadReplay]);

  // Playback timer — stops cleanly at the last stored event
  useEffect(() => {
    if (!playing || events.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => {
        if (prev >= events.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [playing, speedMs, events.length]);

  const currentEvent = events[currentIndex] || null;
  const prevEvent = currentIndex > 0 ? events[currentIndex - 1] : null;
  const nextEvent =
    currentIndex < events.length - 1 ? events[currentIndex + 1] : null;

  const progressPct = useMemo(() => {
    if (events.length <= 1) return events.length === 1 ? 100 : 0;
    return Math.round((currentIndex / (events.length - 1)) * 100);
  }, [currentIndex, events.length]);

  const handleSeed = async () => {
    setSeeding(true);
    setError('');
    setNotice('');
    try {
      const res = await api.seedEvents();
      setNotice(
        `Seeded ${res.inserted} synthetic events (${res.skipped_duplicates} skipped).`
      );
      await loadReplay();
    } catch (err) {
      setError(err.message || 'Failed to seed sample dataset.');
    } finally {
      setSeeding(false);
    }
  };

  const handlePlayToggle = () => {
    if (events.length === 0) return;
    if (!playing && currentIndex >= events.length - 1) {
      setCurrentIndex(0);
    }
    setPlaying((prev) => !prev);
  };

  const hasFilters = Boolean(eventType || fromTs || toTs);

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge variant="info" icon={Database}>
              {events.length} Stored Events
            </StatusBadge>
            <StatusBadge variant="neutral">
              {graphMeta.nodeCount} Nodes · {graphMeta.edgeCount} Edges
            </StatusBadge>
            <StatusBadge variant="info" icon={ShieldAlert}>
              Actual Timestamps Only
            </StatusBadge>
          </div>
          <p className="text-sm text-muted-foreground">
            Step through persisted SQLite events in strict chronological order and
            inspect connected entities in the live React Flow graph.
          </p>
        </div>

        <button
          type="button"
          onClick={loadReplay}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-foreground/10 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </section>

      {/* Filters */}
      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground pb-2">
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filters</span>
          </div>

          <div className="space-y-1">
            <label htmlFor="replay-type" className="block text-[11px] text-muted-foreground">
              Event Type
            </label>
            <select
              id="replay-type"
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-sky-500"
            >
              <option value="">All types</option>
              <option value="auth">auth</option>
              <option value="database">database</option>
              <option value="file_access">file_access</option>
              <option value="network">network</option>
              <option value="process">process</option>
              <option value="alert">alert</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="replay-from" className="block text-[11px] text-muted-foreground">
              From (local time)
            </label>
            <input
              id="replay-from"
              type="datetime-local"
              value={fromTs}
              onChange={(e) => setFromTs(e.target.value)}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="replay-to" className="block text-[11px] text-muted-foreground">
              To (local time)
            </label>
            <input
              id="replay-to"
              type="datetime-local"
              value={toTs}
              onChange={(e) => setToTs(e.target.value)}
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-sky-500"
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setEventType('');
                setFromTs('');
                setToTs('');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-foreground/10 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>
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

      {loading && (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Loading chronological events from SQLite…
        </div>
      )}

      {!loading && events.length === 0 && (
        <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/10 text-sky-500">
            <Database className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">
              {hasFilters ? 'No events match your filters' : 'No events available to replay'}
            </h2>
            <p className="mt-1 mx-auto max-w-md text-sm text-muted-foreground">
              {hasFilters
                ? 'Clear or widen the event type and time range filters to inspect stored events.'
                : 'Incident Replay only plays real persisted events and never generates fake timelines.'}
            </p>
          </div>
          {!hasFilters &&
            (isAuthenticated ? (
              <button
                type="button"
                onClick={handleSeed}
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
            ))}
        </div>
      )}

      {/* Playback controls + slider */}
      {!loading && currentEvent && (
        <>
          <section className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setCurrentIndex((i) => Math.max(0, i - 1));
                  }}
                  disabled={currentIndex === 0}
                  aria-label="Previous event"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted text-foreground transition-colors hover:bg-foreground/10 disabled:opacity-40 cursor-pointer"
                >
                  <SkipBack className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handlePlayToggle}
                  aria-label={playing ? 'Pause replay' : 'Play replay'}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-sky-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-sky-500 cursor-pointer"
                >
                  {playing ? (
                    <>
                      <Pause className="h-4 w-4" aria-hidden="true" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" aria-hidden="true" />
                      Play
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setCurrentIndex((i) => Math.min(events.length - 1, i + 1));
                  }}
                  disabled={currentIndex >= events.length - 1}
                  aria-label="Next event"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted text-foreground transition-colors hover:bg-foreground/10 disabled:opacity-40 cursor-pointer"
                >
                  <SkipForward className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-muted-foreground">Speed:</span>
                <div className="inline-flex rounded-lg border border-border bg-muted p-0.5">
                  {SPEED_OPTIONS.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setSpeedMs(opt.ms)}
                      className={`rounded-md px-2 py-1 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                        speedMs === opt.ms
                          ? 'bg-card text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
                <span>
                  Step {currentIndex + 1} of {events.length} ({progressPct}%)
                </span>
                <span>{formatUtc(currentEvent.timestamp)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0, events.length - 1)}
                value={currentIndex}
                onChange={(e) => {
                  setPlaying(false);
                  setCurrentIndex(Number(e.target.value));
                }}
                aria-label="Timeline replay slider"
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>
          </section>

          {/* Live Graph + Current Event Inspector */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="space-y-3 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Active Entity Subgraph (React Flow)
                </h2>
                <span className="font-mono text-[11px] text-sky-600 dark:text-sky-400">
                  {currentEvent.id}
                </span>
              </div>
              <ReplayGraph
                currentEvent={currentEvent}
                prevEvent={prevEvent}
                nextEvent={nextEvent}
              />
            </section>

            <section className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-sky-600 dark:text-sky-400">
                  {currentEvent.id}
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                    SEVERITY_BADGE[currentEvent.severity] || SEVERITY_BADGE.low
                  }`}
                >
                  {currentEvent.severity}
                </span>
              </div>

              <div>
                <h3 className="text-base font-semibold text-foreground">
                  {currentEvent.action}
                </h3>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {formatUtc(currentEvent.timestamp)}
                </p>
              </div>

              <dl className="space-y-2 rounded-lg border border-border bg-muted/40 p-3.5 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Event Type</dt>
                  <dd className="font-mono text-foreground">{currentEvent.event_type}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Actor</dt>
                  <dd className="font-mono text-foreground">{currentEvent.actor}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Target</dt>
                  <dd className="font-mono text-right text-foreground break-all">
                    {currentEvent.target}
                  </dd>
                </div>
                {currentEvent.device && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Device</dt>
                    <dd className="font-mono text-foreground">{currentEvent.device}</dd>
                  </div>
                )}
                {currentEvent.ip_address && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">IP Address</dt>
                    <dd className="font-mono text-foreground">{currentEvent.ip_address}</dd>
                  </div>
                )}
                {currentEvent.application && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Application</dt>
                    <dd className="font-mono text-foreground">{currentEvent.application}</dd>
                  </div>
                )}
              </dl>

              {currentEvent.metadata && Object.keys(currentEvent.metadata).length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Stored Metadata
                  </h4>
                  <pre className="max-h-40 overflow-auto rounded-lg border border-border bg-background p-3 font-mono text-[11px] text-foreground">
                    {JSON.stringify(currentEvent.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </section>
          </div>

          {/* Interactive Timeline Strip */}
          <section className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h2 className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Chronological Event Strip
            </h2>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {events.map((ev, idx) => {
                const active = idx === currentIndex;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setCurrentIndex(idx);
                    }}
                    className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-sky-500 bg-sky-500/10'
                        : 'border-border bg-muted/40 hover:bg-muted'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                        {ev.id}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                        {ev.timestamp.slice(11, 19)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-medium text-foreground">
                      {ev.actor} · {ev.action}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
