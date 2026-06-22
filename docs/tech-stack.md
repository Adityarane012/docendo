# Project Docendo — Living Classroom: Technology Stack & Engineering Decisions

**Author:** Chief Technology Officer / Principal Architect
**Status:** ✅ MVP Implemented — Zero-Cost Stack

---

## 1. Technology Selection Philosophy

The architecture and technology stack for Project Docendo is governed by the following first-principles engineering philosophy:

1. **Latency is the Product:** Voice AI lives or dies by latency. Sub-500ms conversational turnarounds are mandatory. We prioritize technologies that bypass intermediate processing (STT -> LLM -> TTS) in favor of native audio-to-audio models.
2. **Aggressive Simplification for MVP:** A 7-day hackathon requires merciless scope reduction. We utilize robust, managed services to eliminate DevOps overhead, allowing the team to focus 100% on the core "Living Classroom" multi-agent experience.
3. **Pliable to Production:** We will not use "throwaway" code. While managed, the selected services (Supabase, Vercel, Render, Groq) scale comfortably to 10k+ enterprise users before architectural refactoring is required.
4. **Lightweight AI Orchestration:** Heavyweight agent frameworks (like CrewAI or AutoGen) introduce unacceptable abstractions and latency overheads. We prefer custom, deterministic state routers mapped to raw LLM APIs for absolute control over prompt injection and turn-taking.

---

## 2. Complete Technology Stack Overview

| Layer | Technology | Purpose | Why Selected |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | Next.js 15 (App Router) | UI, Routing | Unified full-stack developer experience; excellent React support. |
| **Language** | TypeScript (Strict) | Core programming | Type safety across the stack. |
| **Styling & UI** | Tailwind CSS + shadcn/ui | Component design | Rapid UI iteration without sacrificing custom aesthetic control. |
| **Realtime Audio (Client)** | Web Speech API | STT, TTS | Native browser API. 100% free, zero latency, supports multi-agent voices easily. |
| **AI Foundation** | Groq API (Llama-3) | Agent Intelligence | Blazing fast text inference (~800 t/s) with a generous free tier. |
| **Backend & Orchestrator** | FastAPI (Python) | Turn-taking & WS | Hosted on Render free tier to handle persistent WebSocket connections without serverless timeouts. |
| **Primary Database** | Supabase (PostgreSQL) | Relational data, Auth | Built-in Auth, Row Level Security (RLS), and real-time subscriptions (Free Tier). Falls back to SQLite locally. |
| **Vector DB** | Supabase (pgvector) | Semantic memory | Keeps vector data co-located with relational data to avoid network hops. |
| **Cache & Memory** | Upstash (Redis) | Ephemeral transcripts | Serverless, edge-compatible Redis for low-latency session states (Free Tier). Graceful fallback to SQL. |
| **Deployment** | Vercel (Frontend), Render (Backend) | CI/CD, Hosting | Zero-config deployment for Next.js and FastAPI on free tiers. |

---

## 3. Frontend

* **Framework:** Next.js 15 (App Router). *Why:* Server Components minimize client bundle size, critical for a heavy WebRTC application.
* **Language:** TypeScript. *Why:* Prevents runtime type errors when passing complex AI JSON schemas.
* **Styling:** Tailwind CSS. *Why:* Utility-first CSS allows immediate styling without context switching.
* **UI Components:** shadcn/ui + Radix UI. *Why:* Unstyled, accessible components we own and can heavily customize, unlike bulky libraries like Material UI.
* **Animations:** Framer Motion. *Why:* Essential for animating the Agent "Trust" and "Comprehension" visual meters smoothly in real-time.
* **State Management:** Zustand. *Why:* Boilerplate-free, un-opinionated state management. React Context is too slow for high-frequency audio state updates.
* **Data Fetching:** React Query (TanStack Query). *Why:* Handles caching and background synchronization seamlessly for dashboard/history data.

**Key Environment Variables (frontend):**
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_API_URL        # FastAPI REST base URL
NEXT_PUBLIC_WS_URL         # FastAPI WebSocket base URL
```

---

## 4. Backend

* **Runtime & Framework:** FastAPI (Python). *Why:* Next.js Serverless functions time out and cannot handle long-lived WebSockets. FastAPI is extremely fast and handles async WebSockets natively.
* **Validation:** Pydantic (Backend) / Zod (Frontend). *Why:* End-to-end type safety.
* **Authentication:** Supabase Auth. *Why:* Directly integrates with Postgres Row Level Security (RLS).
* **Hosting:** Render.com (Free Tier). *Why:* Supports long-running Docker containers for WebSockets at zero cost.

**Key Environment Variables (backend):**
```
GROQ_API_KEY               # Llama-3 inference
DATABASE_URL               # Supabase PostgreSQL URI (optional — falls back to SQLite)
SUPABASE_URL               # Supabase project URL
SUPABASE_SERVICE_ROLE_KEY  # Server-side admin key (bypasses RLS)
REDIS_URL                  # Upstash or local Redis (optional — falls back to SQL)
ALLOWED_ORIGINS            # CORS allowed origins (defaults to *)
```

---

## 5. AI Stack

* **LLM Provider:** Groq API.
  * Main agents (Soren, Maya, Leo): `llama-3.3-70b-versatile` — highest quality for believable conversation.
  * Background evaluator: `llama-3.1-8b-instant` — fast and cheap for grading tasks.
* **STT & TTS:** Web Speech API. *Why:* It's built into every modern browser natively. It costs $0, requires no backend network bandwidth for audio streaming, and easily supports multiple distinct voices for our agents.
* **Agent Orchestration:** FastAPI Text Router. *Why:* Since audio is transcribed client-side, the backend only needs to route text payloads. This drastically simplifies the architecture compared to binary audio routing.
* **Embedding Model:** `text-embedding-3-small` (planned for Phase 2 long-term memory). For MVP, the Knowledge Graph uses lightweight pgvector similarity on pre-seeded concept vectors.
* **Echo Fallback:** If `GROQ_API_KEY` is missing or invalid, the backend enters "Echo Mode" — returning the user's own message as Soren's response. This allows frontend development without a Groq key.

---

## 6. Multi-Agent Framework

**Decision:** Custom Orchestration Pattern (State Machine + Mutex).

**Rejected Alternatives:**
* *LangChain/LangGraph:* Too abstracted; introduces heavy dependencies and unpredictable latency. Hard to map cleanly to raw WebSockets.
* *CrewAI/AutoGen:* Designed for asynchronous text-based worker agents, not low-latency synchronous spatial audio classrooms.
* *OpenAI Realtime API:* Cannot run 3 agents with distinct voices and system prompts on a single WS session without unacceptable latency.
* *LiveKit:* Removed from MVP scope; re-evaluate for Phase 2 spatial audio.

**Justification:** The logic of Docendo is highly deterministic: Human speaks -> Human stops -> Router evaluates rules -> Specific Agent speaks. A simple state machine (Turn-Taking Router) handling a WebSocket connection is 10x faster and easier to debug than a generic framework.

---

## 7. Database

* **Primary Database:** PostgreSQL (via Supabase). *Why:* ACID compliant, robust, and handles relational structures (Users -> Sessions -> Agents) perfectly.
* **Local Fallback:** SQLite (`apps/api/docendo_fallback.db`) — activated automatically when `DATABASE_URL` is not set. Safe for local development.
* **Vector Database:** `pgvector` (via Supabase). *Why:* Eliminates the need to maintain a separate service like Pinecone. Allows joining standard SQL with vector similarity.
* **Cache/Session Storage:** Upstash Redis. *Why:* Serverless pricing. Used to hold the rolling 20-turn transcript in memory for instantaneous Evaluator Agent access. The application gracefully falls back to direct SQL reads if Redis is unavailable.

---

## 8. Memory Layer

1. **Conversation Memory (Short-Term):** Upstash Redis. Holds the last 20 turns of the active session transcript. Key pattern: `session:{session_id}:transcript`. Flushed to Postgres on WebSocket disconnect.
2. **Cognitive State Memory (Medium-Term):** Postgres scalar values. The `current_trust_ti` and `current_comprehension_ci` fields in the `agent_states` table update continuously. Also tracks `frustration`, `patience`, and `assertiveness` via the Parametric Emotion Engine.
3. **Knowledge Graph (Long-Term):** `pgvector` on `concepts` table. Seeded at startup via `apps/api/loops/optimizer.py → seed_default_concepts`.

---

## 9. Realtime Infrastructure

* **Core Protocol:** WebSockets (Text-only). Endpoint: `ws://host/ws/classroom/{session_id}`.
* **Audio Processing:** Completely Client-Side. The browser uses `SpeechRecognition` to turn the student's voice into text. The text is sent via WebSocket to the FastAPI server.
* **Agent Voices:** When the FastAPI server returns an agent's text response, the client uses `SpeechSynthesis` to speak it aloud, assigning a unique OS-level voice to each agent (Soren, Maya, Leo).
* **Latency Optimization:** By removing binary audio streaming over the network, bandwidth costs drop to $0 and server load is minimized.

---

## 10. DevOps

* **Deployment:** Vercel (frontend) + Render.com (backend). Both on free tiers.
* **CI/CD:** GitHub Actions. Runs Prettier, ESLint, and TypeScript type-checking on every PR.
* **Monitoring & Error Tracking:** Sentry (optional, configure via `SENTRY_DSN`). Captures unhandled promise rejections in WebSockets and React error boundaries.

---

## 11. AI Observability

* **Tool:** Helicone (optional).
* **Why:** Provides a proxy wrapper that tracks token usage, cost per session, and latency metrics without modifying core business logic. Essential post-MVP for detecting runaway agent loops.

---

## 12. Security

* **Authentication:** Supabase Auth (JWTs).
* **Authorization:** Postgres Row Level Security (RLS). *Why:* Ensures a user can only read/write transcripts from their own `user_id`. Even if the Edge API is compromised, the DB rejects unauthorized queries.
* **Prompt Injection Protection:** The Central Evaluator Agent strictly uses Groq's System Prompts, with user audio transcribed exclusively as `role: user` content. The Evaluator explicitly ignores directive language within user utterances.
* **Service Role Key:** `SUPABASE_SERVICE_ROLE_KEY` is **server-side only** and used exclusively by the FastAPI backend to write AI evaluation scores, bypassing RLS. It is never exposed to the frontend.

---

## 13. Development Tooling

* **IDE:** VS Code / Cursor (AI-assisted).
* **Package Manager:** `npm` (frontend). `pip` (backend via `requirements.txt`).
* **Formatting/Linting:** Prettier + ESLint (frontend).
* **API Testing:** Postman / Bruno. FastAPI also provides auto-generated Swagger UI at `http://localhost:8000/docs`.

---

## 14. Folder Organization

```text
/docendo
├── /apps
│   ├── /api                # FastAPI backend
│   │   ├── main.py         # API routes, WebSocket endpoint, evaluator
│   │   ├── database.py     # SQLAlchemy + Redis client setup
│   │   ├── models.py       # ORM models (Users, Sessions, AgentStates, etc.)
│   │   ├── requirements.txt
│   │   └── /loops
│   │       └── optimizer.py  # RAG context retrieval + concept seeding
│   └── /web                # Next.js 15 frontend
│       └── /src
│           ├── /app        # Next.js App Router pages
│           ├── /components # React components (Agent avatars, meters)
│           ├── /hooks      # useClassroomSocket, useWebSpeech
│           └── /lib        # Supabase client, utilities
├── /docs                   # Architecture & Tech Decisions (this folder)
├── /packages               # Shared packages (empty for MVP)
├── /supabase               # Supabase migration files
├── .env                    # Backend env vars (loaded by FastAPI)
├── .env.local              # Frontend env vars (loaded by Next.js)
└── render.yaml             # Render.com deployment config
```

---

## 15. Cost Analysis

* **Hackathon MVP (0-10 users):**
  * Vercel/Supabase/Upstash/Render: Free tiers ($0).
  * Groq API: Free tier ($0).
  * Total Cost: **$0**.
* **1,000 Active Users:**
  * Vercel Pro: $20/mo.
  * Supabase Pro: $25/mo.
  * Render/Fly.io scaling: ~$50/mo.
  * Groq API: Pay-as-you-go text tokens (Extremely cheap compared to audio tokens).

---

## 16. Scalability Roadmap

* **Stage 1 (Hackathon MVP):** Next.js + FastAPI WebSocket + Groq text inference + Web Speech API. Focus entirely on UI and Agent prompts.
* **Stage 2 (Pilot):** Add LiveKit Cloud for robust multi-region WebRTC and spatial audio (3D panning per agent). Migrate to dedicated Node.js/Go long-running server for the Turn-Taking logic if Render limits are hit.
* **Stage 3 (Startup):** Introduce long-term `pgvector` memory. Add Canvas LTI integration for teacher assignment workflow.
* **Stage 4 (Enterprise):** Self-host STT and TTS models on dedicated GPU clusters to drastically reduce variable costs at scale.

---

## 17. Alternatives Considered & Rejected

* **Remix vs Next.js:** Remix is excellent, but Next.js has a vastly larger ecosystem, better Vercel Edge support, and more community examples for AI streaming.
* **Firebase vs Supabase:** Firebase locks you into a NoSQL document model. Supabase provides raw Postgres, which is essential for complex relational joins and `pgvector`.
* **Pinecone vs pgvector:** Pinecone introduces an external network hop. `pgvector` keeps semantic data co-located with relational data.
* **AWS vs Vercel:** AWS is too slow to configure for a 7-day sprint. Vercel allows pushing code to production in seconds.
* **OpenAI Realtime API:** Cannot support 3 distinct agent voices and system prompts on a single session connection without session swapping latency. Replaced by Web Speech API + Groq.
* **LiveKit (MVP):** Adds significant infrastructure complexity. Deferred to Phase 2.

---

## 18. Best Practices & Guidelines

1. **No Client-Side API Keys:** All Groq calls MUST pass through the FastAPI backend to secure secrets. `GROQ_API_KEY` must NEVER appear in the Next.js frontend.
2. **Graceful Degradation:** If Redis is unavailable, fall back to SQL transcript reads. If Groq is unavailable (no key), fall back to echo mode.
3. **Environment Variables:** Use `.env` for backend vars (loaded by FastAPI). Use `.env.local` for frontend vars (loaded by Next.js). See `docs/architecture-analysis.md` for the full variable reference.
4. **Prompt Versioning:** Treat system prompts as code. The Soren system prompt lives in `apps/api/main.py` and is tracked via Git, not an external UI.

---

## 19. Final Recommendation Summary

The **Docendo Stack** is optimized for raw speed of execution and minimal latency. By leveraging **Next.js**, **Supabase**, and **FastAPI on Render**, we completely eliminate DevOps infrastructure overhead during the hackathon. By utilizing **Groq (Llama-3)** combined with the browser's **Web Speech API**, we achieve near-zero-cost, low-latency voice interactions while retaining strict control over the multi-agent cognitive math. This stack provides the perfect balance: it can be built in 7 days, yet possesses the architectural rigor to scale into a funded Series A enterprise application.
