import { useMemo } from 'react';
import {
  Background,
  Controls,
  MarkerType,
  ReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useTheme } from '../hooks/useTheme';

const TYPE_STYLE = {
  Event: { border: '#38bdf8', bg: 'rgba(56, 189, 248, 0.14)', tag: 'EVENT' },
  User: { border: '#10b981', bg: 'rgba(16, 185, 129, 0.12)', tag: 'USER' },
  Device: { border: '#a855f7', bg: 'rgba(168, 85, 247, 0.12)', tag: 'DEVICE' },
  IPAddress: { border: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)', tag: 'IP' },
  File: { border: '#f43f5e', bg: 'rgba(244, 63, 94, 0.12)', tag: 'FILE' },
  Resource: { border: '#f43f5e', bg: 'rgba(244, 63, 94, 0.12)', tag: 'TARGET' },
  Application: { border: '#6366f1', bg: 'rgba(99, 102, 241, 0.12)', tag: 'APP' },
};

function makeNode(id, label, type, x, y, subtitle, emphasized = false) {
  const palette = TYPE_STYLE[type] || TYPE_STYLE.Resource;
  return {
    id,
    position: { x, y },
    draggable: true,
    data: {
      label: (
        <div style={{ textAlign: 'left', lineHeight: 1.25 }}>
          <div
            style={{
              fontSize: 9,
              fontFamily: 'ui-monospace, monospace',
              letterSpacing: '0.08em',
              opacity: 0.75,
              marginBottom: 2,
            }}
          >
            {palette.tag}
          </div>
          <div
            style={{
              fontSize: 11,
              fontWeight: emphasized ? 700 : 600,
              wordBreak: 'break-word',
            }}
          >
            {label}
          </div>
          {subtitle && (
            <div
              style={{
                fontSize: 10,
                fontFamily: 'ui-monospace, monospace',
                opacity: 0.72,
                marginTop: 2,
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
      ),
    },
    style: {
      width: emphasized ? 200 : 172,
      borderRadius: 12,
      border: `${emphasized ? 2 : 1.2}px solid ${palette.border}`,
      background: palette.bg,
      color: 'var(--cg-text)',
      padding: '8px 10px',
      boxShadow: emphasized
        ? '0 0 0 4px rgba(56, 189, 248, 0.12)'
        : '0 1px 2px rgba(0,0,0,0.08)',
    },
  };
}

function makeEdge(id, source, target, label, color, animated = false) {
  return {
    id,
    source,
    target,
    label,
    animated,
    type: 'smoothstep',
    style: { stroke: color, strokeWidth: animated ? 2 : 1.4 },
    labelStyle: {
      fill: 'var(--cg-text-muted)',
      fontSize: 9,
      fontFamily: 'ui-monospace, monospace',
    },
    labelBgStyle: { fill: 'var(--cg-surface)', fillOpacity: 0.9 },
    markerEnd: { type: MarkerType.ArrowClosed, color, width: 14, height: 14 },
  };
}

/**
 * Interactive React Flow subgraph focused on the active replay event,
 * displaying real connected entities plus previous/next temporal links.
 */
export function ReplayGraph({ currentEvent, prevEvent, nextEvent }) {
  const { theme } = useTheme();

  const { nodes, edges } = useMemo(() => {
    if (!currentEvent) return { nodes: [], edges: [] };

    const builtNodes = [];
    const builtEdges = [];
    const centerId = `event:${currentEvent.id}`;
    const shortTs = currentEvent.timestamp
      ? `${currentEvent.timestamp.slice(11, 19)} UTC`
      : '';

    builtNodes.push(
      makeNode(
        centerId,
        currentEvent.id,
        'Event',
        260,
        155,
        `${currentEvent.action} · ${shortTs}`,
        true
      )
    );

    if (currentEvent.actor) {
      const id = `user:${currentEvent.actor}`;
      builtNodes.push(makeNode(id, currentEvent.actor, 'User', 10, 40));
      builtEdges.push(makeEdge(`${id}->${centerId}`, id, centerId, 'PERFORMED', '#10b981'));
    }

    if (currentEvent.device) {
      const id = `device:${currentEvent.device}`;
      builtNodes.push(makeNode(id, currentEvent.device, 'Device', 10, 165));
      builtEdges.push(makeEdge(`${centerId}->${id}`, centerId, id, 'EXECUTED_ON', '#a855f7'));
    }

    if (currentEvent.ip_address) {
      const id = `ip:${currentEvent.ip_address}`;
      builtNodes.push(makeNode(id, currentEvent.ip_address, 'IPAddress', 10, 285));
      builtEdges.push(makeEdge(`${centerId}->${id}`, centerId, id, 'FROM_IP', '#f59e0b'));
    }

    if (currentEvent.target) {
      const isFile =
        currentEvent.target.includes('/') ||
        /\.(pdf|zip|csv|json|txt)$/i.test(currentEvent.target);
      const id = `target:${currentEvent.target}`;
      builtNodes.push(
        makeNode(
          id,
          currentEvent.target,
          isFile ? 'File' : 'Resource',
          545,
          95
        )
      );
      builtEdges.push(makeEdge(`${centerId}->${id}`, centerId, id, 'ACCESSED', '#f43f5e'));
    }

    if (currentEvent.application) {
      const id = `app:${currentEvent.application}`;
      builtNodes.push(makeNode(id, currentEvent.application, 'Application', 545, 225));
      builtEdges.push(makeEdge(`${centerId}->${id}`, centerId, id, 'USED_APP', '#6366f1'));
    }

    if (prevEvent) {
      const prevId = `event:${prevEvent.id}`;
      builtNodes.push(
        makeNode(
          prevId,
          prevEvent.id,
          'Event',
          274,
          12,
          prevEvent.action
        )
      );
      builtEdges.push(
        makeEdge(`${prevId}->${centerId}`, prevId, centerId, 'FOLLOWED_BY', '#38bdf8', true)
      );
    }

    if (nextEvent) {
      const nextId = `event:${nextEvent.id}`;
      builtNodes.push(
        makeNode(
          nextId,
          nextEvent.id,
          'Event',
          274,
          310,
          nextEvent.action
        )
      );
      builtEdges.push(
        makeEdge(`${centerId}->${nextId}`, centerId, nextId, 'FOLLOWED_BY', '#38bdf8', true)
      );
    }

    return { nodes: builtNodes, edges: builtEdges };
  }, [currentEvent, prevEvent, nextEvent]);

  if (!currentEvent) {
    return null;
  }

  return (
    <div className="h-[390px] w-full overflow-hidden rounded-xl border border-border bg-background">
      <ReactFlow
        key={currentEvent.id}
        nodes={nodes}
        edges={edges}
        colorMode={theme === 'dark' ? 'dark' : 'light'}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          gap={20}
          size={1}
          color={theme === 'dark' ? '#27272a' : '#cbd5e1'}
        />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
