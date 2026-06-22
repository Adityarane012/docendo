# Project Docendo — API & Communication Specification

**Role:** Principal Backend Engineer & API Architect
**Context:** The definitive communication contract for the Living Classroom platform.
**Status:** ✅ MVP Implemented — all endpoints below are live in `apps/api/main.py`

---

## 1. API Design Philosophy

The Docendo communication layer is a hybrid architecture designed for extreme low-latency voice interactions layered over durable relational data.

* **REST vs WebSocket:** REST is used exclusively for stateless CRUD operations (session setup, classroom management, analytics). WebSockets are used for stateful, low-latency in-session communication (agent text responses, Trust/Comprehension meter updates).
* **Text-Only Networking:** All audio processing happens client-side via the browser's Web Speech API. The FastAPI backend only processes text payloads — eliminating binary audio streaming overhead entirely.
* **Graceful Degradation:** If Redis is unavailable, the app transparently falls back to SQL reads. If Groq is unavailable (missing key), the app falls back to "echo mode".

---

## 2. High-Level Communication Diagram

```mermaid
graph TD
    Client[Next.js Client\nVercel]
    REST_API[FastAPI REST Endpoints\n/api/v1/...]
    WS_API[FastAPI WebSocket\n/ws/classroom/{session_id}]
    Groq[Groq API\nllama-3.3-70b-versatile]
    Redis[(Redis - Upstash\nWorking Memory)]
    DB[(SQLite / Supabase PostgreSQL)]

    Client -- REST JSON --> REST_API
    Client -- WebSocket Text --> WS_API
    REST_API -- SQLAlchemy --> DB
    WS_API -- Groq inference --> Groq
    WS_API -- transcript push/read --> Redis
    WS_API -- SQL reads/writes --> DB
    WS_API -- BackgroundTask --> Evaluator[Evaluator Agent\nllama-3.1-8b-instant]
    Evaluator -- DB update --> DB
    Evaluator -- WebSocket system event --> Client
```

---

## 3. Service Boundaries

* **REST Endpoints:** Session lifecycle, classroom management, analytics aggregation.
* **WebSocket Gateway:** `/ws/classroom/{session_id}` — the main classroom voice socket, handles all real-time text routing to Groq and back.
* **Background Evaluator:** Async task invoked every 3 human turns; grades transcript; updates DB; broadcasts state event.
* **RAG Layer:** `loops/optimizer.py` — provides knowledge-grounded context from `concepts` table on every turn.

---

## 4. REST API Specification

Base URL: `http://localhost:8000` (dev) / `https://docendo-api.onrender.com` (prod)

### Health Check
```
GET /health
Response 200: {"status": "ok", "service": "Docendo API"}
```

### Classrooms

**Create Classroom**
* `POST /api/v1/classrooms`
* **Body:** `{"topic": "Recursion", "difficulty": "intermediate", "config": {}}`
* **Response 201:** `{"id": "uuid", "topic": "Recursion", "difficulty": "intermediate", "config": {}}`

**List Classrooms**
* `GET /api/v1/classrooms`
* **Response 200:** Array of classroom objects.

### Sessions

**Create Session**
* `POST /api/v1/sessions`
* **Body:** `{"classroom_id": "uuid", "email": "student@docendo.edu"}`
* **Response 201:** `{"id": "uuid", "user_id": "uuid", "classroom_id": "uuid", "status": "active"}`
* **Behaviour:** Resolves or creates the user by email. Seeds `agent_states` for Soren (Trust 60, Comp 85), Maya (Trust 80, Comp 50), Leo (Trust 40, Comp 30).

**List Sessions**
* `GET /api/v1/sessions?email={email}`
* **Response 200:** Array of session objects, most-recent first.

**Get Session State**
* `GET /api/v1/sessions/{session_id}/state`
* **Response 200:**
```json
{
  "session_id": "uuid",
  "status": "active",
  "agent_states": [
    {"agent_id": "soren", "current_trust_ti": 60.0, "current_comprehension_ci": 85.0},
    {"agent_id": "maya",  "current_trust_ti": 80.0, "current_comprehension_ci": 50.0},
    {"agent_id": "leo",   "current_trust_ti": 40.0, "current_comprehension_ci": 30.0}
  ]
}
```
* **Purpose:** Hydrate the UI meters before the WebSocket connects.

### Analytics

**Get User Learning Gains**
* `GET /api/v1/analytics/users/{user_id}/gains`
* **Response 200:**
```json
{
  "user_id": "uuid",
  "mastery_score": 85.0,
  "misconceptions_cleared": 4
}
```
* **Computation:** `mastery_score` = average of Soren's `current_comprehension_ci` across all user sessions. `misconceptions_cleared` = count of evaluator events with positive `trust_delta`.

---

## 5. WebSocket Specification

**Endpoint:** `ws://host/ws/classroom/{session_id}?email={email}`

### Client → Server (User Speech)
```json
{"content": "So I think gravity is just magnetism..."}
```

### Server → Client (Agent Response)
```json
{
  "agent": "Soren",
  "content": "That's an interesting claim. What specific evidence links gravitational attraction to magnetic poles?",
  "type": "message",
  "trust_delta": -2,
  "comprehension_delta": 1
}
```

### Server → Client (System / Evaluator State Update)
```json
{
  "agent": "Soren",
  "content": "Evaluator updated metrics: Trust (-3%), Comprehension (+5%), Frustration: 0.42, Patience: 0.65",
  "type": "system",
  "trust_delta": -3,
  "comprehension_delta": 5,
  "frustration": 0.42,
  "patience": 0.65,
  "assertiveness": 0.55
}
```
* **Trigger:** Background evaluator fires every 3 human turns.
* **UI action:** Update Trust/Comprehension progress bars and personality indicator.

### Server → Client (Connection Confirmation)
```json
{
  "agent": "System",
  "content": "Connected to Docendo Session: {session_id}",
  "type": "system"
}
```

---

## 6. Realtime Voice Protocol

**Architecture:** Web Speech API (client-side STT/TTS) + WebSockets (text transport).

* **STT:** Browser `SpeechRecognition` API converts user microphone input to text entirely client-side. Zero server bandwidth for audio.
* **TTS:** Browser `SpeechSynthesis` API speaks agent responses using distinct OS voices: one per agent (Soren, Maya, Leo).
* **Turn Taking:** Half-duplex (walkie-talkie). While an agent is speaking (TTS active), the STT is paused. When the user speaks, TTS is halted.
* **Interruptions:** Client-side VAD detects user speech → halts `SpeechSynthesis` → sends new text payload immediately.

---

## 7. Agent-to-Agent Communication

**Decision for MVP:** No direct agent-to-agent communication. All agents subscribe to the same session transcript via the FastAPI WebSocket. Turn routing is deterministic (Soren always responds in MVP).

**Future (Phase 2):** Redis Pub/Sub Blackboard. The Turn Router publishes a single `HumanSpeechCompleted` event; all agents update their internal urgency scores; the router grants the floor to the highest-urgency agent.

**Message Schema (Future Blackboard):**
```json
{
  "event_type": "HumanSpeechCompleted",
  "transcript": "So I think gravity is just magnetism.",
  "speaker": "human"
}
```

---

## 8. AI Tool Calling

**MVP:** No LLM function calling. The LLM returns structured JSON via `response_format: {"type": "json_object"}` instead:
```json
{
  "response": "That's a bold claim. What law of physics makes magnetism act at cosmic distances?",
  "trust_delta": -2,
  "comprehension_delta": 1
}
```

**Future (Phase 2):** `QueryKnowledgeGraph` tool calling via Groq's function calling API.
* **Input:** `{"concept": "Gravity"}`
* **Output:** `{"definition": "Curvature of spacetime", "common_misconception": "Magnetism"}`

---

## 9. Authentication & Authorization

* **MVP:** Email-based user resolution. Users are resolved/created by email address when connecting to the WebSocket or creating a session. No JWT enforcement in MVP.
* **Production (Phase 2):**
  * JWT issued by Supabase Auth.
  * `student` role: Can `POST /sessions` and `GET` their own sessions.
  * `teacher` role: Can `POST /classrooms` and `GET` aggregated analytics.
  * `service_role`: FastAPI backend uses this key (`SUPABASE_SERVICE_ROLE_KEY`) to bypass RLS when writing AI evaluation data.

---

## 10. Error Handling

Standardized RFC 7807 Problem Details for REST endpoints:
```json
{
  "detail": "Classroom not found"
}
```
FastAPI default 404/422 validation errors are used for MVP. Upgrading to RFC 7807 format is a Phase 2 hardening task.

WebSocket error handling: If Groq returns an error, the backend falls back to "echo mode" (returns the user's own message as Soren's response) and logs the error to stdout.

---

## 11. WebSocket Message Type Reference

| `type` | Direction | Purpose |
|---|---|---|
| `message` | Server → Client | Agent text response after user input |
| `system` | Server → Client | Evaluator state update (meters) or connection events |

---

## 12. Data Contracts (JSON Schema)

**Evaluation Report Schema (internal, from Groq):**
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "trust_delta":         {"type": "integer", "minimum": -10, "maximum": 10},
    "comprehension_delta": {"type": "integer", "minimum": -10, "maximum": 10},
    "repetitiveness":      {"type": "integer", "enum": [0, 1, 2]},
    "logic_errors":        {"type": "integer", "enum": [0, 1, 2]},
    "vagueness":           {"type": "integer", "enum": [0, 1, 2]}
  },
  "required": ["trust_delta", "comprehension_delta", "repetitiveness", "logic_errors", "vagueness"]
}
```

**Agent Response Schema (WebSocket, from Groq):**
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "response":             {"type": "string"},
    "trust_delta":          {"type": "integer", "minimum": -5, "maximum": 5},
    "comprehension_delta":  {"type": "integer", "minimum": -5, "maximum": 5}
  },
  "required": ["response", "trust_delta", "comprehension_delta"]
}
```

---

## 13. Event Flow Diagram

### Flow: Conversation & State Update
```mermaid
sequenceDiagram
    participant H as Human (Browser)
    participant WS as FastAPI WebSocket
    participant R as Redis
    participant G as Groq API
    participant E as Background Evaluator
    participant DB as PostgreSQL/SQLite

    H->>WS: {"content": "Gravity is..."}
    WS->>R: RPUSH + LTRIM (20 turns)
    WS->>DB: INSERT conversation_event (speech_human)
    WS->>G: RAG context + Soren prompt + history
    G-->>WS: {"response": "...", "trust_delta": -2}
    WS-->>H: {"agent": "Soren", "content": "...", "type": "message"}
    Note over WS: Every 3 human turns:
    WS->>E: BackgroundTask.add_task(run_evaluator)
    E->>G: Evaluate transcript (8b-instant)
    G-->>E: {"trust_delta": -3, "frustration": 2...}
    E->>DB: UPDATE agent_states (Soren)
    E-->>H: {"type": "system", "trust_delta": -3, "frustration": 0.42...}
```

---

## 14. AI Request Lifecycle

1. **Input:** User speech text arrives as WebSocket JSON payload.
2. **Redis Push:** Turn appended to rolling 20-turn transcript.
3. **Context Retrieval:** Redis transcript read (or SQL fallback) for Groq message history.
4. **RAG:** `retrieve_rag_context()` fetches top-3 relevant concepts + prerequisites.
5. **Personality Load:** Soren's `frustration`, `patience`, `assertiveness`, `trust`, `comprehension` loaded from DB.
6. **Prompt Assembly:** System prompt + RAG section + Personality Directives assembled.
7. **Groq Generation:** `llama-3.3-70b-versatile` returns structured JSON.
8. **Response Dispatch:** Parsed and sent to client over WebSocket.
9. **Background Evaluation:** Every 3 turns, evaluator grades quality and updates Emotion Engine.

---

## 15. Performance Expectations

* **REST Latency:** < 100ms (local Render.com instance).
* **Voice Latency (Glass-to-Glass):** < 700ms using Groq (800 t/s) + Web Speech API local STT/TTS.
* **Agent Context Retrieval:** < 5ms (from Upstash Redis).
* **Evaluator Run Time:** ~1-2 seconds (background, non-blocking to voice flow).

---

## 16. Security Mitigations

* **Prompt Injection:** All user speech text is strictly passed as `role: "user"` in the Groq messages array. The system prompt is built server-side only, never from user input.
* **API Key Security:** `GROQ_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are backend-only. Never exposed to the Next.js client bundle. Stored as environment variables, never committed to Git.
* **CORS:** Restricted to specific frontend origin(s) in production via `ALLOWED_ORIGINS` env var.

---

## 17. API Versioning Strategy

All REST endpoints use URI versioning (`/api/v1/...`). The WebSocket endpoint is unversioned in MVP. Breaking schema changes will require a `v2` migration.

---

## 18. Testing Strategy

* **Hackathon Priority:** Integration testing the "Golden Path" (User joins → Speaks → Soren responds → DB updates → UI meters change).
* **Health Check:** `GET /health` confirms the service is running.
* **FastAPI Docs:** Auto-generated Swagger UI at `http://localhost:8000/docs` allows manual endpoint testing.
* **WebSocket Testing:** Use Postman WebSocket client or the in-app UI.
* **DB State Inspection:** `apps/api/check_db_results.py` script for inspecting the fallback SQLite DB.

---

## 19. MVP vs Production

**Hackathon MVP (Live):**
* REST: `/health`, `/api/v1/classrooms` (GET, POST), `/api/v1/sessions` (GET, POST), `/api/v1/sessions/{id}/state`, `/api/v1/analytics/users/{id}/gains`
* WebSocket: `/ws/classroom/{session_id}` — Soren as active agent.
* Background: Evaluator fires every 3 human turns.

**Cut for MVP:**
* JWT/RLS authentication enforcement.
* Maya and Leo as active speaking agents.
* Neo4j Knowledge Graph.
* Complex cohort analytics.
* A/B testing APIs.
