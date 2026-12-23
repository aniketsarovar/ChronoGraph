# ChronoGraph — Development Log

> Strict Rule: **Maximum 1 genuine Git commit per local calendar day.**  
> All sample data used across this project is synthetic/demonstration data.

---

## Environment Inspection (2026-12-20)

| Item | Status |
| :--- | :--- |
| Workspace | `c:\Users\anike\OneDrive\Music\internship project\ChronoGraph` |
| Initial contents | Empty directory |
| Git | `2.56.1.windows.1` (active branch `Aniket1`, remote `origin/Aniket1`) |
| Git identity | Configured (`Aniket Sarovar <aniketsarovar2@gmail.com>`) |
| Node.js / npm | Node `v26.13.1`, npm `11.20.0` |
| Python | Windows Store alias only (`0.0.0.0`) — Python 3.12 needs installation before Day 6 |
| Docker | Not installed (optional; Neo4j AuraDB Free / Neo4j Desktop remain alternatives) |

**Known Setup Note:** Workspace sits inside `OneDrive`. Ensure `node_modules/`, `.venv/`, and local database files stay ignored in `.gitignore` (and consider pausing OneDrive sync or relocating outside OneDrive if file-locking occurs).

---

## Daily Progress

### Day 1 — 2026-12-20 (Initial project setup)
**Status:** Committed & pushed (`bad14b8` on `Aniket1`)

**Completed:**
- Inspected workspace, Git state, and installed system tools.
- Initialized Git repository and committed base configuration files.
- Created `.gitignore` covering Python, Node/Vite, `.env`, local databases, and IDE/OS files.
- Created `.env.example` template with placeholders for FastAPI, Vite, SQLite, Neo4j, ChromaDB, and configurable LLM/Demo Mode.
- Created initial `README.md` with project objectives, architecture, stack, prerequisites, and synthetic/demo notices.
- Created `DEVELOPMENT_LOG.md` to track daily progress, pending tasks, bugs, and commit status.

**Commit Status:** `1 / 1` commit used on `2026-12-20` (`bad14b8` — `Initial project setup`).

---

### Day 2 — 2026-12-21 (Folder structure and architecture)
**Status:** Committed & pushed (`54618b9` on `Aniket1`)

**Completed:**
- Created modular `frontend/src/` structure (`components/`, `pages/`, `layouts/`, `services/`, `hooks/`, `assets/`).
- Created modular `backend/app/` structure (`api/`, `core/`, `models/`, `schemas/`, `services/`, `graph/`, `rag/`, `ingestion/`) and `backend/tests/`.
- Added `.gitkeep` placeholders so Git preserves empty architectural directories.
- Created `documentation/ARCHITECTURE.md` covering system layers, Mermaid data flow, SQLite tables, Neo4j temporal graph schema, ChromaDB collection design, Temporal GraphRAG pipeline, and security/Demo Mode rules.
- Created `documentation/ROADMAP.md` detailing the 20-day implementation and commit schedule.
- Created `sample_data/README.md` and `sample_data/sample_events.json` (12 validated synthetic forensic events for demo and testing).

**Commit Status:** `1 / 1` commit used on `2026-12-21` (`54618b9` — `Initial project setup`).

---

### Day 3 — 2026-12-23 (React + Vite frontend setup)
**Status:** Verified and committed (`Day 3: Setup React frontend with Vite` on `Aniket1`)

**Completed:**
- Configured Vite + React 18 + Tailwind CSS v4 (`@tailwindcss/vite`) + React Router v6 + `lucide-react` inside `frontend/`.
- Configured `envDir: '..'` in `frontend/vite.config.js` so Vite reads environment variables from the single root `.env`.
- Created CSS design tokens and working dark/light theme support (`frontend/src/index.css` + `frontend/src/hooks/useTheme.js`).
- Added honest runtime config (`frontend/src/services/config.js`) marking `Demo Mode` and `Synthetic Data`.
- Created reusable `StatusBadge` component (`frontend/src/components/StatusBadge.jsx`).
- Built responsive `BaseLayout` with working navigation (`Overview`, `Roadmap`) and theme toggle.
- Built `HomePage` (architecture readiness & forensic goals), `RoadmapPage` (20-day milestones), and `NotFoundPage` (404 handler).
- Removed obsolete `.gitkeep` files from populated `frontend/src/` subfolders.
- Updated `README.md` with frontend quick-start instructions.

**Verification:**
- `npm --prefix frontend install`: succeeded (84 packages added).
- `npm --prefix frontend run build`: succeeded (`dist/` built in 5.29s, 0 errors).
- `vite dev` smoke test: `http://127.0.0.1:5173/` returned `HTTP 200` and rendered `ChronoGraph` HTML shell.

**Pending:**
- Day 4: Dashboard layout and sidebar navigation shell.
- Day 5: Dashboard KPI cards and Recharts analytics visualizations.
- Install Python 3.12 before Day 6 backend setup.
- Decide Neo4j hosting option (AuraDB Free, Neo4j Desktop, or Docker Desktop) before Day 11.

**Bugs / Blockers:**
- Environment prerequisite: Python 3.12 not yet installed on PATH (not blocking Days 3–5 frontend work, required by Day 6).
- Note: `npm audit` reported 2 dependency advisories (1 moderate, 1 high) in the transitive tree; not forced to avoid breaking changes on Day 3.

**Commit Status:** `1 / 1` commit used on `2026-12-23` (`Day 3: Setup React frontend with Vite`).

---

## Roadmap Tracker

- [x] Day 1: Project initialization and Git setup (`bad14b8`)
- [x] Day 2: Folder structure and architecture (`54618b9`)
- [x] Day 3: React + Vite frontend setup
- [ ] Day 4: Dashboard layout and sidebar
- [ ] Day 5: Dashboard cards and analytics
- [ ] Day 6: FastAPI backend setup
- [ ] Day 7: Initial REST API endpoints
- [ ] Day 8: Event management module
- [ ] Day 9: CSV and JSON ingestion
- [ ] Day 10: Temporal event timeline
- [ ] Day 11: Neo4j integration
- [ ] Day 12: Knowledge graph generation
- [ ] Day 13: Interactive graph visualization
- [ ] Day 14: ChromaDB integration
- [ ] Day 15: Document embeddings and storage
- [ ] Day 16: RAG implementation
- [ ] Day 17: AI investigation chatbot
- [ ] Day 18: GraphRAG integration
- [ ] Day 19: Testing, debugging, and optimization
- [ ] Day 20: Documentation, README, and final demo preparation
