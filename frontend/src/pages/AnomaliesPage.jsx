import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Eye,
  RefreshCw,
  ScanSearch,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';

const RISK_STYLE = {
  High: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  Medium: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  Low: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
};

const STATUS_STYLE = {
  open: 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  reviewed: 'border-indigo-500/35 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  confirmed: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  dismissed: 'border-border bg-muted text-muted-foreground',
};

export function AnomaliesPage() {
  const { isAuthenticated } = useAuth();
  const [summary, setSummary] = useState({
    total: 0,
    high: 0,
    medium: 0,
    low: 0,
    open: 0,
  });
  const [baseline, setBaseline] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  const [statusFilter, setStatusFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [noteInput, setNoteInput] = useState('');

  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.listAnomalies({
        status: statusFilter || undefined,
        risk_level: riskFilter || undefined,
      });
      setSummary(data.summary || { total: 0, high: 0, medium: 0, low: 0, open: 0 });
      setBaseline(data.baseline || null);
      const items = data.items || [];
      setAlerts(items);
      setSelectedId((prev) =>
        prev && items.some((a) => a.id === prev) ? prev : items[0]?.id || null
      );
    } catch (err) {
      setError(err.message || 'Failed to load anomaly alerts.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, riskFilter]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const selectedAlert = alerts.find((a) => a.id === selectedId) || null;

  useEffect(() => {
    setNoteInput(selectedAlert?.reviewer_note || '');
  }, [selectedAlert?.id, selectedAlert?.reviewer_note]);

  const handleScan = async () => {
    setScanning(true);
    setError('');
    setNotice('');
    try {
      const res = await api.scanAnomalies();
      setNotice(
        `Scanned ${res.scanned_events} events: ${res.created_alerts} new alert(s) created, ${res.skipped_duplicates} duplicate(s) skipped.`
      );
      await loadAlerts();
    } catch (err) {
      setError(err.message || 'Anomaly scan failed.');
    } finally {
      setScanning(false);
    }
  };

  const handleUpdateStatus = async (alertId, nextStatus) => {
    setUpdatingId(alertId);
    setError('');
    setNotice('');
    try {
      await api.updateAnomalyStatus(alertId, {
        status: nextStatus,
        reviewer_note: noteInput,
      });
      setNotice(`Alert ${alertId} marked as ${nextStatus}.`);
      await loadAlerts();
    } catch (err) {
      setError(err.message || 'Failed to update alert status.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge variant="info" icon={ScanSearch}>
              Transparent Rule Engine
            </StatusBadge>
            <StatusBadge variant="warning" icon={ShieldAlert}>
              Deduplicated SQLite Alerts
            </StatusBadge>
          </div>
          <p className="text-sm text-muted-foreground">
            Detects suspicious authentication, sensitive resource access, outbound uploads,
            and multi-step sequences with documented explanations and audit history.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={loadAlerts}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground hover:bg-foreground/10 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleScan}
              disabled={scanning}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-60 cursor-pointer"
            >
              <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
              {scanning ? 'Scanning…' : 'Run Anomaly Scan'}
            </button>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
            >
              Sign In to Scan & Triage
            </Link>
          )}
        </div>
      </section>

      {/* Honest historical baseline disclosure */}
      {baseline && !baseline.sufficient && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
          <strong>Baseline Limitation:</strong> {baseline.note}
        </div>
      )}

      {/* KPI Summary Cards */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Alerts', value: summary.total, accent: 'text-foreground' },
          { label: 'High Risk', value: summary.high, accent: 'text-rose-500' },
          { label: 'Medium Risk', value: summary.medium, accent: 'text-amber-500' },
          { label: 'Open / Pending', value: summary.open, accent: 'text-sky-500' },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-border bg-card p-4"
          >
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              {card.label}
            </p>
            <p className={`mt-1 font-mono text-3xl font-normal tabular-nums ${card.accent}`}>
              {card.value}
            </p>
          </div>
        ))}
      </section>

      {/* Filters */}
      <section className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-sky-500"
        >
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="reviewed">Reviewed</option>
          <option value="confirmed">Confirmed</option>
          <option value="dismissed">Dismissed</option>
        </select>

        <select
          aria-label="Filter by risk level"
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-sky-500"
        >
          <option value="">All risk levels</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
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
          Loading anomaly alerts from SQLite…
        </div>
      )}

      {!loading && alerts.length === 0 && (
        <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/10 text-sky-500">
            <Database className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold">No anomaly alerts found</h2>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">
            Run an anomaly scan after seeding or ingesting forensic events. Normal
            activity without a documented rule trigger is never flagged.
          </p>
        </div>
      )}

      {/* Alerts Table + Inspector Detail */}
      {!loading && alerts.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-xl border border-border bg-card lg:col-span-7">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/50 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Alert</th>
                    <th className="px-4 py-3">Risk</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Events</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {alerts.map((alert) => {
                    const active = alert.id === selectedId;
                    return (
                      <tr
                        key={alert.id}
                        onClick={() => setSelectedId(alert.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-sky-500/8' : 'hover:bg-muted/50'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <span className="block font-mono text-[10px] text-sky-600 dark:text-sky-400">
                            {alert.id}
                          </span>
                          <span className="font-medium text-foreground">{alert.title}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                              RISK_STYLE[alert.risk_level] || RISK_STYLE.Low
                            }`}
                          >
                            {alert.risk_level} · {alert.risk_score}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 font-mono text-[10px] capitalize ${
                              STATUS_STYLE[alert.status] || STATUS_STYLE.open
                            }`}
                          >
                            {alert.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">
                          {alert.evidence_ids.length}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <aside className="rounded-xl border border-border bg-card p-5 lg:col-span-5 space-y-4">
            {selectedAlert && (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs text-sky-600 dark:text-sky-400">
                      {selectedAlert.id} · {selectedAlert.rule_id}
                    </span>
                    <h2 className="mt-1 text-base font-semibold text-foreground">
                      {selectedAlert.title}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                      RISK_STYLE[selectedAlert.risk_level] || RISK_STYLE.Low
                    }`}
                  >
                    {selectedAlert.risk_score}/100
                  </span>
                </div>

                <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-foreground">
                  <div className="mb-1 flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Detection Explanation</span>
                  </div>
                  {selectedAlert.description}
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Supporting Event IDs
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedAlert.evidence_ids.map((evId) => (
                      <span
                        key={evId}
                        className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-[11px] text-foreground"
                      >
                        {evId}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid gap-2 text-xs">
                  {selectedAlert.entities?.users?.length > 0 && (
                    <p>
                      <span className="text-muted-foreground">Users: </span>
                      <code className="text-foreground">
                        {selectedAlert.entities.users.join(', ')}
                      </code>
                    </p>
                  )}
                  {selectedAlert.entities?.devices?.length > 0 && (
                    <p>
                      <span className="text-muted-foreground">Devices: </span>
                      <code className="text-foreground">
                        {selectedAlert.entities.devices.join(', ')}
                      </code>
                    </p>
                  )}
                  {selectedAlert.entities?.ip_addresses?.length > 0 && (
                    <p>
                      <span className="text-muted-foreground">IPs: </span>
                      <code className="text-foreground">
                        {selectedAlert.entities.ip_addresses.join(', ')}
                      </code>
                    </p>
                  )}
                </div>

                {selectedAlert.reviewed_by && (
                  <p className="font-mono text-[10px] text-muted-foreground">
                    Last updated by {selectedAlert.reviewed_by} ({selectedAlert.status})
                  </p>
                )}

                {isAuthenticated ? (
                  <div className="space-y-3 border-t border-border pt-3">
                    <textarea
                      rows={2}
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Optional analyst review note…"
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-sky-500"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        disabled={updatingId === selectedAlert.id}
                        onClick={() => handleUpdateStatus(selectedAlert.id, 'reviewed')}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-indigo-500/35 bg-indigo-500/10 py-1.5 text-[11px] font-medium text-indigo-700 hover:bg-indigo-500/20 dark:text-indigo-300 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Reviewed
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === selectedAlert.id}
                        onClick={() => handleUpdateStatus(selectedAlert.id, 'confirmed')}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 py-1.5 text-[11px] font-medium text-rose-700 hover:bg-rose-500/20 dark:text-rose-300 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Confirm
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === selectedAlert.id}
                        onClick={() => handleUpdateStatus(selectedAlert.id, 'dismissed')}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-border bg-muted py-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Dismiss
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="border-t border-border pt-3 text-xs text-muted-foreground">
                    <Link to="/auth" className="text-sky-500 hover:underline">
                      Sign in
                    </Link>{' '}
                    to review, confirm, or dismiss alerts.
                  </p>
                )}
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
