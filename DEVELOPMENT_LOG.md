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
**Status:** Ready for commit approval (not committed yet)

**Completed:**
- Created modular `frontend/src/` structure (`components/`, `pages/`, `layouts/`, `services/`, `hooks/`, `assets/`).
- Created modular `backend/app/` structure (`api/`, `core/`, `models/`, `schemas/`, `services/`, `graph/`, `rag/`, `ingestion/`) and `backend/tests/`.
- Added `.gitkeep` placeholders so Git preserves empty architectural directories.
- Created `documentation/ARCHITECTURE.md` covering system layers, Mermaid data flow, SQLite tables, Neo4j temporal graph schema, ChromaDB collection design, Temporal GraphRAG pipeline, and security/Demo Mode rules.
- Created `documentation/ROADMAP.md` detailing the 20-day implementation and commit schedule.
- Created `sample_data/README.md` and `sample_data/sample_events.json` (12 validated synthetic forensic events for demo and testing).

**Pending:**
- Review and approve Day 2 commit (`Day 2: Create frontend and backend structure`).
- Day 3: Setup React + Vite + Tailwind + Router frontend (`http://localhost:5173`).
- Install Python 3.12 before Day 6 backend setup.
- Decide Neo4j hosting option (AuraDB Free, Neo4j Desktop, or Docker Desktop) before Day 11.

**Bugs / Blockers:**
- None in repository files.
- Environment prerequisite: Python 3.12 not yet installed on PATH (not blocking Days 2–5 frontend work, required by Day 6).

**Commit Status:** `0 / 1` commit used on `2026-12-21` (awaiting explicit commit confirmation).

---

## Roadmap Tracker

- [x] Day 1: Project initialization and Git setup (`bad14b8`)
- [~] Day 2: Folder structure and architecture
- [ ] Day 3: React + Vite frontend setup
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
