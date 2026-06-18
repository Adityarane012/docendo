# Project Docendo — API & Communication Specification

**Role:** Principal Backend Engineer & API Architect
**Context:** The definitive communication contract for the Living Classroom platform.

---

## 1. API Design Philosophy

The Docendo communication layer is a hybrid architecture designed for extreme low-latency voice interactions layered over durable relational data.

* **REST vs WebSocket:** REST is used exclusively for stateless CRUD operations (Authentication, fetching past Sessions, Classroom setup). WebSockets (via LiveKit and Supabase Realtime) are used for stateful, low-latency in-session communication (Agent speech events, Trust/Comprehension meter updates).
* **Event-Driven AI:** Agents do not call each other's APIs synchronously. They use an event-driven "Blackboard" (Redis Pub/Sub). This decouples agent logic and prevents cascading timeouts.
* **Idempotency:** All mutation endpoints (e.g., `POST /api/v1/sessions`) require idempotency keys to prevent duplicate session creation during network drops.

---

## 2. High-Level Communication Diagram

```mermaid
graph TD
    Client[Next.js Client]
    REST_API[Next.js API Routes]
    LiveKit[LiveKit WebRTC Gateway]
    Supa_Realtime[Supabase Realtime]
    AI_Router[Edge Mutex Router]
    Eval_Engine[Evaluator Agent]
    Redis[(Redis Pub/Sub)]
    DB[(Supabase PostgreSQL)]

    Client -- REST (JSON) --> REST_API
    REST_API -- SQL --> DB
    Client -- WebRTC / Audio --> LiveKit
    LiveKit -- Audio Stream --> AI_Router
    AI_Router -- Pub/Sub --> Redis
    AI_Router -- Audio/Events --> Client
    Redis -- Async Events --> Eval_Engine
    Eval_Engine -- SQL Update --> DB
    DB -- Realtime Broadcast --> Supa_Realtime
    Supa_Realtime -- JSON State Sync --> Client
```

---

## 3. Service Boundaries

* **Classroom Service (REST):** Manages curriculum configuration and topics.
* **Session Service (REST):** Orchestrates the lifecycle of a specific student instance.
* **Realtime Gateway (WebRTC/WS):** LiveKit. Routes mic audio to the AI backend and TTS back to the client.
* **Agent Orchestrator (WebSocket):** Custom Next.js Edge function acting as the Mutex "Turn Router."
* **Evaluation Service (Async Worker):** Consumes chunks of the transcript to grade the human.

---

## 4. REST API Specification

### Authentication (Handled by Supabase Auth)
* `POST /api/v1/auth/login`
* `POST /api/v1/auth/logout`

### Classrooms
**Create Classroom**
* **URL:** `/api/v1/classrooms`
* **Method:** `POST`
* **Auth:** Bearer Token (Teacher/Admin)
* **Body:** `{"topic": "Recursion", "difficulty": 5, "allowed_agents": ["soren", "maya"]}`
* **Response (201):** `{"id": "uuid", "topic": "Recursion"}`

### Sessions
**Start Session**
* **URL:** `/api/v1/sessions`
* **Method:** `POST`
* **Auth:** Bearer Token (Student)
* **Body:** `{"classroom_id": "uuid"}`
* **Response (201):** `{"session_id": "uuid", "livekit_token": "eyJhbGci..."}`
* **Purpose:** Initializes the database row and generates the secure WebRTC ticket.

### Analytics
**Retrieve Learning Gains**
* **URL:** `/api/v1/analytics/users/{id}/gains`
* **Method:** `GET`
* **Response (200):** `{"mastery_score": 0.85, "misconceptions_cleared": 4}`

---

## 5. WebSocket Specification (Supabase Realtime & Socket.io)

### Client <- Server (State Sync)
* **Event:** `agent_state_updated`
* **Direction:** Server -> Client
* **Payload:** `{"agent_id": "maya", "trust": 0.6, "comprehension": 0.4}`
* **Trigger:** The background Evaluator Agent updates the PostgreSQL DB; Supabase Realtime broadcasts the row change.

### Client -> Server (Intent)
* **Event:** `client_interrupt`
* **Direction:** Client -> Server
* **Payload:** `{"timestamp": "2026-06-18T12:00:00Z"}`
* **Trigger:** Client-side Voice Activity Detection (VAD) detects human speech while an agent is talking.

---

## 6. Realtime Voice Protocol

**Architecture:** WebRTC via LiveKit.
* **Turn Taking:** The AI Mutex Router enforces strict half-duplex rules. If the human is speaking, the `MIC_LOCK` is `human`. 
* **Interruptions:** When the human interrupts, LiveKit immediately fires a `track_muted` event to the AI stream, instantly halting TTS. The Router logs `<User Interrupted>` in the transcript context.
* **AI Collisions:** AI agents *cannot* interrupt each other unless hardcoded (e.g., Soren explicitly yelling at Maya). The Mutex lock ensures only one agent receives a generation prompt at a time.

---

## 7. Agent-to-Agent Communication

**Decision:** Redis Pub/Sub (Blackboard Architecture).
* *Why:* Direct agent-to-agent REST calls cause blocking delays. A Blackboard allows the Mutex Router to broadcast a single event, and all agents update their internal context simultaneously.

**Message Schema (Blackboard):**
```json
{
  "event_type": "HumanSpeechCompleted",
  "transcript": "So I think gravity is just magnetism.",
  "speaker": "human"
}
```

---

## 8. AI Tool Calling

Agents have extremely limited tool access to preserve latency.
**Tool:** `QueryKnowledgeGraph`
* **Input:** `{"concept": "Gravity"}`
* **Output:** `{"definition": "Curvature of spacetime", "common_misconception": "Magnetism"}`
* **Latency:** Must resolve in < 150ms. Evaluated against cached Upstash memory before hitting pgvector.

---

## 9. Authentication & Authorization

* **Protocol:** JWT issued by Supabase Auth.
* **RBAC:** 
  * `student`: Can `POST /sessions` and `GET` their own transcripts.
  * `teacher`: Can `POST /classrooms` and `GET` aggregated analytics.
  * `service_role`: The backend Edge API uses this to bypass Row Level Security (RLS) when injecting AI evaluation scores.

---

## 10. Error Handling

Standardized RFC 7807 Problem Details.
```json
{
  "type": "https://api.docendo.edu/errors/mutex-locked",
  "title": "Agent Collision",
  "status": 409,
  "detail": "Cannot force Soren to speak; Maya currently holds the microphone lock.",
  "instance": "/api/v1/agents/soren/speak"
}
```
* **Recovery:** Client ignores 409s during voice chat and defers to the Router's state.

---

## 11. OpenAPI Specification (Sample snippet)

```yaml
openapi: 3.1.0
info:
  title: Docendo Living Classroom API
  version: 1.0.0
paths:
  /sessions:
    post:
      summary: Start a new classroom session
      responses:
        '201':
          description: Session created, returns LiveKit token
```

---

## 12. Data Contracts (JSON Schema)

**Evaluation Report Schema:**
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "c_delta": { "type": "number", "minimum": -1, "maximum": 1 },
    "t_delta": { "type": "number", "minimum": -1, "maximum": 1 },
    "human_logic_score": { "type": "integer", "minimum": 0, "maximum": 100 }
  },
  "required": ["c_delta", "t_delta", "human_logic_score"]
}
```

---

## 13. Event Flow Diagram (Important Flows)

### Flow: Conversation & Memory Update
```mermaid
sequenceDiagram
    participant H as Human
    participant VAD as Client VAD
    participant R as Mutex Router
    participant M as Maya (LLM)
    participant E as Evaluator
    participant DB as Postgres

    H->>VAD: Speaks
    VAD->>R: Audio Stream -> Silence Detected
    R->>M: Mutex Lock Granted (Prompt: Respond to Human)
    M-->>R: TTS Audio Stream
    R-->>H: Audio Playback
    R->>E: Send Turn Transcript (Async)
    E->>DB: Calculate & Update Maya Comprehension (C_i)
    DB-->>H: Realtime Sync (Meters Update visually)
```

---

## 14. AI Request Lifecycle

1. **Intent Parsing:** Router detects silence.
2. **Context Retrieval:** Fetch last 10 lines from Redis.
3. **Agent Orchestration:** Router calculates "urgency" for Soren, Maya, and Leo. Maya wins.
4. **Reasoning & Generation:** Maya's LLM is invoked.
5. **TTS Synthesis:** Streamed back to client.
6. **Reflection:** Evaluator grades the human asynchronously.

---

## 15. Realtime Synchronization

* **Optimistic Updates:** The client UI does *not* optimistically update Trust meters. It relies entirely on Supabase Realtime as the source of truth to prevent visual desync.
* **Offline Handling:** If the WebRTC socket drops, the session pauses. Audio is not buffered locally to prevent cheating.

---

## 16. Performance Expectations

* **REST Latency:** < 50ms (Edge cached).
* **Voice Latency (Glass-to-Glass):** < 500ms using OpenAI Realtime API.
* **Agent Context Retrieval:** < 10ms (from Upstash Redis).
* **10,000 Users Scalability:** LiveKit Cloud scales horizontally automatically. The main bottleneck will be OpenAI API rate limits and token quotas, requiring tiered API key rotations.

---

## 17. Security Mitigations

* **Prompt Injection:** Agents do not read raw user text as system commands. All user audio transcribed is firmly encapsulated in `role: "user"`.
* **Token Theft:** LiveKit tokens are short-lived (1 hour) and cryptographically tied to the `session_id`.
* **Rate Abuse:** Redis sliding-window rate limit on `/api/v1/sessions` to prevent users from spawning thousands of phantom classrooms.

---

## 18. API Versioning Strategy

All endpoints use URI versioning (`/api/v1/...`). 
Breaking changes to AI structured outputs (e.g., changing how the Evaluator JSON returns data) will require a `v2` migration to prevent DB parser failures.

---

## 19. Testing Strategy

* **Hackathon Priority:** Integration testing the "Golden Path" (User joins -> Speaks -> Agent responds -> DB updates).
* **Voice Testing:** Mocking LiveKit WebRTC streams using pre-recorded `.wav` files injected into the CI pipeline.
* **AI Simulation:** Using a secondary "Phantom Student" LLM to talk to the Classroom autonomously for 100 turns to test for infinite loops or memory crashes.

---

## 20. MVP vs Production

**Hackathon MVP:**
* REST: `/sessions`, `/classrooms`
* WebRTC: LiveKit Voice.
* Async: Evaluator updating Supabase.

**Cut for MVP:**
* Neo4j Knowledge Graph API.
* Complex Team Analytics `/api/v1/analytics/cohorts`.
* A/B Testing APIs.

---

## Final Recommendation

This API specification creates a clean boundary between the **slow, durable world** (REST + PostgreSQL) and the **fast, ephemeral world** (WebRTC + Redis Blackboard). 

By strictly segregating the Agent Mutex Router from the Background Evaluator, we ensure the voice conversation never blocks while waiting for complex grading logic to compute. This dual-track asynchronous architecture is the only way to achieve true "Living Classroom" immersion within a 7-day build cycle.
