import sampleEvents from '../../../sample_data/sample_events.json';

/**
 * Pure analytics derived directly from the shared synthetic dataset
 * (`sample_data/sample_events.json`). Never represents live enterprise data.
 */
export function getSampleForensicMetrics() {
  const sorted = [...sampleEvents].sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp)
  );

  const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };
  const typeCounts = {};
  const actors = new Set();
  const devices = new Set();
  const ips = new Set();
  const targets = new Set();
  const apps = new Set();

  for (const event of sorted) {
    if (event.severity && event.severity in severityCounts) {
      severityCounts[event.severity] += 1;
    }
    const type = event.event_type || 'unknown';
    typeCounts[type] = (typeCounts[type] || 0) + 1;
    if (event.actor) actors.add(event.actor);
    if (event.device) devices.add(event.device);
    if (event.ip_address) ips.add(event.ip_address);
    if (event.target) targets.add(event.target);
    if (event.application) apps.add(event.application);
  }

  const eventTypes = Object.entries(typeCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const firstTime = sorted[0]?.timestamp ?? '';
  const lastTime = sorted[sorted.length - 1]?.timestamp ?? '';

  // Bucket events per 5-minute interval across the scenario window
  const buckets = [];
  if (firstTime && lastTime) {
    const startMs = Date.parse(firstTime);
    const endMs = Date.parse(lastTime);
    const stepMs = 5 * 60 * 1000;
    for (let t = startMs; t <= endMs; t += stepMs) {
      const bucketEnd = t + stepMs;
      const items = sorted.filter((ev) => {
        const ms = Date.parse(ev.timestamp);
        return ms >= t && ms < bucketEnd;
      });
      const label = new Date(t).toISOString().slice(11, 16);
      buckets.push({
        label,
        count: items.length,
        hasCritical: items.some((ev) => ev.severity === 'critical'),
        hasHigh: items.some((ev) => ev.severity === 'high'),
      });
    }
  }

  const totalEntities =
    actors.size + devices.size + ips.size + targets.size + apps.size;

  const recentEvents = [...sorted].reverse().slice(0, 4);

  return {
    isSynthetic: sorted.every((e) => e.is_synthetic === true),
    totalEvents: sorted.length,
    totalEntities,
    actors: actors.size,
    devices: devices.size,
    ips: ips.size,
    targets: targets.size,
    apps: apps.size,
    severityCounts,
    eventTypes,
    buckets,
    recentEvents,
    firstTime,
    lastTime,
    scenarioSpanMinutes:
      firstTime && lastTime
        ? Math.max(1, Math.round((Date.parse(lastTime) - Date.parse(firstTime)) / 60000))
        : 0,
    timelinePreview: sorted.slice(0, 6),
    alertCount: sorted.filter((e) => e.event_type === 'alert').length,
  };
}
