# ChronoGraph — Temporal GraphRAG for Enterprise Forensics

**ChronoGraph** is an AI-powered enterprise forensic investigation platform designed to analyze time-based events, uncover relationships between entities, retrieve relevant evidence, and answer investigation questions using **Temporal Knowledge Graphs** and **GraphRAG**.

> **Synthetic Data Notice:** All datasets used in this project are **synthetic/sample data** created solely for learning and demonstration. They do **not** represent real enterprise data or incidents.

> **Demo Mode Notice:** When no LLM API key is configured, the platform will explicitly operate in **Demo Mode** and will never present hardcoded responses as real AI-generated answers.

---

## Project Objectives

Help investigators answer core forensic questions with evidence references:
- **Who** performed an action?
- **What** happened?
- **When** did it happen?
- **Which** files, devices, IPs, or applications were involved?
- **What** happened **before** and **after** an incident?
- **Which** entities are connected?
- **What** evidence supports the AI-generated answer?

---

## High-Level Architecture

```text
React Frontend (Vite + Tailwind + Recharts + React Flow)
        │  REST API (HTTP / JSON)
        ▼
FastAPI Backend (Python + Pydantic)
        ├── SQLite     → Users, events, investigations, app metadata
        ├── Neo4j      → Entities & temporal graph relationships
        ├── ChromaDB   → Document chunks & semantic embeddings
        └── GraphRAG   → Combines graph context + vector search + LLM reasoning
```

---

## Planned Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js, Vite, JavaScript, Tailwind CSS, React Router, Recharts, React Flow |
| **Backend** | Python, FastAPI, Pydantic, REST APIs |
| **Databases** | Neo4j (Graph), ChromaDB (Vector), SQLite (Relational) |
| **AI / GenAI** | Configurable LLM API (e.g., Gemini), Embeddings, RAG, Temporal GraphRAG |
| **Tooling** | Git, GitHub, Google Antigravity IDE, Docker Compose (optional) |

---

## Prerequisites

- **Node.js** & **npm** (detected locally: Node `v26.13.1`, npm `11.20.0`)
- **Git** (detected locally: `2.56.1.windows.1`)
- **Python 3.12** (installed via `uv` inside `backend/.venv`)
- **Neo4j** (AuraDB Free, Neo4j Desktop, or Docker Desktop — required starting Day 11)
- **LLM API Key** (optional; Gemini or configurable provider — required for live AI mode starting Day 16)

---

## Development Status

Currently on **Day 9: AI Investigation Copilot (Temporal GraphRAG + ChromaDB)**. ChronoGraph now includes JWT auth with audit logging, SQLite Events CRUD/filter/seed + `/api/events/graph`, **Feature 1: AI Incident Reconstruction** (`/reconstruction`), **Feature 2: Interactive Incident Replay** (`/replay` + React Flow), and **Feature 3: AI Investigation Copilot** (`/chatbot` with embedded **ChromaDB**, temporal graph neighbors, persistent chat history, evidence citations, and Demo Mode / configurable Gemini API). Anomaly Detection and Evidence Vault follow next.

### Quick Start (Frontend)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Quick Start (Backend — Python 3.12 via `uv`)

```powershell
uv venv --python 3.12 backend/.venv
uv pip install --python backend/.venv/Scripts/python.exe -r backend/requirements.txt
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

- Health Check: `http://127.0.0.1:8000/api/health`
- Interactive Swagger Docs: `http://127.0.0.1:8000/docs`
- Run Tests: `.\.venv\Scripts\python.exe -m pytest` (inside `backend/`)

---

## Git Commit Discipline

This repository strictly follows **maximum 1 genuine commit per local calendar day**. No empty commits, backdated commits, or fabricated activity are permitted.
