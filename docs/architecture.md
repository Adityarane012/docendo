# Project Docendo — Living Classroom: Technical Architecture

## 1. High-Level System Overview

The **Living Classroom** is a real-time, voice-first learning environment where a human student assumes the role of "teacher" to synthetic AI classmates.

* **User Journey:** The student enters the app, selects a topic (or uses the default "Socratic Dialogue & Critical Thinking" classroom), and joins a virtual seminar room. Three persistent AI peers (Soren, Maya, Leo) are present. The student speaks; their browser transcribes it locally using the **Web Speech API** (`SpeechRecognition`). The transcript is sent via WebSocket to the FastAPI backend. The backend Turn-Taking Router picks the appropriate agent and calls **Groq (Llama-3)**. Groq generates the agent's response text, which is sent back to the browser. The browser uses **SpeechSynthesis** to speak the response using a distinct OS voice per agent.
* **Information Flow:** User speaks → browser STT (local) → WebSocket text → FastAPI Router → Groq inference → WebSocket text back → browser TTS (local).
* **AI Reasoning:** Happens on the FastAPI backend via Groq. When a student finishes speaking, the Turn-Taking Router determines which agent should respond.
* **Memory:** Ephemeral conversation state is held in Redis (last 20 turns). Persistent state (Agent Trust, Comprehension, and Emotion Engine scalars) is synced to PostgreSQL. Falls back gracefully to SQLite locally.
* **Orchestration:** Managed by a FastAPI WebSocket endpoint (`/ws/classroom/{session_id}`) with a deterministic Turn-Taking Router and a Background Evaluator.

---

## 2. System Architecture Diagram

```mermaid
graph TD
    subgraph Client [Frontend - Next.js 15 / Vercel]
        UI[Virtual Classroom UI]
        WS_Client[WebSocket Client]
        WebSpeech[Web Speech API - STT / TTS]
    end

    subgraph API [Backend - FastAPI / Render.com]
        FastAPIRouter[FastAPI Turn-Taking Router\n/ws/classroom/{session_id}]
        Evaluator[Background Evaluator Agent\nllama-3.1-8b-instant]
    end

    subgraph AI_Core [LLM Layer - Groq]
        Groq[Groq API\nllama-3.3-70b-versatile]
    end

    subgraph Persistence [Data Layer]
        Redis[(Redis - Upstash\nRolling 20-turn transcript)]
        DB[(PostgreSQL - Supabase\nor SQLite fallback)]
    end

    UI <--> WS_Client
    UI <--> WebSpeech
    WS_Client <--> FastAPIRouter
    FastAPIRouter --> Groq
    Groq --> FastAPIRouter
    FastAPIRouter --> Redis
    FastAPIRouter --> DB
    Evaluator --> DB
    Evaluator --> Groq
    FastAPIRouter --> Evaluator
```

---

## 3. Core Components

### Frontend (Next.js 15)
* **Purpose:** Render the virtual classroom, manage the microphone/speakers.
* **Responsibilities:** WebSocket connection management (`useClassroomSocket` hook), UI state for agent Trust/Comprehension meters, Web Speech API integration for STT/TTS.
* **Key env vars:** `NEXT_PUBLIC_WS_URL`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

### Turn-Taking & Interruption Router (FastAPI Backend)
* **Purpose:** The "traffic cop" of the classroom.
* **Responsibilities:** Receives transcribed text from the client. Loads Soren's personality state from DB. Assembles the dynamic system prompt (with RAG context + personality directives). Calls Groq. Streams back the response. Manages Redis working-memory transcript.
* **Endpoint:** `WebSocket /ws/classroom/{session_id}?email={email}`

### Background Evaluator Agent
* **Purpose:** Pedagogical assessment + Emotion Engine updates.
* **Responsibilities:** Every 3 human turns, silently evaluates the transcript using `llama-3.1-8b-instant`. Updates Soren's `trust`, `comprehension`, `frustration`, `patience`, and `assertiveness` scalars in the DB. Broadcasts a `type: "system"` WebSocket event to update the UI meters.

### Parametric Emotion Engine
* **Purpose:** Make Soren's responses dynamically reflect his emotional state.
* **Mechanism:** DB scalars (`frustration`, `patience`, `assertiveness`) are injected into the system prompt as "Active Personality Directives" each turn. High frustration → terse, impatient responses. Low trust → demands rigid proofs.

### RAG Knowledge Graph
* **Purpose:** Ground agent responses in factual curriculum knowledge.
* **Implementation:** Concepts are seeded into Supabase `concepts` + `concept_edges` tables at startup via `apps/api/loops/optimizer.py → seed_default_concepts`. Each turn, `retrieve_rag_context()` fetches the top-3 most relevant concepts (including prerequisites up to depth 2) and injects them into the system prompt.

### Persistence Layer
* **Purpose:** Long-term memory and session state.
* **Responsibilities:** Store User profiles, Classroom configurations, Session state, Agent cognitive states, and rolling conversation events. Redis working memory is flushed to SQL on WebSocket disconnect.

---

## 4. Multi-Agent Architecture

The MVP utilizes a **single active agent (Soren)** with two passive agents (Maya, Leo) whose states are seeded but who do not yet generate independent responses. This is intentional for Phase 1.

* **Student Agents (Soren, Maya, Leo):** Run on distinct system prompts. Soren is the active speaker for MVP. Maya and Leo have pre-seeded `agent_states` rows (Trust 80/40, Comprehension 50/30) that will be wired to voice generation in Phase 2.
* **Evaluator Agent:** Runs asynchronously via `FastAPI BackgroundTasks`. Does not speak. Outputs JSON to update DB and broadcast WebSocket state events.
* **Coordination:** All agent responses flow through the WebSocket session managed by the FastAPI `ConnectionManager`.

---

## 5. Agent State Machine

```mermaid
stateDiagram-v2
    [*] --> Spawn
    Spawn --> Initialize_Personality: Load baseline Trust/Comprehension\nfrom DB or seed defaults
    Initialize_Personality --> Idle_Listening
    Idle_Listening --> Processing_Utterance: User sends text via WebSocket
    Processing_Utterance --> RAG_Retrieval: Fetch relevant concepts
    RAG_Retrieval --> Build_Prompt: Inject personality + RAG context
    Build_Prompt --> Generating_Response: Call Groq llama-3.3-70b-versatile
    Generating_Response --> Speaking: Stream text response to client
    Speaking --> Redis_Push: Push turn to Redis working memory
    Redis_Push --> Evaluator_Check: Every 3 turns?
    Evaluator_Check --> Idle_Listening: No
    Evaluator_Check --> Background_Eval: Yes
    Background_Eval --> Update_DB: Update Trust / Comp / Emotion Engine
    Update_DB --> Broadcast_State: Send system event over WebSocket
    Broadcast_State --> Idle_Listening
    Idle_Listening --> Flush_Redis: WebSocket disconnect
    Flush_Redis --> [*]
```

---

## 6. Memory Architecture

* **Short-term (Working) Memory:** Redis list `session:{session_id}:transcript`. Stores the last 20 turns as JSON entries `{speaker, content, event_type}`. Trimmed via `LTRIM` on each push. Flushed to `conversation_events` SQL table on disconnect.
* **Cognitive State Memory:** Scalar columns in `agent_states` table: `current_trust_ti`, `current_comprehension_ci`, `frustration`, `patience`, `assertiveness`. Updated by the Background Evaluator every 3 human turns.
* **Knowledge Graph (RAG):** `concepts` and `concept_edges` tables in PostgreSQL. Queried via `retrieve_rag_context()` on every turn. Supports prerequisite chain traversal up to configurable depth.

---

## 7. Data Models (PostgreSQL / SQLite)

```json
// AgentState Schema (actual implemented columns)
{
  "id": "uuid",
  "session_id": "uuid",
  "agent_id": "soren | maya | leo",
  "current_trust_ti": 60.0,
  "current_comprehension_ci": 85.0,
  "frustration": 0.3,
  "patience": 0.7,
  "assertiveness": 0.5,
  "misconceptions": {}
}

// Session Schema
{
  "id": "uuid",
  "user_id": "uuid",
  "classroom_id": "uuid",
  "status": "active | completed",
  "started_at": "timestamp"
}

// ConversationEvent Schema
{
  "id": "uuid",
  "session_id": "uuid",
  "event_type": "speech_human | speech_agent | system | interrupt",
  "speaker_id": "You | Soren | System",
  "content": "...",
  "created_at": "timestamp"
}
```

---

## 8. AI Pipeline

1. **Input:** User speaks → Client `SpeechRecognition` transcribes audio to text locally.
2. **Realtime:** Client sends text chunk to FastAPI via WebSocket as `{"content": "..."}`.
3. **Redis Push:** Text immediately pushed to Redis working memory.
4. **RAG Retrieval:** `retrieve_rag_context()` fetches top-3 relevant concepts from DB.
5. **Prompt Assembly:** Soren's personality state is loaded from DB. Dynamic system prompt assembled with RAG section + personality directives.
6. **Agent Generation:** System prompt + 20-turn history sent to **Groq (`llama-3.3-70b-versatile`)**.
7. **Response:** JSON `{"response": "...", "trust_delta": N, "comprehension_delta": N}` parsed and sent back to client.
8. **Background Evaluation:** Every 3 human turns, the evaluator runs asynchronously and updates DB + pushes WebSocket state event.

---

## 9. Realtime Architecture

* **Protocol:** Standard WebSockets between Next.js Client and FastAPI Backend.
* **Latency Optimizations:** By doing STT/TTS on the client side via the browser API, we eliminate the need to stream heavy binary audio to the server. Groq handles text generation at 800+ tokens/sec, resulting in near-instant conversational flow.
* **Interruptions:** Client `SpeechRecognition` detects user speaking → UI halts any ongoing TTS → sends new text payload to FastAPI.

---

## 10. Tech Stack Summary

| Layer | Technology | Notes |
|---|---|---|
| **Frontend** | Next.js 15 (App Router), TailwindCSS, Framer Motion | Fast iteration, unified full-stack |
| **Backend / API** | FastAPI (Python), hosted on Render.com | Handles stateful WebSockets without timeouts |
| **Realtime Audio** | Web Speech API (Client-side) | 100% free, zero backend bandwidth, multi-agent voices |
| **AI Provider** | Groq (Llama-3) | Free tier, ultra-low latency text inference |
| **Main Agent Model** | `llama-3.3-70b-versatile` | High quality for believable conversation |
| **Evaluator Model** | `llama-3.1-8b-instant` | Fast and cheap for scoring tasks |
| **Database** | Supabase PostgreSQL + SQLite fallback | Built-in auth, realtime subscriptions, pgvector |
| **ORM** | SQLAlchemy (async) + aiosqlite / asyncpg | Supports both SQLite (local) and Postgres (prod) |
| **State/Cache** | Upstash Redis (graceful fallback to SQL) | Fast ephemeral transcript storage |

---

## 11. Scalability

* **100 Users:** Next.js Vercel serverless + single Supabase instance + single Render FastAPI instance.
* **1,000 Users:** Offload WebSocket management entirely to LiveKit Cloud. Edge functions for Turn-Taking logic.
* **10,000 Users:** Dedicated Go/Rust WebSocket router for the Multi-Agent Learning Engine to prevent DB bottlenecking on Trust/Comprehension updates. Transition from Redis to Kafka for transcript event streams.

---

## 12. Security

* **Auth:** Supabase Auth (email/password or anonymous).
* **API Keys:** `GROQ_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are backend-only. NEVER exposed to the Next.js client bundle.
* **Prompt Injection Protection:** All user audio is transcribed and passed strictly as `role: "user"` content. The evaluator agent explicitly checks for directive-style language.
* **PII:** Audio streams are ephemeral and client-side. Transcripts are stored in Supabase under user-specific `session_id` rows with RLS policies.

---

## 13. Deployment

* **Frontend:** Vercel (CI/CD integrated with GitHub). Env vars set via Vercel dashboard.
* **Backend:** Render.com (Free Tier). Env vars declared in `render.yaml` with `sync: false` (set via Render dashboard, never committed).
* **Database:** Supabase Cloud. Run migrations in `supabase/` folder via Supabase CLI.
* **Logging/Monitoring:** Sentry (optional, `SENTRY_DSN` env var), PostHog (optional, `NEXT_PUBLIC_POSTHOG_KEY`).

---

## 14. Folder Structure

```text
/docendo
├── /apps
│   ├── /api                     # FastAPI backend (Python)
│   │   ├── main.py              # All routes, WebSocket, evaluator, prompt logic
│   │   ├── database.py          # SQLAlchemy async engine + Redis client
│   │   ├── models.py            # ORM models
│   │   ├── requirements.txt
│   │   ├── docendo_fallback.db  # SQLite fallback (auto-created, gitignored)
│   │   └── /loops
│   │       └── optimizer.py     # RAG retrieval + concept seeding
│   └── /web                     # Next.js 15 frontend
│       └── /src
│           ├── /app             # Next.js App Router (pages, layouts)
│           ├── /components      # React components (Agent Avatars, Meters)
│           ├── /hooks           # useClassroomSocket, useWebSpeech
│           └── /lib             # Supabase client, utilities
├── /docs                        # Architecture and Tech Decisions
├── /packages                    # Shared packages (empty for MVP)
├── /supabase                    # Supabase migration files
├── .env                         # Backend env vars
├── .env.local                   # Frontend env vars
├── render.yaml                  # Render.com backend deployment
└── vercel.json                  # Vercel frontend deployment config
```

---

## 15. API Design

* `GET /health` — service health check.
* `POST /api/v1/classrooms` — create a classroom.
* `GET /api/v1/classrooms` — list all classrooms.
* `POST /api/v1/sessions` — create a session (resolves/creates user from email, seeds agent states).
* `GET /api/v1/sessions` — list sessions (filterable by email).
* `GET /api/v1/sessions/{id}/state` — fetch current Trust/Comprehension meters for all agents.
* `GET /api/v1/analytics/users/{user_id}/gains` — aggregate learning gains across sessions.
* **WebSocket `/ws/classroom/{session_id}?email={email}`** — main classroom voice socket.
  * **Client → Server:** `{"content": "transcribed text"}`
  * **Server → Client (message):** `{"agent": "Soren", "content": "...", "trust_delta": N, "comprehension_delta": N, "type": "message"}`
  * **Server → Client (system):** `{"agent": "Soren", "content": "...", "frustration": 0.3, "patience": 0.7, "type": "system", "trust_delta": N, "comprehension_delta": N}`

---

## 16. Risks & Mitigations

* **Risk:** High Latency ruining conversational flow.
  * *Solution:* Client-side STT/TTS + Groq 800 t/s inference. No audio streaming over the network.
* **Risk:** Agent Collision (Agents talking over each other).
  * *Solution:* MVP uses a single active agent (Soren). The FastAPI `ConnectionManager` serializes all WebSocket sends per session.
* **Risk:** Redis unavailability breaking the session.
  * *Solution:* All Redis operations are wrapped in `try/except`. SQL is the authoritative store. Redis is a transparent performance layer only.
* **Risk:** SQLite in production causing data loss.
  * *Solution:* SQLite fallback is local-dev only. Set `DATABASE_URL` to the Supabase connection string before deploying to Render.

---

## 17. MVP vs Production

### Must Build in 7 Days (MVP) ✅ Done
* WebSocket text pipeline with 1 human and Soren (active agent).
* Basic Turn-Taking Router (single active speaker).
* Hardcoded curriculum (Socratic Dialogue & Critical Thinking) + RAG knowledge graph.
* Evaluator Agent (background, every 3 turns) updating Trust/Comprehension/Emotion metrics.
* Redis working memory + SQL persistence.
* All REST endpoints (CRUD + analytics).

### Should Build Later (Phase 2)
* Maya and Leo as active speaking agents with distinct voices.
* LiveKit spatial audio (3D panning).
* Custom content ingestion (Teacher uploads PDF → auto-generates Knowledge Graph).
* Full Supabase JWT auth with RLS enforcement on WebSockets.

### Future Vision (Phase 3)
* Fully dynamic agent generation (100+ unique student personas).
* Multi-human classrooms (2 humans, 4 AIs).
* LMS Integration (Canvas LTI).
