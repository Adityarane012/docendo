# Project Docendo — Living Classroom: Technical Architecture

## 1. High-Level System Overview

The **Living Classroom** is a real-time, voice-first learning environment where a human student assumes the role of "teacher" to synthetic AI classmates. 

* **User Journey:** The student authenticates, selects a learning topic, and enters a virtual 3D/2D spatial audio room. Three persistent AI peers (Soren, Maya, Leo) are present. The student initiates a conversation. The AI peers react, interrupt, ask questions, or challenge the student based on their unique cognitive profiles. The session ends, and the student receives a pedagogical evaluation.
* **Information Flow:** User speaks into the microphone; the browser transcribes it locally using the **Web Speech API**. The transcript is sent via WebSockets to a FastAPI backend. The backend Turn-Taking Router manages "who holds the floor" and routes the text to **Groq (Llama-3)**. Groq generates the agent's response text, which is sent back to the browser. The browser uses **SpeechSynthesis** to speak the response aloud using distinct OS voices.
* **AI Reasoning:** Happens concurrently on the backend via Groq. When a student finishes speaking, the Turn-Taking Router determines which agent should respond.
* **Memory:** Ephemeral conversation state is held in-memory/Redis. Persistent state (Agent Trust and Comprehension) is synced to a PostgreSQL database.
* **Orchestration:** Managed by a Multi-Agent Learning Engine and Turn-Taking Router that prevent multiple agents from speaking simultaneously unless a simulated "interruption" is desired.

---

## 2. System Architecture Diagram

```mermaid
graph TD
    subgraph Client [Frontend - Next.js]
        UI[Minimalist UI / Spatial Audio]
        WS_Client[WebSocket Client]
        WebSpeech[Web Speech API STT/TTS]
    end

    subgraph API [Backend Services]
        FastAPIRouter[FastAPI Turn-Taking Router]
        Auth[Supabase Auth]
    end

    subgraph AI_Core [AI Orchestrator & Agents]
        Agent_A[Soren: The Skeptic]
        Agent_B[Maya: The Naive]
        Agent_C[Leo: The Confused]
        Eval[Background Evaluator Agent]
    end

    subgraph Realtime [LLM Layer]
        Groq[Groq API / Llama-3]
    end

    subgraph Persistence [Data Layer]
        CognitiveRegistry[Multi-Agent Learning Engine]
        DB[(PostgreSQL - Drizzle ORM)]
        Cache[(Redis - Upstash)]
    end

    UI <--> WS_Client
    UI <--> WebSpeech
    WS_Client <--> FastAPIRouter
    FastAPIRouter <--> Groq
    Groq <--> AI_Core
    FastAPIRouter <--> CognitiveRegistry
    CognitiveRegistry <--> DB
    CognitiveRegistry <--> Cache
    Eval --> DB
```

---

## 3. Core Components

### Frontend (Next.js 15)
* **Purpose:** Render the virtual classroom, manage the microphone/speakers, and handle spatial audio.
* **Responsibilities:** WebRTC connection management, UI state for agent Trust/Comprehension meters.

### Turn-Taking & Interruption Router (FastAPI Backend)
* **Purpose:** The "traffic cop" of the classroom.
* **Responsibilities:** Receives transcribed text from the client. Analyzes conversational pauses. If the student stops speaking, determines which AI agent's prompt context requires a response and calls Groq.

### Multi-Agent Learning Engine
* **Purpose:** State manager for agent minds.
* **Responsibilities:** Calculates and updates $C_i$ (Comprehension) and $T_i$ (Trust) equations based on the Evaluator's real-time transcript analysis.

### Background Evaluator Agent
* **Purpose:** Pedagogical assessment.
* **Responsibilities:** Silently consumes the transcript, scoring the human student on clarity, logic, and patience.

### Persistence Layer
* **Purpose:** Long-term memory.
* **Responsibilities:** Store User profiles, Classroom configurations, and Agent relationships so Maya remembers a student's patience from yesterday.

---

## 4. Multi-Agent Architecture

The MVP utilizes a **Heterogeneous Peer Network**.

* **Student Agents (Soren, Maya, Leo):** Run on distinct system prompts defining their cognitive baseline and misconceptions. They respond to the human.
* **Evaluator Agent:** Runs asynchronously on transcript chunks. Does not speak. Outputs JSON to the Multi-Agent Learning Engine.
* **Coordination:** Agents do not speak directly to each other's LLM contexts; they all subscribe to the master transcript. The Turn-Taking router injects specific prompts (e.g., `[System: Maya, the human just spoke. Do you agree?]`) to trigger responses.
* **Hallucination Mitigation:** Grounded by a shared "Truth Rubric" vector graph for the current topic. The Evaluator uses this rubric to measure deviation.

---

## 5. Agent State Machine

```mermaid
stateDiagram-v2
    [*] --> Spawn
    Spawn --> Initialize_Personality: Load baseline Trust/Comprehension
    Initialize_Personality --> Idle_Listening
    Idle_Listening --> Processing_Utterance: User speaks
    Processing_Utterance --> Cognitive_Update: Evaluator scores logic
    Cognitive_Update --> State_Transition: C_i and T_i update
    State_Transition --> Generating_Response: If router selects this agent
    Generating_Response --> Speaking
    Speaking --> Idle_Listening: Turn ends
    Speaking --> Interrupted: User interrupts
    Interrupted --> Idle_Listening
    Idle_Listening --> Persist: Session Ends
    Persist --> [*]
```

---

## 6. Memory Architecture

* **Short-term (Working) Memory:** The current WebSocket session's rolling transcript (last 20-30 turns), held in Redis.
* **Semantic/Knowledge Memory:** The curriculum Rubric, stored in pgvector.
* **Personality State (Multi-Agent Learning Engine):** Scalar values for Trust ($T_i$) and Comprehension ($C_i$), stored in standard Postgres columns. Updated every few turns.

---

## 7. Data Models (PostgreSQL + Drizzle)

```json
// Example: AgentState Schema
{
  "id": "uuid",
  "session_id": "uuid",
  "agent_id": "soren_01",
  "human_user_id": "user_123",
  "current_trust_score": 0.45,
  "current_comprehension": 0.82,
  "misconception_cleared": false,
  "updated_at": "timestamp"
}

// Example: Session Schema
{
  "id": "uuid",
  "topic": "French Revolution",
  "evaluator_final_score": 88,
  "transcript_url": "s3://bucket/transcript_123.json"
}
```

---

## 8. AI Pipeline

1. **Input:** User speaks -> Client `SpeechRecognition` transcribes audio to text locally.
2. **Realtime:** Client sends text chunk to FastAPI via WebSocket.
3. **Turn Coordination:** FastAPI Router detects end of utterance. Evaluates which agent has the highest "impulse to speak".
4. **Agent Generation:** Soren's context is sent to **Groq (Llama-3)**. 
5. **Output:** Groq streams text -> FastAPI -> Client. Client uses `SpeechSynthesis` to speak it using Soren's unique OS voice.
6. **Background Evaluation:** Evaluator processes the turn -> Updates Multi-Agent Learning Engine -> DB.

---

## 9. Realtime Architecture

* **Protocol:** Standard WebSockets between Next.js Client and FastAPI Backend. 
* **Latency Optimizations:** By doing STT/TTS on the client side via the browser API, we eliminate the need to stream heavy binary audio to the server. Groq handles text generation at 800+ tokens/sec, resulting in near-instant conversational flow.
* **Interruptions:** Client `SpeechRecognition` detects user speaking while agent is talking -> Halts `SpeechSynthesis` -> Sends interrupt event to FastAPI.

---

## 10. Tech Stack

* **Frontend:** Next.js 15 (App Router), TailwindCSS, Framer Motion (for agent visualizers). *Why: Fast iteration, unified full-stack.*
* **Backend / API:** FastAPI (Python). *Why: Handles stateful WebSockets without serverless timeouts.*
* **Realtime Audio:** Web Speech API (Client-side). *Why: 100% free, zero backend bandwidth, supports multi-agent voices easily.*
* **AI Provider:** Groq (Llama-3). *Why: Free tier, ultra-low latency text inference.*
* **Database:** Supabase (PostgreSQL). *Why: Built-in auth, realtime subscriptions, pgvector.*
* **ORM:** Drizzle. *Why: Typesafe, lightweight.*
* **State/Cache:** Upstash Redis. *Why: Fast ephemeral transcript storage.*

---

## 11. Scalability

* **100 Users:** Next.js Vercel serverless + single Supabase instance.
* **1,000 Users:** Offload WebSocket management entirely to LiveKit Cloud. Edge functions for Turn-Taking logic.
* **10,000 Users:** Dedicated Go/Rust WebSocket router for the Multi-Agent Learning Engine to prevent DB bottlenecking on Trust/Comprehension updates. Transition from Redis to Kafka for transcript event streams.

---

## 12. Security

* **Auth:** Clerk/Supabase.
* **Prompt Injection Protection:** Agents run in isolated system prompt wrappers. User input is strictly treated as conversational text. Evaluator agent explicitly checks for "ignore previous instructions" heuristics.
* **PII:** Audio streams are ephemeral. Transcripts are anonymized before persistent storage.

---

## 13. Deployment

* **Frontend / Serverless:** Vercel (CI/CD integrated with GitHub).
* **Database:** Supabase Cloud.
* **Realtime Infrastructure:** LiveKit Cloud.
* **Logging/Monitoring:** Sentry (Error tracking), PostHog (Analytics and user session replays).

---

## 14. Folder Structure

```text
/docendo-app
├── /docs                 # Architecture, PS, Context
├── /src
│   ├── /app              # Next.js App Router (Pages, Layouts, API routes)
│   │   ├── /api
│   │   │   ├── /realtime # WebSocket proxy logic
│   │   │   └── /eval     # Async Evaluator webhooks
│   │   ├── /classroom    # UI for the virtual room
│   ├── /components       # React components (Agent Avatars, Meters)
│   ├── /lib
│   │   ├── /agents       # Prompts and traits for Soren, Maya, Leo
│   │   ├── /audio        # WebRTC/LiveKit client utilities
│   │   ├── /db           # Drizzle schema and queries
│   │   └── /orchestrator # Turn-taking and C_i / T_i math logic
├── /public               # Static assets
├── drizzle.config.ts
├── tailwind.config.ts
└── package.json
```

---

## 15. API Design

* `POST /api/session/start`: Initializes a room, returns LiveKit token.
* `POST /api/eval/turn`: Background Evaluator webhook. Accepts `{ transcript_chunk }`, returns `{ c_delta, t_delta }`.
* **WebSocket Events (Client <-> Router):**
  * `client.audio.chunk`: Streaming microphone bytes.
  * `client.turn.interrupt`: User interrupted.
  * `server.agent.speaking`: { agent_id: 'soren' } (triggers UI glow).
  * `server.state.update`: { soren_trust: 0.5 } (updates UI meters).

---

## 16. Sequence Diagrams

```mermaid
sequenceDiagram
    participant S as Student
    participant UI as Client UI
    participant R as Turn Router
    participant O as OpenAI Realtime
    participant E as Evaluator
    participant DB as Postgres

    S->>UI: Speaks: "So, gravity is..."
    UI->>R: Audio Stream
    R->>O: Audio Stream
    O-->>R: Transcript + Intent
    R-->>UI: Agent Maya interrupts (Audio)
    S->>UI: Stops speaking
    UI->>R: VAD Silence
    R->>E: Send Transcript Chunk
    E->>DB: Update Maya Comprehension + Trust
    DB-->>UI: Sync Visual Meters
```

---

## 17. Risks & Mitigations

* **Risk:** High Latency ruining conversational flow.
  * *Solution:* Bypass text-based chains; strictly use native audio-to-audio foundation models (OpenAI Realtime API).
* **Risk:** Agent Collision (Agents talking over each other).
  * *Solution:* Central Turn-Taking Router enforces a strict Mutex lock. Only one agent gets the `agent.speak` authorization at a time based on algorithmic priority (e.g., Maya's confusion threshold exceeded).
* **Risk:** Race conditions on Database updates.
  * *Solution:* Evaluator logic is decoupled and eventual-consistency based. State meters update fluidly without blocking the voice socket.

---

## 18. MVP vs Production

### Must Build in 7 Days (MVP)
* WebRTC voice pipeline with 1 human and 3 AI peers.
* Basic Turn-Taking Router (preventing collision).
* Hardcoded curriculum (e.g., 1 specific history topic).
* In-memory State updates (Meters change in UI, basic DB save on end).
* Final Evaluator PDF report.

### Should Build Later (Phase 2)
* Custom content ingestion (Teacher uploads a PDF -> auto-generates the Agent Knowledge Graph and Rubric).
* LiveKit spatial audio (3D panning so Maya sounds on the left, Soren on the right).
* LMS Integration (Canvas/LTI).

### Future Vision (Phase 3)
* Fully dynamic agent generation (100+ unique student personas).
* Multi-human classrooms (2 humans, 4 AIs).
* Advanced affective computing (Camera/Vision API integration to read human facial frustration).
