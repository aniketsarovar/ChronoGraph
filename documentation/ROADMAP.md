# ChronoGraph — 20-Day Implementation & Commit Roadmap

> **Strict Rule:** Maximum **1 genuine Git commit per local calendar day**.  
> Commit only after explicit approval (`"Complete today's work and commit."`).

| Day | Milestone | Key Deliverables | Suggested Commit Message |
| :---: | :--- | :--- | :--- |
| 1 | Project Initialization | Git repo, `.gitignore`, `.env.example`, `README.md`, `DEVELOPMENT_LOG.md` | `Day 1: Initial project setup` *(done — `bad14b8`)* |
| 2 | Structure & Architecture | `frontend/`, `backend/`, `sample_data/`, `documentation/`, `ARCHITECTURE.md`, synthetic schema | `Day 2: Create frontend and backend structure` |
| 3 | Frontend Setup | React + Vite + Tailwind + Router setup, dark/light theme tokens, base shell | `Day 3: Setup React frontend with Vite` |
| 4 | Dashboard Layout | Sidebar navigation, top header bar, responsive layout, Demo Mode & Synthetic badges | `Day 4: Create dashboard layout and sidebar` |
| 5 | Dashboard Analytics | KPI cards, Recharts visualizations, timeline/graph overview widgets | `Day 5: Add dashboard cards and analytics` |
| 6 | Backend Initialization | Python 3.12 venv, FastAPI app, config loader, CORS, SQLite connection, health check | `Day 6: Initialize FastAPI backend` |
| 7 | Initial REST APIs | Auth (register/login/logout), Pydantic schemas, initial `/api/*` endpoints | `Day 7: Create initial REST API endpoints` |
| 8 | Event Management | Full CRUD for forensic events connected from React to FastAPI + SQLite | `Day 8: Implement event management module` |
| 9 | Data Ingestion | CSV/JSON upload endpoints, schema validation, deduplication, error report UI | `Day 9: Add CSV and JSON event ingestion` |
| 10 | Temporal Timeline | Chronological timeline view, entity/type filters, before/after sequence links | `Day 10: Implement temporal event timeline` |
| 11 | Neo4j Integration | Neo4j connector, health check, entity/event schema constraints | `Day 11: Integrate Neo4j graph database` |
| 12 | Knowledge Graph Build | Sync SQLite events into Neo4j nodes & `FOLLOWED_BY` temporal relationships | `Day 12: Implement knowledge graph generation` |
| 13 | Graph Visualization | Interactive React Flow graph explorer, search, node inspector drawer | `Day 13: Add interactive graph visualization` |
| 14 | ChromaDB Integration | Persistent ChromaDB store, collection management, semantic query endpoint | `Day 14: Integrate ChromaDB vector database` |
| 15 | Document Processing | PDF/TXT/CSV/JSON upload, text extraction, chunking, embeddings, storage | `Day 15: Implement document embeddings and storage` |
| 16 | RAG Pipeline | Vector retrieval + evidence prompt builder + configurable LLM/Demo Mode adapter | `Day 16: Implement retrieval augmented generation` |
| 17 | AI Chatbot UI | Investigation chat interface displaying citations, event IDs, timestamps, evidence vs interpretation | `Day 17: Integrate AI investigation chatbot` |
| 18 | Temporal GraphRAG | Combine Neo4j graph + temporal chains + ChromaDB vectors + SQLite metadata | `Day 18: Connect graph retrieval with vector search` |
| 19 | Testing & Optimization | `pytest` suite, frontend validation checks, bug fixes, investigations & report export | `Day 19: Add tests and fix application bugs` |
| 20 | Final Docs & Demo | Updated README, API/schema docs, evaluation notes, final report & PPT outline | `Day 20: Complete project documentation and README` |
