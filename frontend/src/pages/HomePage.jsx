import { useMemo, useState } from 'react';
import { FlaskConical, GripVertical, Lock, RotateCcw, ShieldAlert } from 'lucide-react';
import { DraggableWidgetGrid } from '../components/ui/draggable-widget-grid';
import {
  DEFAULT_DASHBOARD_WIDGETS,
  renderDashboardWidget,
} from '../components/DashboardWidgets';
import { StatusBadge } from '../components/StatusBadge';
import { getSampleForensicMetrics } from '../services/sampleAnalytics';

const LAYOUT_STORAGE_KEY = 'chronograph-dashboard-layout-v1';

function loadSavedLayout() {
  if (typeof window === 'undefined') return DEFAULT_DASHBOARD_WIDGETS;
  try {
    const raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) return DEFAULT_DASHBOARD_WIDGETS;
    const savedIds = JSON.parse(raw);
    if (!Array.isArray(savedIds)) return DEFAULT_DASHBOARD_WIDGETS;
    const byId = new Map(DEFAULT_DASHBOARD_WIDGETS.map((w) => [w.id, w]));
    const ordered = savedIds.map((id) => byId.get(id)).filter(Boolean);
    if (ordered.length !== DEFAULT_DASHBOARD_WIDGETS.length) {
      return DEFAULT_DASHBOARD_WIDGETS;
    }
    return ordered;
  } catch {
    return DEFAULT_DASHBOARD_WIDGETS;
  }
}

export function HomePage() {
  const metrics = useMemo(() => getSampleForensicMetrics(), []);
  const [widgets, setWidgets] = useState(loadSavedLayout);
  const [editable, setEditable] = useState(true);

  const isCustomOrder = widgets.some(
    (w, i) => w.id !== DEFAULT_DASHBOARD_WIDGETS[i].id
  );

  const handleLayoutChange = (nextItems) => {
    setWidgets(nextItems);
    window.localStorage.setItem(
      LAYOUT_STORAGE_KEY,
      JSON.stringify(nextItems.map((w) => w.id))
    );
  };

  const handleResetLayout = () => {
    setWidgets(DEFAULT_DASHBOARD_WIDGETS);
    window.localStorage.removeItem(LAYOUT_STORAGE_KEY);
  };

  return (
    <div className="space-y-6">
      {/* Compact dashboard control header */}
      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge variant="warning" icon={FlaskConical}>
              Demo Mode
            </StatusBadge>
            <StatusBadge variant="info" icon={ShieldAlert}>
              Synthetic Data ({metrics.totalEvents} events)
            </StatusBadge>
          </div>
          <p className="text-sm text-muted-foreground">
            {editable
              ? 'Drag widgets to rearrange your workspace (touch: press & hold, keyboard: Alt + Arrow keys).'
              : 'Layout locked. Switch to Arrange to drag and customize widget positions.'}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isCustomOrder && (
            <button
              type="button"
              onClick={handleResetLayout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-foreground/10 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Layout
            </button>
          )}
          <button
            type="button"
            onClick={() => setEditable((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              editable
                ? 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                : 'border-border bg-muted text-muted-foreground hover:text-foreground'
            }`}
          >
            {editable ? (
              <>
                <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
                Arranging
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Locked
              </>
            )}
          </button>
        </div>
      </section>

      {/* Draggable bento widget grid */}
      <section aria-label="Investigation dashboard widgets">
        <DraggableWidgetGrid
          items={widgets}
          onChange={handleLayoutChange}
          editable={editable}
          maxColumns={4}
          cellSize={215}
          gap={12}
          radius={18}
          renderItem={(item) => renderDashboardWidget(item, metrics)}
        />
      </section>

      {/* Clear data attribution note */}
      <p className="font-mono text-[11px] text-muted-foreground">
        Metrics above are computed client-side from the synthetic demonstration file{' '}
        <code className="text-foreground">sample_data/sample_events.json</code>.
        Live FastAPI, Neo4j, ChromaDB, and LLM integrations connect in upcoming phases.
      </p>
    </div>
  );
}
