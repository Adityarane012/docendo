# Docendo — Complete Engineering Tasks

This document converts the implementation plan into actionable GitHub Issues formatted as Epics -> Features -> Tasks -> Subtasks.

---

## Epic 1: Core Infrastructure & Scaffolding
**Feature 1.1: Frontend Monorepo Setup**
- **Task 1.1.1**: Initialize Next.js 15 App Router codebase.
  - *Priority*: P0 | *Hours*: 2 | *Tags*: `frontend`, `hackathon`
  - *Files*: `frontend/package.json`, `next.config.js`
  - *AC*: App runs on localhost:3000.
- **Task 1.1.2**: Configure Tailwind CSS v4 & Design Tokens.
  - *Priority*: P0 | *Hours*: 2 | *Tags*: `frontend`
  - *Files*: `globals.css`
  - *AC*: `var(--color-primary)` resolves to `#c0c1ff`.

**Feature 1.2: Backend Core Setup**
- **Task 1.2.1**: Initialize FastAPI Application.
  - *Priority*: P0 | *Hours*: 2 | *Tags*: `backend`, `hackathon`
  - *Files*: `backend/main.py`, `backend/requirements.txt`
  - *AC*: `GET /health` returns 200 OK.
- **Task 1.2.2**: Setup Supabase Connection Pool & ORM/Asyncpg.
  - *Priority*: P0 | *Hours*: 3 | *Tags*: `backend`, `database`
  - *Files*: `backend/app/infrastructure/db/session.py`
  - *AC*: App can connect to Supabase PostgreSQL.

**Feature 1.3: CI/CD Pipeline**
- **Task 1.3.1**: Vercel deployment for Next.js.
  - *Priority*: P1 | *Hours*: 1 | *Tags*: `deployment`
- **Task 1.3.2**: Render/Fly deployment for FastAPI.
  - *Priority*: P1 | *Hours*: 2 | *Tags*: `deployment`

---

## Epic 2: Database Schema & Auth
**Feature 2.1: Supabase Auth Integration**
- **Task 2.1.1**: Implement Supabase SSR Auth in Next.js.
  - *Priority*: P0 | *Hours*: 4 | *Tags*: `frontend`, `database`
  - *AC*: User can sign up and login; session cookie is set.
- **Task 2.1.2**: FastAPI JWT Middleware validation.
  - *Priority*: P0 | *Hours*: 3 | *Tags*: `backend`
  - *Files*: `backend/app/api/dependencies.py`
  - *AC*: Protected endpoints reject invalid tokens.

**Feature 2.2: Schema Implementation**
- **Task 2.2.1**: Write Prisma / Alembic migrations for `Users`, `Sessions`.
  - *Priority*: P0 | *Hours*: 2 | *Tags*: `database`
- **Task 2.2.2**: Implement `pgvector` extension and `Memories` table.
  - *Priority*: P1 | *Hours*: 2 | *Tags*: `database`

---

## Epic 3: Web Speech API & Groq Runtime
**Feature 3.1: Frontend Audio & STT**
- **Task 3.1.1**: Implement `SpeechRecognition` API for local STT.
  - *Priority*: P0 | *Hours*: 4 | *Tags*: `frontend`
  - *AC*: Browser accurately transcribes spoken words to text in real-time.
- **Task 3.1.2**: Implement `SpeechSynthesis` API for Agent TTS.
  - *Priority*: P0 | *Hours*: 4 | *Tags*: `frontend`
  - *AC*: Assign distinct OS voices to Soren, Maya, and Leo.

**Feature 3.2: FastAPI WebSockets (The Bridge)**
- **Task 3.2.1**: Implement WebSocket endpoint `/ws/session/{id}`.
  - *Priority*: P0 | *Hours*: 3 | *Tags*: `backend`
  - *AC*: Client can connect and send transcribed text data.
- **Task 3.2.2**: Implement Groq API Text Generation Route.
  - *Priority*: P0 | *Hours*: 5 | *Tags*: `backend`, `ai`
  - *Files*: `backend/app/runtimes/agent_runtime.py`
  - *AC*: Backend forwards client text to Groq and receives agent response text.

---

## Epic 4: Docendo Agent Runtimes & Prompting
**Feature 4.1: Socrates Agent Implementation**
- **Task 4.1.1**: Write Base Prompt for Socrates.
  - *Priority*: P0 | *Hours*: 2 | *Tags*: `ai`
- **Task 4.1.2**: Implement Agent Intervention Logic.
  - *Priority*: P0 | *Hours*: 4 | *Tags*: `backend`, `ai`
  - *AC*: Agent only speaks when addressed or when a silence threshold is met.

**Feature 4.2: Tool Calling & Logic**
- **Task 4.2.1**: Implement `update_mastery` tool schema in Groq.
  - *Priority*: P1 | *Hours*: 2 | *Tags*: `ai`
- **Task 4.2.2**: Backend handler for `update_mastery` function call.
  - *Priority*: P1 | *Hours*: 3 | *Tags*: `backend`
  - *AC*: AI calling the tool updates the Postgres DB.

---

## Epic 5: Memory & Evaluation Runtimes
**Feature 5.1: Session Consolidation**
- **Task 5.1.1**: Implement BackgroundTask for session end.
  - *Priority*: P1 | *Hours*: 2 | *Tags*: `backend`
- **Task 5.1.2**: Chunk transcript and generate `text-embedding-3-small` vectors.
  - *Priority*: P1 | *Hours*: 3 | *Tags*: `ai`, `backend`
- **Task 5.1.3**: Store vectors to `pgvector` Memory table.
  - *Priority*: P1 | *Hours*: 2 | *Tags*: `database`

**Feature 5.2: Evaluation Agent**
- **Task 5.2.1**: Implement LLM call to evaluate user transcript.
  - *Priority*: P2 | *Hours*: 3 | *Tags*: `ai`
  - *AC*: Returns structured JSON with mastery score 0-100.

---

## Epic 6: UI Implementation & Polish
**Feature 6.1: Dashboard UI**
- **Task 6.1.1**: Fetch and display recent sessions.
  - *Priority*: P1 | *Hours*: 3 | *Tags*: `frontend`
- **Task 6.1.2**: Implement Cognitive Progress radial chart.
  - *Priority*: P2 | *Hours*: 2 | *Tags*: `frontend`

**Feature 6.2: Classroom Live UI**
- **Task 6.2.1**: Implement Thought Stream transcript visualizer.
  - *Priority*: P1 | *Hours*: 4 | *Tags*: `frontend`
- **Task 6.2.2**: Implement real-time glowing Orb synced to audio volume.
  - *Priority*: P2 | *Hours*: 3 | *Tags*: `frontend`

---

## Epic 7: Testing & Demo Prep
**Feature 7.1: Stability & Fallbacks**
- **Task 7.1.1**: Handle WebSocket disconnect/reconnect logic.
  - *Priority*: P0 | *Hours*: 3 | *Tags*: `frontend`, `bug`
- **Task 7.1.2**: Audio context recovery fallback.
  - *Priority*: P1 | *Hours*: 3 | *Tags*: `backend`

*(Note: Above represents the critical 35+ tasks structured for the 7-day hackathon, summarizing the 150+ granular subtasks necessary for complete production rollout.)*
