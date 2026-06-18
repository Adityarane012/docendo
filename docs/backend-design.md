# Docendo — Backend Implementation Design

This document details the backend implementation for **Docendo** . It transitions from high-level architecture to the concrete codebase structure, execution models, and runtime lifecycles.

The backend utilizes **Next.js (API Routes)** for frontend-adjacent endpoints, **FastAPI (Python)** for the AI and Realtime Orchestration layer, and **Supabase (PostgreSQL)** for the data layer.

---

## 1. Code Organization & Folder Structure

We separate the codebase into two main repositories (or a monorepo with two primary workspaces): `frontend` (Next.js) and `core-engine` (FastAPI).

### Core Engine (FastAPI / Python)

```text
core-engine/
├── app/
│   ├── api/                 # Controllers & API Routes
│   │   ├── v1/
│   │   │   ├── agents.py    # Agent management endpoints
│   │   │   ├── sessions.py  # Live session endpoints
│   │   │   └── webhooks.py  # Supabase & Stripe webhooks
│   │   └── dependencies.py  # FastAPI dependency injection (Auth, DB)
│   ├── core/                # Configuration and App Bootstrapping
│   │   ├── config.py        # Environment variables and secrets
│   │   └── exceptions.py    # Global exception handlers
│   ├── domain/              # Business Logic & Service Layer
│   │   ├── agent/           # Agent lifecycle and behavior logic
│   │   ├── memory/          # Short-term and long-term memory processing
│   │   └── session/         # Living Classroom session management
│   ├── infrastructure/      # External Integrations & Repositories
│   │   ├── db/              # Supabase/PostgreSQL repository pattern implementations
│   │   ├── llm/             # OpenAI / Anthropic client wrappers
│   │   ├── realtime/        # WebRTC / WebSocket connection managers
│   │   └── event_bus/       # Redis / Kafka event bus clients
│   ├── runtimes/            # Core execution loops
│   │   ├── agent_runtime.py
│   │   ├── memory_runtime.py
│   │   ├── voice_runtime.py
│   │   ├── evaluation_runtime.py
│   │   └── analytics_runtime.py
│   ├── workers/             # Background Jobs (Celery/ARQ)
│   │   ├── vector_sync.py   # Background embedding generation
│   │   └── report_gen.py    # Post-session analytics generation
│   └── main.py              # FastAPI Application Entrypoint
├── tests/
├── pyproject.toml
└── Dockerfile
```

### Next.js Backend (BFF - Backend for Frontend)

```text
frontend/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/        # Supabase Auth Handlers
│   │   │   ├── sync/        # Optimistic UI sync endpoints
│   │   │   └── proxy/       # Secure proxies to FastAPI Core Engine
```

---

## 2. Dependency Graph & Module Interactions

```mermaid
graph TD
    API[API Layer / Controllers] --> Services[Domain Services]
    Services --> Runtimes[Runtimes]
    Services --> Repo[Repository Layer]
    Runtimes --> LLM[LLM Infrastructure]
    Runtimes --> EventBus[Event Bus / Redis]
    Repo --> DB[(Supabase PostgreSQL)]
    EventBus --> Workers[Background Workers]
    Workers --> Repo
    Workers --> LLM
```

- **API Layer (Controllers)**: Purely handles HTTP/WebSocket parsing, validation (Pydantic), and delegates to Domain Services.
- **Domain Services**: Orchestrates business logic (e.g., `start_classroom_session`). Invokes repositories and runtimes.
- **Repository Layer**: The *only* layer allowed to execute SQL or call Supabase APIs. Abstracted via interfaces so the DB can be mocked during testing.
- **Runtimes**: Specialized execution loops (e.g., maintaining the WebSocket to OpenAI Realtime API).
- **Event Bus**: Redis Pub/Sub for decoupling components (e.g., Docendo Agent Runtime emits a `thought_generated` event, Docendo Memory listens and stores it).

---

## 3. Runtimes

Runtimes are persistent or semi-persistent execution loops that handle the core "living" aspects of the platform.

### Docendo Agent Runtime
- **Role**: Manages the lifecycle of AI classmates (Socrates, Hypatia, etc.).
- **Implementation**: Implemented as asynchronous tasks in FastAPI. Each active agent in a session has a lightweight actor/task that listens to the `EventBus` for new messages, determines if the agent should speak, and yields actions.

### Docendo Memory
- **Role**: Handles the transition of conversation data into vector embeddings and knowledge graphs.
- **Implementation**: Subscribes to the `EventBus` asynchronously. When a session ends, or during quiet periods, it batches recent dialogue, calls the embedding API, and writes to `pgvector` via the Repository.

### Voice Runtime
- **Role**: Bridges WebRTC/WebSockets with the OpenAI Realtime API.
- **Implementation**: Maintains a persistent WebSocket connection to OpenAI. It multiplexes incoming user audio to OpenAI, and demultiplexes AI audio streams back to the Next.js frontend via a local WebSocket or WebRTC data channel.

### Evaluation Runtime
- **Role**: The silent observer assessing the user's conceptual mastery.
- **Implementation**: Runs as a background worker. It periodically samples the session transcript, evaluates it against the "Learning Objective" rubric, and updates the user's `trust` and `mastery` scores in the database.

### Analytics Runtime
- **Role**: Generates the post-session "Cognitive Dashboard" reports.
- **Implementation**: Triggered by a `session_ended` event. Runs on a Celery/ARQ worker to avoid blocking the main API. It aggregates data, summarizes the dialogue, and prepares the next session's starting context.

---

## 4. Execution Lifecycles

### Request Lifecycle (Standard HTTP)
1. **Client** makes a REST call (e.g., `POST /api/v1/sessions`).
2. **Middleware** extracts the JWT, verifies it via Supabase Auth, and attaches the `User` object to the request state.
3. **Controller** validates the payload using Pydantic.
4. **Service Layer** initializes the session, generating a unique `session_id`.
5. **Repository** persists the initial session state to PostgreSQL.
6. **Controller** returns the `session_id` and WebSocket connection details to the client.

### Realtime Lifecycle (Classroom Session)
1. **Client** connects via WebSocket to `wss://core.docendo.com/ws/{session_id}`.
2. **FastAPI Connection Manager** authenticates the socket and registers it to the session's broadcast group.
3. **Voice Runtime** initiates a parallel connection to the OpenAI Realtime API for this session.
4. User speaks → Audio chunks sent via WS → FastAPI routes to OpenAI.
5. OpenAI streams back text & audio → FastAPI broadcasts to the Client WS.
6. **Event Bus** simultaneously captures the text transcript and fires `transcript_updated` events.

### Agent Lifecycle
1. **Initialization**: When a session starts, the **Docendo Agent Runtime** fetches the agent personas (prompts, base knowledge) from the DB.
2. **Observation**: Agents idle and "listen" to the `EventBus` for `transcript_updated` events.
3. **Deliberation**: If an agent's internal logic dictates they should intervene (e.g., Socrates detects a logical fallacy), the runtime places a request into the LLM queue.
4. **Action**: The LLM generates a response, which is sent to the Voice Runtime for TTS synthesis and broadcasted to the classroom.

### Memory Lifecycle
1. **Short-Term (Working) Memory**: Handled entirely in-memory (Redis) during the active session. This maintains the immediate context window.
2. **Consolidation**: Upon receiving a `session_ended` event, the **Docendo Memory** triggers a background job.
3. **Long-Term Storage**: The background job chunks the transcript, generates embeddings, and stores them in Supabase `pgvector` linked to the user's profile and the specific concepts discussed.

### Event Lifecycle
1. **Producer**: Any system (e.g., Docendo Agent Runtime) publishes to Redis: `redis.publish("classroom:123", event_payload)`.
2. **Bus**: Redis acts as the high-throughput message broker.
3. **Consumers**: Runtimes and Background Workers (listening on specific channels) consume the event, process it independently, and update the database if necessary.

---

## 5. MVP vs. Production Implementations

To ensure Docendo can be built in a 7-day hackathon while remaining future-proof, we strictly separate the MVP implementation from the Production target.

| Component | MVP Implementation (7-Day Hackathon) | Production Implementation (Future) |
| :--- | :--- | :--- |
| **API Framework** | FastAPI (Monolithic structure) | FastAPI (Microservices for Voice vs Logic) |
| **Realtime Protocol** | Standard WebSockets (Socket.io/FastAPI WS) | WebRTC (LiveKit or custom mediasoup integration) |
| **Event Bus** | In-Memory Asyncio Queues (`asyncio.Queue`) | Redis Pub/Sub / Apache Kafka |
| **Background Jobs** | `FastAPI BackgroundTasks` | Celery with Redis broker |
| **Memory Sync** | Synchronous embedding at the end of the session | Asynchronous streaming graph updates during the session |
| **Database Connection**| Direct asyncpg/SQLAlchemy to Supabase | PgBouncer Connection Pooling + Read Replicas |
| **Deployment** | Render / Heroku / Vercel | Kubernetes (EKS/GKE) with auto-scaling pods |

### MVP Focus
For the MVP, we bypass complex distributed systems. **BackgroundTasks** and **In-Memory Queues** will handle event passing and memory consolidation. The entire Core Engine runs on a single FastAPI instance. This allows the team to focus entirely on the AI prompting, the OpenAI Realtime integration, and the frontend experience, rather than debugging Redis clusters.
