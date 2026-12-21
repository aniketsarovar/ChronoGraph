# ChronoGraph — System Architecture

> **Scope Notice:** This document defines the target architecture for ChronoGraph. Features are implemented incrementally across the 20-day roadmap tracked in [DEVELOPMENT_LOG.md](../DEVELOPMENT_LOG.md).

---

## 1. High-Level Overview

ChronoGraph follows a **layered, modular architecture** so that UI components, REST APIs, storage engines, and AI providers can evolve independently without rewriting the entire system.

```mermaid
flowchart TB
    subgraph Client["Frontend Layer (React + Vite)"]
        UI["Pages, Dashboard, Timeline, Chat"]
        FLOW["React Flow Knowledge Graph"]
        SVC["API Service Layer (HTTP/JSON)"]
        UI --> SVC
        FLOW --> SVC
    end

    subgraph Server["Backend Layer (Python + FastAPI)"]
        API["REST API Routers (app/api)"]
        ING["Ingestion & Validation (app/ingestion)"]
        BUS["Domain Services & Auth (app/services, app/core)"]
        GRF["Temporal Graph Builder (app/graph)"]
        RAG["Temporal GraphRAG Pipeline (app/rag)"]
        API --> ING
        API --> BUS
        API --> GRF
        API --> RAG
    end

    subgraph Data["Storage Layer"]
        SQL[("SQLite\nUsers, Events, Investigations")]
        NEO[("Neo4j\nEntities & Temporal Graph")]
        CHR[("ChromaDB\nDocument Embeddings")]
    end

    subgraph AI["Configurable LLM Layer"]
        LLM["Gemini / Provider Adapter\n(Demo Mode if no API key)"]
    end

    SVC <-->|"REST API"| API
    ING --> SQL
    ING --> NEO
    ING --> CHR
    BUS <--> SQL
    GRF <--> NEO
    RAG <--> NEO
    RAG <--> CHR
    RAG <--> SQL
    RAG --> LLM
```

**Simple Marathi Summary:**
- **Frontend** फक्त वापरकर्त्याला UI दाखवतो (Dashboard, Timeline, Graph, Chatbot) आणि **FastAPI** ला HTTP request पाठवतो.
- **Backend (FastAPI)** हा system चा मेंदू आहे — data validate करतो आणि योग्य database मध्ये पाठवतो.
- **SQLite** मध्ये नेहमीचा structured data (users, events, investigations) राहतो.
- **Neo4j** मध्ये कोण कोणाशी जोडलेले आहे आणि **आधी/नंतर (before/after)** काय घडले याचा graph राहतो.
- **ChromaDB** मध्ये documents चे embeddings (अर्थ शोधण्यासाठी vectors) राहतात.
- **Temporal GraphRAG** हे Neo4j + ChromaDB + SQLite मधील पुरावा एकत्र करून LLM ला अचूक उत्तर तयार करायला देते.

---

## 2. Folder Structure & Responsibility

### Frontend (`frontend/src/`)
| Folder | Responsibility |
| :--- | :--- |
| `components/` | Reusable UI building blocks (cards, tables, badges, modals, chart wrappers, graph nodes) |
| `pages/` | Route-level screens (Login, Register, Dashboard, Events, Ingestion, Timeline, Graph, Chatbot, Investigations, Reports) |
| `layouts/` | Shared layout shell (Sidebar, Topbar, ProtectedRoute wrapper) |
| `services/` | Centralized HTTP API client functions communicating with FastAPI |
| `hooks/` | Custom React hooks for auth state, theme, filters, and data fetching |
| `assets/` | Static images, icons, and branding assets |

### Backend (`backend/app/`)
| Folder | Responsibility |
| :--- | :--- |
| `api/` | FastAPI route handlers (controllers only — minimal business logic) |
| `core/` | App configuration, environment variables, security/hashing, logging, Demo Mode flags |
| `models/` | SQLite / ORM data models |
| `schemas/` | Pydantic request/response validation schemas |
| `services/` | Core business logic (auth, events, investigations, reports, analytics) |
| `graph/` | Neo4j driver wrapper, Cypher queries, temporal edge builder, graph retrieval |
| `rag/` | Document chunking, embedding adapter, ChromaDB store, Temporal GraphRAG orchestration, LLM adapter |
| `ingestion/` | CSV/JSON/PDF/TXT parsers, validation rules, deduplication, error reporting |
| `tests/` | Automated unit and API integration tests (`pytest`) |

### Project Root Folders
| Folder | Responsibility |
| :--- | :--- |
| `sample_data/` | Explicitly **synthetic** sample datasets for development, testing, and demonstration |
| `documentation/` | Architecture, schemas, API docs, testing notes, and presentation outline |

---

## 3. Data Storage Design

### A. SQLite (Canonical Operational Store)
Stores structured records that need ACID consistency and fast CRUD/filtering:
- `users`: `id`, `full_name`, `email`, `password_hash`, `role`, `created_at`
- `events`: `id` (e.g., `EVT-1001`), `timestamp`, `event_type`, `actor`, `action`, `target`, `device`, `ip_address`, `application`, `severity`, `metadata_json`, `is_synthetic`, `created_at`
- `investigations`: `id`, `title`, `description`, `status`, `created_by`, `findings_summary`, `created_at`, `updated_at`
- `investigation_events`: join table linking investigations to selected event IDs
- `documents`: metadata for uploaded PDF/TXT/CSV/JSON evidence files (filename, hash, chunk count, ingestion status)

### B. Neo4j (Temporal Knowledge Graph)
**Planned Node Labels:**
- `User` (`user_id`, `display_name`, `department`)
- `Event` (`event_id`, `timestamp`, `event_type`, `action`, `severity`, `is_synthetic`)
- `File` (`path`, `name`, `classification`)
- `Device` (`device_id`, `hostname`, `os`)
- `IPAddress` (`address`, `zone`)
- `Application` (`name`, `category`)

**Planned Relationships:**
- `(:User)-[:PERFORMED]->(:Event)`
- `(:Event)-[:ACCESSED]->(:File)`
- `(:Event)-[:EXECUTED_ON]->(:Device)`
- `(:Event)-[:ORIGINATED_FROM]->(:IPAddress)`
- `(:Event)-[:USED_APP]->(:Application)`
- `(:Event)-[:FOLLOWED_BY {delta_seconds}]->(:Event)` *(links sequential events for the same actor/session so investigators can trace before/after timelines)*

### C. ChromaDB (Vector Store)
- Collection: `chronograph_documents` (configurable via `CHROMA_COLLECTION_NAME`)
- Stores chunked text from forensic notes, policy documents, and event summaries
- Metadata attached per chunk: `document_id`, `source_file`, `chunk_index`, `timestamp`, `event_ids`, `is_synthetic`

---

## 4. Temporal GraphRAG Pipeline

When an investigator submits a question (`POST /api/chat`), the backend executes:

1. **Intent & Entity Extraction:** Identify mentioned users, files, IPs, devices, event IDs, or time references (before/after).
2. **Graph Retrieval (Neo4j):** Query matching entities and traverse 1–2 hops plus temporal `FOLLOWED_BY` chains.
3. **Vector Retrieval (ChromaDB):** Perform semantic similarity search to fetch relevant document chunks and contextual notes.
4. **Canonical Hydration (SQLite):** Verify exact timestamps, event IDs, and metadata fields.
5. **Evidence-Grounded Prompting:** Build a structured prompt separating:
   - **Confirmed Evidence** (direct event IDs, timestamps, graph relationships, document excerpts)
   - **AI Interpretation** (reasoning clearly derived from confirmed evidence)
   - **Insufficient Evidence Rule** (explicitly refuse to invent facts when retrieval is empty/weak)
6. **LLM Generation or Demo Mode:**
   - If a valid LLM API key is configured (`LLM_PROVIDER != demo`), call the configured provider.
   - If no API key is configured, return a clearly labeled **`Demo Mode`** response displaying the real retrieved evidence without pretending it was generated by an LLM.

---

## 5. Security & Reliability Principles

- No hardcoded secrets, passwords, or API keys — all loaded via environment variables (`.env`, never committed).
- Passwords stored using strong one-way hashing (e.g., `bcrypt` / `argon2`).
- Strict input validation via Pydantic schemas on backend and form validation on frontend.
- Clear distinction between **synthetic demonstration data** (`is_synthetic: true`) and real enterprise data.
- Clear distinction between **confirmed retrieved evidence** and **AI interpretation**.
- Modular provider interfaces so Neo4j, ChromaDB, or LLM providers can be swapped cleanly.
