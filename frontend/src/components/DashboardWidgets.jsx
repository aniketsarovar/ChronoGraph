import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { APP_CONFIG } from '../services/config';

const TONE_DOT = {
  ok: 'bg-emerald-500',
  info: 'bg-sky-500',
  warn: 'bg-amber-500',
  err: 'bg-rose-500',
  idle: 'bg-muted-foreground/50',
};

const SEVERITY_TONE = {
  critical: 'err',
  high: 'warn',
  medium: 'info',
  low: 'idle',
};

function Shell({ title, meta, children }) {
  return (
    <section className="@container flex h-full flex-col gap-3 p-4 sm:p-[20px]">
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12px] leading-none">
        <h3 className="truncate font-mono text-[11px] font-medium tracking-[0.1em] text-muted-foreground uppercase">
          {title}
        </h3>
        {meta && (
          <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
            {meta}
          </span>
        )}
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  );
}

function Big({ children, unit, unitWide = false }) {
  return (
    <p className="font-mono text-[28px] leading-none font-normal tracking-tight text-foreground tabular-nums @[240px]:text-[32px]">
      {children}
      {unit && (
        <span
          className={`text-[12px] tracking-normal text-muted-foreground ${
            unitWide ? 'sr-only @[200px]:not-sr-only' : ''
          }`}
        >
          {'\u00a0'}
          {unit}
        </span>
      )}
    </p>
  );
}

function Dot({ tone = 'idle', pulse = false }) {
  return (
    <span aria-hidden="true" className="relative inline-flex size-2 shrink-0">
      {pulse && (
        <span
          className={`absolute inset-0 animate-ping rounded-full opacity-50 motion-reduce:hidden ${TONE_DOT[tone]}`}
        />
      )}
      <span className={`relative size-2 rounded-full ${TONE_DOT[tone]}`} />
    </span>
  );
}

function Row({ children, value }) {
  return (
    <div className="flex items-center gap-2 text-[12px]">
      <dt className="flex min-w-0 items-center gap-2 truncate text-foreground">
        {children}
      </dt>
      <dd className="ml-auto shrink-0 font-mono text-muted-foreground tabular-nums">
        {value}
      </dd>
    </div>
  );
}

function formatUtcTime(iso) {
  return iso ? iso.slice(11, 19) : '--:--:--';
}

/* ------------------------------------------------------------------ *
 * Widgets (backed by shared synthetic sample_events.json)
 * ------------------------------------------------------------------ */

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const entry = payload[0].payload;
  const tag = entry.hasCritical
    ? 'critical'
    : entry.hasHigh
      ? 'high'
      : 'normal';
  return (
    <div className="rounded-lg border border-border bg-card px-2.5 py-1.5 font-mono text-[11px] text-foreground shadow-lg">
      <div className="text-muted-foreground">{label} UTC</div>
      <div className="mt-0.5 tabular-nums">
        {entry.count} event{entry.count === 1 ? '' : 's'} · {tag}
      </div>
    </div>
  );
}

function EventVolumeWidget({ metrics }) {
  return (
    <Shell
      title="Synthetic Events"
      meta={`${metrics.scenarioSpanMinutes}m window`}
    >
      <Big unit="events">{metrics.totalEvents}</Big>
      <p className="mt-1.5 text-[12px] text-muted-foreground">
        5-minute UTC intervals from{' '}
        <code className="text-foreground">sample_events.json</code>.
      </p>

      <div
        className="mt-auto h-[84px] w-full min-w-0"
        role="img"
        aria-label={`${metrics.totalEvents} synthetic events distributed across ${metrics.buckets.length} time intervals.`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={metrics.buckets}
            margin={{ top: 6, right: 2, left: 2, bottom: 0 }}
          >
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--cg-text-muted)', fontSize: 10 }}
              interval={0}
            />
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
            />
            <Bar
              dataKey="count"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            >
              {metrics.buckets.map((bucket) => (
                <Cell
                  key={bucket.label}
                  fill={
                    bucket.hasCritical
                      ? '#f43f5e'
                      : bucket.hasHigh
                        ? '#f59e0b'
                        : '#38bdf8'
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Shell>
  );
}

function SystemModeWidget() {
  const services = [
    { name: 'Frontend', status: 'Live', tone: 'ok' },
    { name: 'FastAPI', status: 'Day 6', tone: 'idle' },
    { name: 'Neo4j', status: 'Day 11', tone: 'idle' },
    { name: 'ChromaDB', status: 'Day 14', tone: 'idle' },
  ];

  return (
    <Shell title="System Mode" meta="honest">
      <div className="flex items-center gap-2">
        <Dot tone="warn" pulse />
        <span className="font-mono text-[20px] leading-none font-normal tracking-tight text-foreground">
          Demo Mode
        </span>
      </div>
      <dl className="mt-auto space-y-2">
        {services.map((svc) => (
          <Row key={svc.name} value={svc.status}>
            <Dot tone={svc.tone} />
            {svc.name}
          </Row>
        ))}
      </dl>
    </Shell>
  );
}

function EntitiesWidget({ metrics }) {
  const breakdown = [
    { label: 'Actors', value: metrics.actors },
    { label: 'Devices', value: metrics.devices },
    { label: 'IP Addresses', value: metrics.ips },
    { label: 'Targets', value: metrics.targets },
  ];

  return (
    <Shell title="Entities" meta="unique" >
      <Big unit="nodes" unitWide>
        {metrics.totalEntities}
      </Big>
      <dl className="mt-auto space-y-1.5">
        {breakdown.map((row) => (
          <Row key={row.label} value={row.value}>
            {row.label}
          </Row>
        ))}
      </dl>
    </Shell>
  );
}

function SeverityWidget({ metrics }) {
  const rows = [
    { name: 'critical', count: metrics.severityCounts.critical, tone: 'err' },
    { name: 'high', count: metrics.severityCounts.high, tone: 'warn' },
    { name: 'medium', count: metrics.severityCounts.medium, tone: 'info' },
    { name: 'low', count: metrics.severityCounts.low, tone: 'idle' },
  ];

  return (
    <Shell title="Severity" meta={`${metrics.alertCount} alerts`}>
      <Big unit="flagged">
        {metrics.severityCounts.critical + metrics.severityCounts.high}
      </Big>
      <dl className="mt-auto space-y-1.5">
        {rows.map((r) => (
          <Row key={r.name} value={r.count}>
            <Dot tone={r.tone} />
            <span className="capitalize">{r.name}</span>
          </Row>
        ))}
      </dl>
    </Shell>
  );
}

function RecentEventsWidget({ metrics }) {
  return (
    <Shell title="Recent Events" meta="synthetic">
      <Big unit="latest UTC">{formatUtcTime(metrics.lastTime)}</Big>
      <ol
        aria-label="Most recent synthetic forensic events"
        className="mt-auto space-y-2 text-[12px]"
      >
        {metrics.recentEvents.map((ev, i) => {
          const tone = SEVERITY_TONE[ev.severity] || 'idle';
          return (
            <li
              key={ev.event_id}
              className={`grid items-center gap-2.5 grid-cols-[8px_72px_minmax(0,1fr)_64px] ${
                i === 0 ? 'text-foreground' : 'text-muted-foreground'
              } ${
                i >= 3
                  ? 'hidden @[500px]:grid'
                  : i === 2
                    ? 'hidden @[340px]:grid'
                    : 'grid'
              }`}
            >
              <Dot tone={tone} />
              <span className="font-mono text-[11px] tabular-nums">
                {ev.event_id}
              </span>
              <span className="truncate">
                {ev.actor} · {ev.action}
              </span>
              <span className="text-right font-mono text-[11px] tabular-nums">
                {formatUtcTime(ev.timestamp)}
              </span>
            </li>
          );
        })}
      </ol>
    </Shell>
  );
}

function EventTypesWidget({ metrics }) {
  const top = metrics.eventTypes.slice(0, 4);
  const max = Math.max(1, ...top.map((t) => t.count));

  return (
    <Shell title="Event Types" meta={`${metrics.eventTypes.length} types`}>
      <Big unit="categories">{metrics.eventTypes.length}</Big>
      <ul className="mt-auto space-y-2 text-[12px]">
        {top.map((item) => (
          <li key={item.name} className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-mono text-[11px] text-foreground">
                {item.name}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {item.count}
              </span>
            </div>
            <div className="h-[3px] w-full rounded-full bg-foreground/10">
              <div
                className="h-full rounded-full bg-sky-500/80 dark:bg-sky-400/80"
                style={{ width: `${(item.count / max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Shell>
  );
}

function ArchitectureWidget() {
  const layers = [
    { name: 'React + Vite UI', state: 'Live', pct: 100, tone: 'ok' },
    { name: 'FastAPI Backend', state: 'Day 6', pct: 10, tone: 'idle' },
    { name: 'Neo4j Graph', state: 'Day 11', pct: 10, tone: 'idle' },
    { name: 'ChromaDB + GraphRAG', state: 'Day 14–18', pct: 10, tone: 'idle' },
  ];

  return (
    <Shell title="Architecture" meta={`Day ${APP_CONFIG.currentDay}/${APP_CONFIG.totalDays}`}>
      <Big unit="layers ready">1 / 4</Big>
      <table className="mt-auto w-full table-fixed text-left text-[12px]">
        <caption className="sr-only">ChronoGraph architecture readiness</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Layer</th>
            <th scope="col">Readiness</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {layers.map((layer) => (
            <tr key={layer.name}>
              <th
                scope="row"
                className="w-[148px] truncate py-[5px] pr-3 font-normal text-foreground"
              >
                {layer.name}
              </th>
              <td className="py-[5px]">
                <span
                  aria-hidden="true"
                  className="block h-[3px] rounded-full bg-foreground/10"
                >
                  <span
                    className={`block h-full rounded-full ${
                      layer.tone === 'ok'
                        ? 'bg-emerald-500'
                        : 'bg-foreground/25'
                    }`}
                    style={{ width: `${layer.pct}%` }}
                  />
                </span>
              </td>
              <td className="w-[72px] py-[5px] text-right font-mono text-[11px] text-muted-foreground">
                {layer.state}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Shell>
  );
}

function TemporalChainWidget({ metrics }) {
  return (
    <Shell title="Sample Sequence" meta="FOLLOWED_BY">
      <Big unit="linked steps">{metrics.timelinePreview.length}</Big>
      <p className="mt-1 text-[12px] text-muted-foreground">
        Chronological sample flow: login → check → query → file read → archive.
      </p>
      <div className="mt-auto grid grid-cols-2 gap-2 @[420px]:grid-cols-3">
        {metrics.timelinePreview.map((ev) => (
          <div
            key={ev.event_id}
            className="rounded-lg border border-border bg-muted/60 px-2.5 py-2"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="font-mono text-[10px] font-medium text-sky-600 dark:text-sky-400">
                {ev.event_id}
              </span>
              <Dot tone={SEVERITY_TONE[ev.severity] || 'idle'} />
            </div>
            <p className="mt-1 truncate text-[11px] font-medium text-foreground">
              {ev.action}
            </p>
            <p className="font-mono text-[10px] text-muted-foreground tabular-nums">
              {formatUtcTime(ev.timestamp)}
            </p>
          </div>
        ))}
      </div>
    </Shell>
  );
}

export const DEFAULT_DASHBOARD_WIDGETS = [
  { id: 'events', size: 'wide', label: 'Synthetic events volume' },
  { id: 'mode', size: 'sm', label: 'System mode status' },
  { id: 'entities', size: 'sm', label: 'Extracted entities' },
  { id: 'severity', size: 'sm', label: 'Severity breakdown' },
  { id: 'recent', size: 'wide', label: 'Recent synthetic events' },
  { id: 'types', size: 'sm', label: 'Event types breakdown' },
  { id: 'architecture', size: 'wide', label: 'Architecture readiness' },
  { id: 'sequence', size: 'wide', label: 'Sample temporal sequence' },
];

export function renderDashboardWidget(item, metrics) {
  switch (item.id) {
    case 'events':
      return <EventVolumeWidget metrics={metrics} />;
    case 'mode':
      return <SystemModeWidget />;
    case 'entities':
      return <EntitiesWidget metrics={metrics} />;
    case 'severity':
      return <SeverityWidget metrics={metrics} />;
    case 'recent':
      return <RecentEventsWidget metrics={metrics} />;
    case 'types':
      return <EventTypesWidget metrics={metrics} />;
    case 'architecture':
      return <ArchitectureWidget />;
    case 'sequence':
      return <TemporalChainWidget metrics={metrics} />;
    default:
      return null;
  }
}
