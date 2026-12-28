import {
  Activity,
  BotMessageSquare,
  CalendarClock,
  FileBarChart2,
  FolderKanban,
  GitMerge,
  LayoutDashboard,
  PlayCircle,
  Share2,
  Upload,
} from 'lucide-react';

/**
 * Single source of truth for ChronoGraph navigation, topbar titles,
 * and honest status metadata for planned modules.
 */
export const NAV_GROUPS = [
  {
    id: 'core',
    label: 'Core',
    items: [
      {
        path: '/',
        label: 'Dashboard',
        shortLabel: 'Dashboard',
        icon: LayoutDashboard,
        end: true,
        status: 'active',
        description: 'System overview, architecture readiness, and investigation workspace.',
      },
      {
        path: '/events',
        label: 'Events',
        shortLabel: 'Events',
        icon: Activity,
        status: 'planned',
        targetDay: 'Day 8',
        layers: ['React UI', 'FastAPI REST API', 'SQLite'],
        description:
          'Create, edit, delete, search, and filter structured enterprise forensic events with timestamps and metadata.',
        capabilities: [
          'Full CRUD lifecycle connected to FastAPI + SQLite',
          'Filter by actor, event type, severity, and time range',
          'Inspect raw metadata and synthetic/source flags per event',
        ],
      },
      {
        path: '/ingestion',
        label: 'Data Ingestion',
        shortLabel: 'Ingestion',
        icon: Upload,
        status: 'planned',
        targetDay: 'Day 9',
        layers: ['FastAPI Ingestion', 'Pydantic Validation', 'SQLite'],
        description:
          'Upload synthetic CSV and JSON event logs with schema validation, deduplication, and error reporting.',
        capabilities: [
          'CSV and JSON file upload with preview and validation summary',
          'Duplicate event detection via unique event IDs',
          'Load the included synthetic sample dataset in one click',
        ],
      },
    ],
  },
  {
    id: 'investigation',
    label: 'Investigation',
    items: [
      {
        path: '/reconstruction',
        label: 'Incident Reconstruction',
        shortLabel: 'Reconstruction',
        icon: GitMerge,
        status: 'active',
        description:
          'Chronological incident clustering with before/during/after analysis and cited evidence.',
      },
      {
        path: '/replay',
        label: 'Incident Replay',
        shortLabel: 'Replay',
        icon: PlayCircle,
        status: 'active',
        description:
          'Interactive step-by-step playback of stored events with live React Flow entity subgraph.',
      },
      {
        path: '/timeline',
        label: 'Temporal Timeline',
        shortLabel: 'Timeline',
        icon: CalendarClock,
        status: 'planned',
        targetDay: 'Day 10',
        layers: ['SQLite', 'Neo4j FOLLOWED_BY', 'React UI'],
        description:
          'Inspect events chronologically to trace what happened immediately before and after any incident.',
        capabilities: [
          'Strict chronological ordering with exact UTC timestamps',
          'Filter event sequences by user, device, IP, or event type',
          'Highlight linked before/after event chains',
        ],
      },
      {
        path: '/graph',
        label: 'Knowledge Graph',
        shortLabel: 'Graph',
        icon: Share2,
        status: 'planned',
        targetDay: 'Day 11–13',
        layers: ['Neo4j', 'Cypher Queries', 'React Flow'],
        description:
          'Explore connected Users, Files, Devices, IP addresses, Applications, and Events interactively.',
        capabilities: [
          'Interactive pan, zoom, and entity search powered by React Flow',
          'Select any node to inspect details and connected relationships',
          'Visualize temporal FOLLOWED_BY edges alongside entity links',
        ],
      },
      {
        path: '/investigations',
        label: 'Investigations',
        shortLabel: 'Cases',
        icon: FolderKanban,
        status: 'planned',
        targetDay: 'Day 19',
        layers: ['SQLite', 'FastAPI Services'],
        description:
          'Organize forensic cases, link relevant events, track status, and persist investigation findings.',
        capabilities: [
          'Create and update investigation cases with descriptions and status',
          'Attach relevant events and review associated entities',
          'Save AI-assisted findings grounded in cited evidence',
        ],
      },
    ],
  },
  {
    id: 'ai',
    label: 'AI & Insights',
    items: [
      {
        path: '/chatbot',
        label: 'AI Investigator',
        shortLabel: 'Chatbot',
        icon: BotMessageSquare,
        status: 'planned',
        targetDay: 'Day 16–18',
        layers: ['Neo4j', 'ChromaDB', 'Temporal GraphRAG', 'LLM / Demo Mode'],
        description:
          'Ask natural-language forensic questions grounded in graph context, vector retrieval, and exact event IDs.',
        capabilities: [
          'Combines Neo4j graph traversal with ChromaDB semantic search',
          'Separates confirmed retrieved evidence from AI interpretation',
          'Clearly shows Demo Mode when no LLM API key is configured',
        ],
      },
      {
        path: '/reports',
        label: 'Reports',
        shortLabel: 'Reports',
        icon: FileBarChart2,
        status: 'planned',
        targetDay: 'Day 19',
        layers: ['SQLite', 'Export Service (PDF / CSV)'],
        description:
          'Generate structured investigation summaries containing timelines, related entities, and evidence citations.',
        capabilities: [
          'Compile executive summary, timeline, and entity relationship list',
          'Include traceable event IDs and source document references',
          'Export investigation data as CSV and PDF',
        ],
      },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((group) =>
  group.items.map((item) => ({ ...item, groupLabel: group.label }))
);

export const PLANNED_NAV_ITEMS = ALL_NAV_ITEMS.filter(
  (item) => item.status === 'planned'
);

export function getNavItemByPath(pathname) {
  return (
    ALL_NAV_ITEMS.find((item) =>
      item.end ? pathname === item.path : pathname.startsWith(item.path)
    ) || null
  );
}
