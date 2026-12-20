# ChronoGraph — Development Log

> Strict Rule: **Maximum 1 genuine Git commit per local calendar day.**  
> All sample data used across this project is synthetic/demonstration data.

---

## Environment Inspection (2026-12-20)

| Item | Status |
| :--- | :--- |
| Workspace | `c:\Users\anike\OneDrive\Music\internship project\ChronoGraph` |
| Initial contents | Empty directory |
| Git | `2.56.1.windows.1` (initialized on branch `main` on Day 1) |
| Git identity | Not yet configured (`user.name` and `user.email` needed before commit) |
| Node.js / npm | Node `v26.13.1`, npm `11.20.0` |
| Python | Windows Store alias only (`0.0.0.0`) — Python 3.12 needs installation before Day 6 |
| Docker | Not installed (optional; Neo4j AuraDB Free / Neo4j Desktop remain alternatives) |

**Known Setup Note:** Workspace sits inside `OneDrive`. Ensure `node_modules/`, `.venv/`, and local database files stay ignored in `.gitignore` (and consider pausing OneDrive sync or relocating outside OneDrive if file-locking occurs).

---

## Daily Progress

### Day 1 — 2026-12-20 (Initial project setup)
**Status:** Ready for commit approval (not committed yet)

**Completed:**
- Inspected workspace, Git state, and installed system tools.
- Initialized Git repository with default branch `main`.
- Created `.gitignore` covering Python, Node/Vite, `.env`, local databases, and IDE/OS files.
- Created `.env.example` template with placeholders for FastAPI, Vite, SQLite, Neo4j, ChromaDB, and configurable LLM/Demo Mode.
- Created initial `README.md` with project objectives, architecture, stack, prerequisites, and synthetic/demo notices.
- Created `DEVELOPMENT_LOG.md` to track daily progress, pending tasks, bugs, and commit status.

**Pending:**
- Configure local Git `user.name` and `user.email`.
- Review and approve Day 1 commit (`Day 1: Initial project setup`).
- Install Python 3.12 before Day 6 backend setup.
- Decide Neo4j hosting option (AuraDB Free, Neo4j Desktop, or Docker Desktop) before Day 11.
- Day 2: Create modular `frontend/`, `backend/`, `sample_data/`, and `documentation/` directory structure.

**Bugs / Blockers:**
- None in repository files.
- Environment prerequisite: Python 3.12 not yet installed on PATH (not blocking Days 1–5 frontend work, required by Day 6).

**Commit Status:** `0 / 1` commit used on `2026-12-20` (awaiting user identity + explicit commit confirmation).

---

## Roadmap Tracker

- [~] Day 1: Project initialization and Git setup
- [ ] Day 2: Folder structure and architecture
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
