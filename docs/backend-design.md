# Docendo — Backend Implementation Design

This document details the backend implementation for **Docendo**. It reflects the actual implemented codebase structure, execution models, and runtime lifecycles as of the EdTech 3.0 Hackathon MVP.

The backend utilizes **FastAPI (Python)** for the AI and Realtime Orchestration layer, with **Supabase (PostgreSQL)** or a local **SQLite** fallback for the data layer. Next.js is strictly the frontend UI layer.

---

## 1. Code Organization & Folder Structure

### Core Engine (FastAPI / Python)

```text
apps/api/
├── main.py                  # FastAPI app entrypoint — all routes, WebSocket, evaluator
├── database.py              # SQLAlchemy async engine (Postgres or SQLite) + Redis client
├── models.py                # ORM models (Users, Classrooms, Sessions, AgentStates, etc.)
├── requirements.txt
├── docendo_fallback.db      # SQLite fallback DB (auto-created when DATABASE_URL not set)
├── verify_auth.py           # Auth verification utilities
├── check_db_results.py      # DB debug script
└── loops/
    └── optimizer.py         # RAG context retrieval + concept/knowledge graph seeding
```

### Next.js Frontend (BFF — Backend for Frontend)

```text
apps/web/src/
├── app/                     # Next.js App Router (pages, layouts)
├── components/              # React components (Agent Avatars, Trust/Comprehension meters)
├── hooks/
│   └── useClassroomSocket.ts  # WebSocket hook — connects to /ws/classroom/{session_id}
└── lib/                     # Supabase client, shared utilities
```

---

## 2. Dependency Graph & Module Interactions

```mermaid
graph TD
    WS_Endpoint[WebSocket /ws/classroom/{id}] --> ConnectionManager
    WS_Endpoint --> Evaluator[Background Evaluator\nFastAPI BackgroundTasks]
    ConnectionManager --> GroqClient[Groq API\nllama-3.3-70b-versatile]
    Evaluator --> GroqClient2[Groq API\nllama-3.1-8b-instant]
    WS_Endpoint --> Redis[(Redis - working memory)]
    WS_Endpoint --> SQLite/Postgres[(SQLite / Supabase PostgreSQL)]
    Evaluator --> SQLite/Postgres
    WS_Endpoint --> RAG[RAG: retrieve_rag_context]
    RAG --> SQLite/Postgres
```

- **WebSocket Endpoint (`/ws/classroom/{session_id}`)**: Handles connection, text routing to Groq, Redis push, and triggers evaluator.
- **ConnectionManager**: Module-level dict mapping `session_id → WebSocket`. Serializes sends per session (prevents collision).
- **Background Evaluator**: `FastAPI BackgroundTasks` invoked every 3 human turns. Calls Groq for transcript grading; updates DB and pushes `system` WebSocket event.
- **RAG Optimizer**: `loops/optimizer.py`. Fetches top-k concept matches from `concepts` table. Supports prerequisite traversal.
- **Redis**: Module-level `aioredis` client pool. All operations are `try/except` non-fatal.
- **Database**: `SQLAlchemy async_sessionmaker`. Uses `asyncpg` driver for Postgres, `aiosqlite` for SQLite fallback.

---

## 3. Runtimes

### FastAPI WebSocket Session (Primary Runtime)
- **Role**: The "Living Classroom" engine — manages the full lifecycle of a classroom session.
- **Implementation**: A persistent WebSocket connection at `/ws/classroom/{session_id}`. Each connection:
  1. Resolves or creates the user + classroom + session in DB.
  2. Enters an event loop receiving text payloads from the browser.
  3. Pushes each turn to Redis + SQL.
  4. Retrieves RAG context + loads Soren's personality state from DB.
  5. Assembles dynamic system prompt + calls Groq.
  6. Returns agent response JSON to the client.
  7. Triggers the background evaluator every 3 human turns.
  8. On disconnect: flushes Redis transcript to SQL.

### Background Evaluator Agent
- **Role**: The silent observer assessing the user's pedagogical quality.
- **Implementation**: `FastAPI BackgroundTasks` (`asyncio`-based). Invoked from the WebSocket event loop after every 3 human turns.
- **Groq Model:** `llama-3.1-8b-instant` (fast, cheap — appropriate for grading).
- **Output:** Structured JSON scores (`trust_delta`, `comprehension_delta`, `repetitiveness`, `logic_errors`, `vagueness`).
- **Side effects:** Updates `agent_states` table (Soren's Trust, Comprehension, Frustration, Patience, Assertiveness) and pushes a `type: "system"` WebSocket event to update UI meters.

### RAG Knowledge Graph
- **Role**: Grounds agent responses in factual curriculum knowledge to prevent hallucination.
- **Implementation**: On every WebSocket turn, `retrieve_rag_context(user_text, db, top_k=3, prereq_depth=2)` fetches the most semantically relevant concepts and their prerequisite chains from the `concepts` and `concept_edges` tables.

---

## 4. Execution Lifecycles

### Request Lifecycle (Standard HTTP)
1. **Client** makes a REST call (e.g., `POST /api/v1/sessions`).
2. **FastAPI** validates the payload using Pydantic.
3. **Service logic** resolves the user from email, creates the session, seeds `agent_states` (Soren: Trust 60, Comp 85; Leo: Trust 40, Comp 30; Maya: Trust 80, Comp 50).
4. **SQLAlchemy async session** persists to PostgreSQL (or SQLite fallback).
5. **FastAPI** returns the response model (e.g., `SessionResponse`).

### Realtime Lifecycle (Classroom Session)
1. **Client** connects via WebSocket to `ws://host/ws/classroom/{session_id}?email={email}`.
2. **FastAPI `ConnectionManager`** accepts the socket and registers it.
3. **`ensure_default_fixtures()`** creates the user/classroom/session/agent_states if they don't exist.
4. **Event loop** begins: Client sends `{"content": "user speech text"}`.
5. **Redis push** + SQL insert for the human turn.
6. **RAG retrieval** + DB load of Soren's personality scalars.
7. **Dynamic prompt assembly**: RAG section + personality directives injected.
8. **Groq call** (`llama-3.3-70b-versatile`, `response_format: json_object`).
9. **Response parsed** and sent back to client as `{"agent": "Soren", "content": "...", "type": "message", "trust_delta": N, "comprehension_delta": N}`.
10. Every 3 human turns: **`run_evaluator()`** triggered as a `BackgroundTask`.

### Evaluator Lifecycle
1. Reads full `conversation_events` from SQL (speech_human + speech_agent).
2. Calls **Groq** (`llama-3.1-8b-instant`, JSON mode) with the evaluator prompt.
3. Parses `trust_delta`, `comprehension_delta`, `repetitiveness`, `logic_errors`, `vagueness`.
4. Computes `quality_score` → derives `frustration_delta`, `patience_delta`, `assertiveness_delta`.
5. Updates `agent_states` for Soren in DB.
6. Broadcasts `type: "system"` event over the active WebSocket including all updated scalars.

### Memory Lifecycle
1. **Short-Term (Working) Memory:** Redis list `session:{session_id}:transcript`. Trimmed to 20 entries via `LTRIM`. Used as fast context for Groq on every turn.
2. **Fallback:** If Redis is unavailable, the last 15 `conversation_events` are read from SQL instead.
3. **Consolidation:** On WebSocket disconnect, `redis_flush_to_sql()` bulk-inserts any Redis entries not yet in `conversation_events`, then `DEL`s the Redis key.

---

## 5. MVP vs. Production Implementations

| Component | MVP Implementation (Hackathon) | Production Implementation (Future) |
| :--- | :--- | :--- |
| **API Framework** | FastAPI (Monolithic) | FastAPI (Microservices for Voice vs. Logic) |
| **Database** | SQLite fallback / Supabase PostgreSQL | Supabase PostgreSQL + PgBouncer connection pooling |
| **Event Bus** | In-Memory `FastAPI BackgroundTasks` | Redis Pub/Sub / Apache Kafka |
| **Background Jobs** | `FastAPI BackgroundTasks` | Celery with Redis broker |
| **Memory Sync** | Synchronous Redis flush on disconnect | Streaming graph updates during session |
| **Active Agents** | 1 (Soren) with seeded states for Maya & Leo | All 3 agents speak with distinct Groq calls + OS voices |
| **Turn-Taking** | Deterministic (Soren always responds) | Priority scoring based on agent urgency + misconception state |
| **Deployment** | Render.com free tier (single instance) | Kubernetes (EKS/GKE) with auto-scaling pods |

### MVP Focus
For the MVP, we bypass complex distributed systems. **BackgroundTasks** and **In-Memory Queues** handle event passing and memory consolidation. The entire Core Engine runs on a single FastAPI instance on Render. This allows the team to focus entirely on the AI prompting, the dynamic personality engine, and the frontend experience.
