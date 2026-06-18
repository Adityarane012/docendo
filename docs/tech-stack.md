# Project Docendo — Living Classroom: Technology Stack & Engineering Decisions

**Author:** Chief Technology Officer / Principal Architect
**Status:** Approved for MVP & Phase 1 Execution

---

## 1. Technology Selection Philosophy

The architecture and technology stack for Project Docendo is governed by the following first-principles engineering philosophy:

1. **Latency is the Product:** Voice AI lives or dies by latency. Sub-500ms conversational turnarounds are mandatory. We prioritize technologies that bypass intermediate processing (STT -> LLM -> TTS) in favor of native audio-to-audio models.
2. **Aggressive Simplification for MVP:** A 7-day hackathon requires merciless scope reduction. We utilize robust, managed services to eliminate DevOps overhead, allowing the team to focus 100% on the core "Living Classroom" multi-agent experience.
3. **Pliable to Production:** We will not use "throwaway" code. While managed, the selected services (Supabase, Vercel, OpenAI) scale comfortably to 10k+ enterprise users before architectural refactoring is required.
4. **Lightweight AI Orchestration:** Heavyweight agent frameworks (like CrewAI or AutoGen) introduce unacceptable abstractions and latency overheads. We prefer custom, deterministic state routers mapped to raw LLM APIs for absolute control over prompt injection and turn-taking.

---

## 2. Complete Technology Stack Overview

| Layer | Technology | Purpose | Why Selected |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | Next.js 15 (App Router) | UI, Routing | Unified full-stack developer experience; excellent React support. |
| **Language** | TypeScript (Strict) | Core programming | Type safety across the stack (tRPC/Zod integration). |
| **Styling & UI** | Tailwind CSS + shadcn/ui | Component design | Rapid UI iteration without sacrificing custom aesthetic control. |
| **Realtime Audio (Client)** | Web Speech API | STT, TTS | Native browser API. 100% free, zero latency, supports multi-agent voices easily. |
| **AI Foundation** | Groq API (Llama-3) | Agent Intelligence | Blazing fast text inference (~800 t/s) with a generous free tier. |
| **Backend & Orchestrator** | FastAPI (Python) | Turn-taking & WS | Hosted on a free tier (Render/Fly.io) to handle persistent WebSocket connections without serverless timeouts. |
| **Primary Database** | Supabase (PostgreSQL) | Relational data, Auth | Built-in Auth, Row Level Security (RLS), and real-time subscriptions (Free Tier). |
| **Vector DB** | Supabase (pgvector) | Semantic memory | Keeps vector data co-located with relational data to avoid network hops. |
| **Cache & Memory** | Upstash (Redis) | Ephemeral transcripts | Serverless, edge-compatible Redis for low-latency session states (Free Tier). |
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

---

## 4. Backend

* **Runtime & Framework:** FastAPI (Python). *Why:* Next.js Serverless functions time out and cannot handle long-lived WebSockets. FastAPI is extremely fast and handles async WebSockets natively.
* **Validation:** Pydantic (Backend) / Zod (Frontend). *Why:* End-to-end type safety.
* **Authentication:** Supabase Auth. *Why:* Directly integrates with Postgres Row Level Security (RLS).
* **Hosting:** Render or Fly.io (Free Tier). *Why:* Supports long-running Docker containers for WebSockets at zero cost.

---

## 5. AI Stack

* **LLM Provider:** Groq API (Llama-3-8B or 70B). *Why:* Generous free tier. Lightning-fast text inference (800+ tokens per second), which simulates instantaneous human response times.
* **STT & TTS:** Web Speech API. *Why:* It's built into every modern browser natively. It costs $0, requires no backend network bandwidth for audio streaming, and easily supports multiple distinct voices for our agents (Soren, Maya, Leo).
* **Agent Orchestration:** FastAPI Text Router. *Why:* Since audio is transcribed client-side, the backend only needs to route text payloads. This drastically simplifies the architecture compared to binary audio routing.
* **Embedding Model:** `text-embedding-3-small` (or open-source equivalent via HuggingFace for zero-cost). *Why:* High-accuracy semantic search for the Knowledge Rubric.

---

## 6. Multi-Agent Framework

**Decision:** Custom Orchestration Pattern (State Machine + Mutex).
**Rejected Alternatives:** 
* *LangChain/LangGraph:* Too abstracted; introduces heavy dependencies and unpredictable latency. Hard to map cleanly to raw WebSockets.
* *CrewAI/AutoGen:* Designed for asynchronous text-based worker agents, not low-latency synchronous spatial audio classrooms.
* *Mastra:* Promising, but adds unneeded complexity for a 7-day MVP.

**Justification:** The logic of Docendo is highly deterministic: Human speaks -> Human stops -> Router evaluates rules -> Specific Agent speaks. A simple state machine (Turn-Taking Router) handling a WebSocket connection is 10x faster and easier to debug than a generic framework.

---

## 7. Database

* **Primary Database:** PostgreSQL (via Supabase). *Why:* ACID compliant, robust, and handles relational structures (Users -> Sessions -> Agents) perfectly.
* **Vector Database:** `pgvector` (via Supabase). *Why:* Eliminates the need to maintain a separate service like Pinecone. Allows joining standard SQL (e.g., "Find this user's sessions") with vector similarity.
* **Cache/Session Storage:** Upstash Redis. *Why:* Serverless pricing. Used to hold the rolling 20-turn transcript in memory for instantaneous Evaluator Agent access.

---

## 8. Memory Layer

1. **Conversation Memory (Short-Term):** Upstash Redis. Holds the exact WebSocket transcript for the active session. Flushed to Postgres on session end.
2. **Cognitive State Memory (Medium-Term):** Postgres scalar values. The $C_i$ (Comprehension) and $T_i$ (Trust) equations continuously update numeric fields in the `AgentState` table.
3. **Knowledge Graph (Long-Term):** `pgvector`. The curriculum and truth rubric the agents use to ground themselves and avoid hallucinations.

---

## 9. Realtime Infrastructure

* **Core Protocol:** WebSockets (Text-only).
* **Audio Processing:** Completely Client-Side. The browser uses `SpeechRecognition` to turn the student's voice into text. The text is sent via WebSocket to the FastAPI server.
* **Agent Voices:** When the FastAPI server returns an agent's text response, the client uses `SpeechSynthesis` to speak it aloud, assigning a unique OS-level voice to each agent.
* **Latency Optimization:** By removing binary audio streaming over the network, bandwidth costs drop to $0 and server load is minimized.

---

## 10. DevOps

* **Deployment:** Vercel. *Why:* Zero configuration for Next.js. Global CDN and Edge network.
* **CI/CD:** GitHub Actions. *Why:* Runs Prettier, ESLint, and TypeScript type-checking on every PR.
* **Monitoring & Error Tracking:** Sentry. *Why:* Captures unhandled promise rejections in WebSockets and React error boundaries.

---

## 11. AI Observability

* **Tool:** Helicone.
* **Why:** WebSockets make standard logging difficult. Helicone provides a proxy wrapper that tracks token usage, cost per session, and latency metrics without modifying our core business logic. Essential post-MVP, but highly recommended during the hackathon to avoid accidentally burning OpenAI credits on runaway agent loops.

---

## 12. Security

* **Authentication:** Supabase Auth (JWTs).
* **Authorization:** Postgres Row Level Security (RLS). *Why:* Ensures a user can only read/write transcripts from their own `user_id`. Even if the Edge API is compromised, the DB rejects unauthorized queries.
* **Prompt Injection Protection:** The Central Evaluator Agent strictly uses OpenAI's System Prompts, with user audio transcribed exclusively as `role: user` content. The Evaluator explicitly ignores directive language within user utterances.

---

## 13. Development Tooling

* **IDE:** VS Code / Cursor (AI-assisted).
* **Package Manager:** `pnpm`. *Why:* Strict dependency resolution and much faster installation times than npm/yarn.
* **Formatting/Linting:** Biome. *Why:* Replaces both Prettier and ESLint in a single, blazing-fast Rust-based tool.
* **API Testing:** Postman / Bruno.

---

## 14. Folder Organization

```text
/docendo
├── /docs                  # Architecture and Tech Decisions
├── /src
│   ├── /app               # Next.js UI routes and API endpoints
│   ├── /components        # React/shadcn UI components
│   ├── /lib               
│   │   ├── /agents        # AI Persona definitions and Prompts
│   │   ├── /audio         # LiveKit WebRTC client wrappers
│   │   ├── /db            # Drizzle Schemas and Supabase client
│   │   ├── /orchestrator  # Turn-taking logic and Math formulas
│   │   └── /utils         # Helpers (formatting, etc.)
├── /tests                 # E2E and Unit tests
├── biome.json             # Linter config
└── drizzle.config.ts      # DB migrations
```

---

## 15. Cost Analysis

* **Hackathon MVP (0-10 users):** 
  * Vercel/Supabase/Upstash/Render: Free tiers ($0).
  * Groq API: Free tier ($0).
  * Total Cost: $0.
* **1,000 Active Users:**
  * Vercel Pro: $20/mo.
  * Supabase Pro: $25/mo.
  * Render/Fly.io scaling: ~$50/mo.
  * Groq API: Pay-as-you-go text tokens (Extremely cheap compared to audio tokens).

---

## 16. Scalability Roadmap

* **Stage 1 (Hackathon MVP):** Next.js API Routes + OpenAI Realtime WS Proxy. Focus entirely on UI and Agent prompts.
* **Stage 2 (Pilot):** Migrate WebSocket proxy to a dedicated Node.js/Go long-running server to prevent Vercel serverless function timeouts (Vercel caps WS execution times).
* **Stage 3 (Startup):** Introduce LiveKit Cloud for robust multi-region WebRTC handling.
* **Stage 4 (Enterprise):** Self-host STT and TTS models on dedicated GPU clusters to drastically reduce OpenAI variable costs at scale.

---

## 17. Alternatives Considered & Rejected

* **Remix vs Next.js:** Remix is excellent, but Next.js has a vastly larger ecosystem, better Vercel Edge support, and more community examples for OpenAI streaming.
* **Firebase vs Supabase:** Firebase locks you into a NoSQL document model. Supabase provides raw Postgres, which is essential for complex relational joins (User -> Class -> Session -> Agent -> Utterance) and `pgvector`.
* **Pinecone vs pgvector:** Pinecone introduces an external network hop. `pgvector` keeps semantic data co-located with relational data.
* **AWS vs Vercel:** AWS is too slow to configure for a 7-day sprint. Vercel allows pushing code to production in seconds.

---

## 18. Best Practices & Guidelines

1. **No Client-Side API Keys:** All OpenAI and LiveKit calls MUST pass through the Next.js API to secure secrets.
2. **Graceful Degradation:** If the WebRTC connection fails, fallback to a standard text chat UI.
3. **Environment Variables:** Use `@t3-oss/env-nextjs` to validate `process.env` at build time so the app never deploys with missing keys.
4. **Prompt Versioning:** Treat system prompts as code. Store them in `src/lib/agents/prompts/v1.ts` and track changes via Git, not in an external UI.

---

## 19. Final Recommendation Summary

The **Docendo Stack** is optimized for raw speed of execution and minimal latency. By leveraging **Next.js**, **Supabase**, and **LiveKit**, we completely eliminate DevOps infrastructure overhead during the hackathon. By utilizing the **OpenAI Realtime API** combined with a **Custom Edge State Router**, we achieve the sub-500ms voice latencies required to make the "Living Classroom" feel authentically human, while retaining strict control over the multi-agent cognitive math. This stack provides the perfect balance: it can be built in 7 days, yet possesses the architectural rigor to scale into a funded Series A enterprise application.
