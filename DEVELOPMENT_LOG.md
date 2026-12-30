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
| Python | CPython `3.12.16` installed via `uv` (`backend/.venv`, created on Day 6) |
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
**Status:** Committed & pushed (`e1d7497` on `Aniket1`)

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

**Commit Status:** `1 / 1` commit used on `2026-12-23` (`e1d7497` — `Day 3: Setup React frontend with Vite`).

---

### Day 4 — 2026-12-24 (Dashboard layout and sidebar)
**Status:** Verified and committed (`Day 4: Create dashboard layout and sidebar` on `Aniket1`)

**Completed:**
- Created centralized navigation configuration (`frontend/src/services/navigation.js`) as the single source of truth for sidebar groups (`Core`, `Investigation`, `AI & Insights`, `System`), topbar titles, and planned module metadata.
- Built responsive `Sidebar` component (`frontend/src/components/Sidebar.jsx`) with grouped links, active-route highlight, desktop collapsed rail mode, mobile slide-over drawer, target roadmap badges, and bottom `Demo Mode` indicator.
- Built sticky `Topbar` component (`frontend/src/components/Topbar.jsx`) with mobile drawer button, desktop sidebar collapse toggle, dynamic route breadcrumb/title, `Demo Mode` / `Synthetic Data` badges, and theme switcher.
- Built `DashboardLayout` (`frontend/src/layouts/DashboardLayout.jsx`) with `localStorage`-persisted sidebar state, auto-close on mobile route change, and `Escape` key handler; replaced obsolete `BaseLayout.jsx`.
- Created honest `ModulePreviewPage` (`frontend/src/pages/ModulePreviewPage.jsx`) so every sidebar route (`/events`, `/ingestion`, `/timeline`, `/graph`, `/investigations`, `/chatbot`, `/reports`) works cleanly with zero fake data or dead buttons.
- Updated `App.jsx`, `HomePage.jsx`, `RoadmapPage.jsx`, `config.js`, and `README.md` to reflect Day 4 progress.
- Normalized heading hierarchy (`Topbar` holds page `h1`, page sections use `h2`).

**Verification:**
- `npm --prefix frontend run build`: succeeded (`dist/` built in 5.66s, 0 errors; `index-Dw-Jr9wq.css` 25.15 kB, `index-CGyEZJtk.js` 205.74 kB).
- `vite dev` smoke test: all 9 routes (`/`, `/events`, `/ingestion`, `/timeline`, `/graph`, `/investigations`, `/chatbot`, `/reports`, `/roadmap`) returned `HTTP 200` and served the `ChronoGraph` HTML shell. (Note: Vite logged a transient OneDrive/sandbox `EPERM` when cleaning `node_modules/.vite/deps_temp_*`, while continuing to serve requests normally.)

**Pending:**
- Day 5: Dashboard KPI cards and Recharts analytics visualizations.
- Install Python 3.12 before Day 6 backend setup.
- Decide Neo4j hosting option (AuraDB Free, Neo4j Desktop, or Docker Desktop) before Day 11.

**Bugs / Blockers:**
- Environment prerequisite: Python 3.12 not yet installed on PATH (not blocking Days 4–5 frontend work, required by Day 6).
- Note: `npm audit` transitive advisories noted on Day 3 remain unforced to avoid breaking changes.

**Commit Status:** `1 / 1` commit used on `2026-12-24` (`0110c6d` — `Day 4: Create dashboard layout and sidebar`).

---

### Day 5 — 2026-12-25 (Dashboard cards and analytics)
**Status:** Verified and committed (`Day 5: Add dashboard cards and analytics` on `Aniket1`)

**Completed:**
- Removed the in-app Roadmap page (`RoadmapPage.jsx`), sidebar group (`System -> Roadmap`), `/roadmap` route, and Roadmap CTA buttons per user request (`documentation/ROADMAP.md` retained for project docs).
- Added shadcn/21st.dev Tailwind v4 `@theme inline` token mappings (`--color-background`, `--color-card`, `--color-border`, `--color-foreground`, `--color-muted-foreground`, `--color-ring`) in `frontend/src/index.css` with a refined dark monochrome palette.
- Installed `motion` and integrated `DraggableWidgetGrid` (`frontend/src/components/ui/draggable-widget-grid.jsx`, adapted from `@carolinaraulino` on 21st.dev to React + Vite JS) with gap-free tiling, keyboard (`Alt + Arrow`) and touch long-press support, `Arranging / Locked` toggle, `Reset Layout`, and `localStorage` persistence.
- Enabled reading the shared synthetic dataset (`server.fs.allow: ['..']` in `frontend/vite.config.js`) and added `frontend/src/services/sampleAnalytics.js` (single source of truth from `sample_data/sample_events.json`).
- Installed `recharts` and built 8 honest ChronoGraph bento widgets (`frontend/src/components/DashboardWidgets.jsx`): interactive Recharts `Synthetic Events` bar chart with custom tooltip, `System Mode` (`Demo Mode`), `Entities`, `Severity`, `Recent Events`, `Event Types`, `Architecture`, and `Sample Sequence`.
- Updated `HomePage.jsx`, `NotFoundPage.jsx`, `config.js` (`currentDay: 5`), and `README.md`.

**Verification:**
- `npm --prefix frontend install recharts`: succeeded (`+38 packages`).
- `npm --prefix frontend run build`: succeeded (`dist/` built in 21.76s, 0 errors; `index-DJw_WKh1.js` 748.95 kB — Rollup >500 kB chunk note logged for later code-splitting).
- `vite dev` smoke test: all 8 routes (`/`, `/events`, `/ingestion`, `/timeline`, `/graph`, `/investigations`, `/chatbot`, `/reports`) returned `HTTP 200` and served the `ChronoGraph` HTML shell.

**Pending:**
- Day 6: Install Python 3.12 and initialize FastAPI backend + SQLite connection.
- Decide Neo4j hosting option (AuraDB Free, Neo4j Desktop, or Docker Desktop) before Day 11.

**Bugs / Blockers:**
- Environment prerequisite: Python 3.12 not yet installed on PATH (required starting Day 6).
- Note: `npm audit` transitive advisories (1 moderate, 1 high) remain unforced to avoid breaking changes.

**Commit Status:** `1 / 1` commit used on `2026-12-25` (`4eb09f6` — `Day 5: Add dashboard cards and analytics`).

---

### Day 6 — 2026-12-26 (FastAPI backend setup)
**Status:** Verified and committed (`Day 6: Initialize FastAPI backend` on `Aniket1`)

**Completed:**
- Installed CPython `3.12.16` via `uv` (`uv python install 3.12`) and created isolated virtual environment `backend/.venv`.
- Added `backend/requirements.txt` (`fastapi`, `uvicorn[standard]`, `pydantic`, `pydantic-settings`, `python-dotenv`, `httpx`, `pytest`) and installed 29 resolved packages.
- Created `backend/app/core/config.py` using `pydantic-settings` to load environment variables from root `.env` with automatic `Demo Mode` enforcement when no API key is configured.
- Created `backend/app/core/database.py` with SQLite connection helper, idempotent schema initialization (`users`, `events`, `investigations`, `investigation_events`, `documents`), and table count health probe.
- Created `backend/app/api/health.py` (`GET /api/health`) returning honest status for SQLite, Neo4j, ChromaDB, and LLM/Demo Mode.
- Created `backend/app/main.py` with FastAPI lifespan DB init, CORS middleware, root `/` info route, and `/api` router mount.
- Added automated smoke tests in `backend/tests/test_health.py` using isolated temporary SQLite databases.
- Removed obsolete `.gitkeep` placeholders from populated `backend/` directories (`app/api/`, `app/core/`, `tests/`).
- Updated `README.md` with backend run, Swagger docs, and `pytest` instructions.

**Verification:**
- `backend/.venv/Scripts/python.exe -m pytest -v`: **`2 passed, 1 warning in 4.57s`** (`test_root_endpoint`, `test_health_endpoint_reports_sqlite_and_pending_services`).
- Live `uvicorn app.main:app --app-dir backend --port 8000` smoke test: `GET /api/health` returned `200 OK` (`sqlite: connected`, `demo_mode: true`, `neo4j/chromadb: not_configured`) and `GET /` returned `200 OK`.

**Pending:**
- Day 7: Initial REST API endpoints (auth, events read/seed from synthetic dataset, connect frontend health status).
- Decide Neo4j hosting option (AuraDB Free, Neo4j Desktop, or Docker Desktop) before Day 11.

**Bugs / Blockers:**
- None blocking. Note: Starlette emitted a deprecation warning recommending `httpx2` with `TestClient` (tests pass cleanly).

**Commit Status:** `1 / 1` commit used on `2026-12-26` (`d661e61` — `Day 6: Initialize FastAPI backend`).

---

### Day 7 — 2026-12-27 (Initial REST API endpoints & AI Incident Reconstruction)
**Status:** Verified and committed (`Day 7: Add auth, events API, and incident reconstruction` on `Aniket1`)

**Completed:**
- Shared Foundation:
  - Installed `pyjwt` (`2.15.1`) in `backend/.venv` and added `backend/app/core/security.py` (PBKDF2-HMAC-SHA256 password hashing, JWT bearer auth, `record_audit_log`).
  - Extended SQLite schema (`backend/app/core/database.py`) with `audit_logs` table (no database migration; kept SQLite).
  - Created `backend/app/graph/adapter.py` (Neo4j configuration check + local temporal graph builder with `FOLLOWED_BY` and `TRIGGERED` edges).
  - Added Pydantic schemas (`schemas/auth.py`, `schemas/events.py`), `services/events_service.py`, `api/auth.py` (register/login/logout/me/audit-logs), and `api/events.py` (CRUD + filters + idempotent `/api/events/seed`).
  - Added frontend REST client (`frontend/src/services/api.js`), `AuthContext.jsx`, `AuthPage.jsx`, and Sign In / Sign Out controls in `Topbar.jsx`.
  - Updated `frontend/src/services/config.js` (`currentDay: 7`) and `README.md`.
- Feature 1 — AI Incident Reconstruction:
  - Created `backend/app/services/reconstruction_service.py` (union-find temporal clustering, before/during/after phase split, documented rule-based risk score, deterministic Demo Mode engine + optional Gemini REST adapter).
  - Created `backend/app/api/reconstruction.py` (`GET /api/reconstruction`, `GET /api/reconstruction/{incident_id}`).
  - Created `frontend/src/pages/ReconstructionPage.jsx` and wired `/reconstruction` route + sidebar nav entry.
  - Added `backend/tests/test_auth_events.py` and `backend/tests/test_reconstruction.py`.

**Verification:**
- `backend/.venv/Scripts/python.exe -m pytest -v`: **`7 passed, 1 warning in 9.11s`** (`test_auth_events.py`, `test_health.py`, `test_reconstruction.py`).
- `npm --prefix frontend run build`: succeeded (`dist/` built in 31.44s, 0 errors; `index-BEhxtJCu.js` 777.04 kB, Rollup >500 kB chunk note logged).

**Pending:**
- Feature 2: Interactive Incident Replay (`/replay` with Play/Pause, Next/Prev, slider, speed selector, filters, and React Flow entity subgraph).
- Feature 3: AI Investigation Copilot (ChromaDB + GraphRAG + Gemini/Demo Mode).
- Feature 4: Smart Anomaly Detection Engine.
- Feature 5: Digital Evidence Vault (SHA-256 verification + audit logs).

**Bugs / Blockers:**
- None blocking. Note: Starlette emits a deprecation warning recommending `httpx2` with `TestClient`, and Rollup notes >500 kB main frontend bundle chunk.

**Commit Status:** `1 / 1` commit used on `2026-12-27` (`378d6a4` — `Day 7: Add auth, events API, and incident reconstruction`).

---

### Day 8 — 2026-12-28 (Interactive Incident Replay & ExpandableTabs UI)
**Status:** Verified and committed (`Day 8: Add interactive incident replay and expandable tabs` on `Aniket1`)

**Completed:**
- Installed `usehooks-ts` in `frontend/`, added `frontend/src/lib/utils.js` (`cn` helper), and mapped `--color-primary` token in `frontend/src/index.css`.
- Integrated `ExpandableTabs` (`frontend/src/components/ui/expandable-tabs.jsx`, adapted from `@victorwelander` on 21st.dev to React + Vite JS using already-installed `motion/react`) and wired it into `ReconstructionPage.jsx` as a real section switcher (`All Views`, `Overview`, `Sequence Rules`, `Entities`, `Timeline`).
- Installed `@xyflow/react` in `frontend/` and added `GET /api/events/graph` (`backend/app/api/events.py`, reusing `build_temporal_graph`) with pytest coverage in `backend/tests/test_auth_events.py`.
- Built **Feature 2: Interactive Incident Replay**:
  - `frontend/src/components/ReplayGraph.jsx`: live React Flow subgraph displaying active event, actor (`PERFORMED`), device (`EXECUTED_ON`), IP (`FROM_IP`), file/resource (`ACCESSED`), application (`USED_APP`), and adjacent `FOLLOWED_BY` links.
  - `frontend/src/pages/ReplayPage.jsx`: Play/Pause, Previous/Next, timeline scrubber slider, speed selector (`0.5×`, `1×`, `2×`, `4×`), backend event-type & time-range filters, metadata inspector, chronological strip, and honest empty states.
- Wired `/replay` route, sidebar navigation entry, `api.eventsGraph`, `config.js` (`currentDay: 8`), and `README.md`.

**Verification:**
- `backend/.venv/Scripts/python.exe -m pytest -v`: **`7 passed, 1 warning in 16.12s`** (including new `/api/events/graph` & `event_type` filter assertions).
- `npm --prefix frontend run build`: succeeded (`✓ 2690 modules transformed`, built in `54.15s`, 0 errors; `index-qSB9Z46g.js` 1,052.32 kB — Rollup >500 kB warning noted for later route code-splitting).

**Pending:**
- Feature 3: AI Investigation Copilot (ChromaDB + GraphRAG + Gemini/Demo Mode).
- Feature 4: Smart Anomaly Detection Engine.
- Feature 5: Digital Evidence Vault (SHA-256 verification + audit logs).

**Bugs / Blockers:**
- None blocking. Note: Starlette deprecation warning for `httpx2` and Rollup >500 kB chunk warning remain noted for later optimization.

**Commit Status:** `1 / 1` commit used on `2026-12-28` (`09cf5d5` — `Day 8: Add interactive incident replay and expandable tabs`).

---

### Day 9 — 2026-12-29 (AI Investigation Copilot — Temporal GraphRAG + ChromaDB)
**Status:** Verified and committed (`Day 9: Add AI investigation copilot with ChromaDB GraphRAG` on `Aniket1`)

**Completed:**
- Installed `chromadb==1.5.9` in `backend/.venv` and added `chromadb>=0.5.0,<2.0.0` to `backend/requirements.txt`.
- Extended SQLite schema (`backend/app/core/database.py`) with `chat_sessions` and `chat_messages` tables and added `resolved_chroma_path` in `backend/app/core/config.py`.
- Created `backend/app/rag/vector_store.py` (embedded persistent ChromaDB collection with transparent lexical-cosine fallback when unindexed/unavailable; never fakes backend status).
- Created `backend/app/rag/copilot.py` implementing hybrid Temporal GraphRAG (direct entity match + ChromaDB semantic search + `FOLLOWED_BY`/`TRIGGERED` temporal neighbors + canonical SQLite event hydration + strict insufficient-evidence refusal + Demo Mode / optional Gemini REST API).
- Created `backend/app/api/copilot.py` (`/api/copilot/status`, `/investigations`, `/index`, `/sessions`, `/ask`) with JWT auth on mutations and audit logging; wired into `main.py` and updated `health.py` to report live ChromaDB backend status.
- Added automated test suite `backend/tests/test_copilot.py` and updated `backend/tests/test_health.py`.
- Built **Feature 3 UI**: `frontend/src/pages/CopilotPage.jsx` with session history sidebar, investigation scope selector, 7 starter questions, loading indicator, **Insufficient Evidence** cards, **Evidence Citations**, entity pills, vector indexing button, and Demo Mode status badges.
- Wired `/chatbot`, `api.copilot*`, `navigation.js`, `config.js` (`currentDay: 9`), and `README.md`.

**Verification:**
- `backend/.venv/Scripts/python.exe -m pytest -v`: **`9 passed in 35.04s`** (0 warnings; covers auth, events, `/api/events/graph`, health + live ChromaDB status, reconstruction, and Copilot retrieval/history/insufficient-evidence refusal).
- `npm --prefix frontend run build`: succeeded (`✓ 2691 modules transformed`, built in `58.20s`, 0 errors; `index-Xl-a7gru.js` 1,066.57 kB — Rollup >500 kB chunk note logged).

**Pending:**
- Feature 4: Smart Anomaly Detection Engine (`/anomalies`).
- Feature 5: Digital Evidence Vault (`/evidence` with SHA-256 verification + audit logs).

**Bugs / Blockers:**
- None blocking. Note: Rollup >500 kB main chunk warning noted for later route code-splitting.

**Commit Status:** `1 / 1` commit used on `2026-12-29` (`6ac519c` — `Day 9: Add AI investigation copilot with ChromaDB GraphRAG`).

---

### Day 10 — 2026-12-30 (Smart Anomaly Detection Engine)
**Status:** Verified and committed (`Day 10: Add smart anomaly detection engine` on `Aniket1`)

**Completed:**
- Extended SQLite schema (`backend/app/core/database.py`) with `anomaly_alerts` table featuring a unique SHA-256 `fingerprint` constraint to prevent duplicate alerts on repeated scans.
- Built explainable rule engine `backend/app/services/anomaly_service.py` covering 7 transparent rules (`repeated_failed_logins`, `failed_login_then_success`, `off_hours_login`, `multiple_sensitive_accesses`, `external_file_upload`, `suspicious_exfiltration_sequence`, `dlp_policy_triggered`) with explicit historical baseline disclosure.
- Created `backend/app/api/anomalies.py` (`GET /api/anomalies`, `POST /api/anomalies/scan`, `GET /api/anomalies/{alert_id}`, `PATCH /api/anomalies/{alert_id}/status`) with JWT auth on mutations and `audit_logs` tracking; wired into `main.py`.
- Added automated test suite `backend/tests/test_anomalies.py` (empty scan, benign events not flagged, deduplication, status triage, auth checks, audit logs) and updated `backend/tests/test_health.py`.
- Built **Feature 4 UI**: `frontend/src/pages/AnomaliesPage.jsx` with KPI risk cards, baseline limitation banner, filters, suspicious activity table, detail inspector, and **Reviewed / Confirm / Dismiss** actions persisting in SQLite.
- Wired `/anomalies`, `api.*Anomalies`, `navigation.js`, `config.js` (`currentDay: 10`), and `README.md`.
- Diagnosed ChromaDB runtime fallback observed on 2026-12-29: `ImportError: DLL load failed while importing chromadb_rust_bindings` (Windows runtime missing native VC++ Redistributable DLLs); honest `local_lexical_fallback` keeps Copilot working cleanly until VC++ Redistributable is installed.

**Verification:**
- `backend/.venv/Scripts/python.exe -m pytest -v`: **`11 passed in 26.09s`** (0 warnings; covers auth, events, `/api/events/graph`, health, reconstruction, Copilot GraphRAG, and anomaly rules/deduplication/triage).
- `npm --prefix frontend run build`: succeeded (`✓ 2692 modules transformed`, built in `51.55s`, 0 errors; `index-yH7QdFnH.js` 1,080.94 kB — Rollup >500 kB chunk note logged).

**Pending:**
- Feature 5: Digital Evidence Vault (`/evidence` with SHA-256 verification, file uploads, and audit history).
- Optional environment fix: install Microsoft Visual C++ 2015–2022 Redistributable (x64) to enable native `chromadb_rust_bindings` on Windows.

**Bugs / Blockers:**
- Known environment note: `chromadb_rust_bindings` DLL missing on Windows host (gracefully handled by `local_lexical_fallback`).

**Commit Status:** `1 / 1` commit used on `2026-12-30` (`Day 10: Add smart anomaly detection engine`).

---

## Roadmap Tracker

- [x] Day 1: Project initialization and Git setup (`bad14b8`)
- [x] Day 2: Folder structure and architecture (`54618b9`)
- [x] Day 3: React + Vite frontend setup (`e1d7497`)
- [x] Day 4: Dashboard layout and sidebar (`0110c6d`)
- [x] Day 5: Dashboard cards and analytics (`4eb09f6`)
- [x] Day 6: FastAPI backend setup (`d661e61`)
- [x] Day 7: Initial REST API endpoints (`378d6a4`)
- [x] Day 8: Event management module & interactive replay (`09cf5d5`)
- [x] Day 9: AI Investigation Copilot (GraphRAG + ChromaDB) (`6ac519c`)
- [x] Day 10: Smart Anomaly Detection Engine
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
