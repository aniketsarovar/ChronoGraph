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
- **Python 3.12** (recommended — not yet installed on PATH; required starting Day 6)
- **Neo4j** (AuraDB Free, Neo4j Desktop, or Docker Desktop — required starting Day 11)
- **LLM API Key** (optional; Gemini or configurable provider — required for live AI mode starting Day 16)

---

## Development Status

Currently on **Day 5: Add dashboard cards and analytics**. The frontend includes the responsive dashboard shell, a `DraggableWidgetGrid` (`motion/react`) with persistent layout ordering, and interactive analytics widgets powered by **Recharts** using the shared synthetic dataset (`sample_data/sample_events.json`). Backend APIs, databases, and GraphRAG follow the 20-day roadmap tracked in [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md).

### Quick Start (Frontend)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Git Commit Discipline

This repository strictly follows **maximum 1 genuine commit per local calendar day**. No empty commits, backdated commits, or fabricated activity are permitted.
