# Docendo — 7-Day Hackathon Implementation Plan

## Team Structure (2–4 Developers)
- **Role 1**: AI Engineer (Groq Llama-3, Agent Prompts, Vector DB)
- **Role 2**: Backend Engineer (FastAPI, Supabase, WebSockets, Python Services)
- **Role 3**: Frontend Engineer (Next.js 15, Tailwind, Web Speech API, State)
- **Role 4**: Designer / Product Lead (UI/UX, Walkthrough, Presentation)

## Philosophy & Constraints
- **Prioritize Vertical Slices**: We build fully functional paths (e.g., one agent talking) rather than isolated layers.
- **Always Be Shippable**: Every day ends with a master branch that deploys and runs.
- **MVP vs. Stretch**: MVP = One active Socratic agent with text+voice. Stretch = Multiple agents interrupting each other, complex analytics.

---

## Day 1: Project Scaffolding & Infrastructure (The Foundation)
**Goal**: Everyone can commit, deploy, and hit the DB. Hello World for the AI.

| Time | Critical Path (All Hands) | Parallel Work |
| :--- | :--- | :--- |
| 09:00 - 11:00 | Project Kickoff. Repo init. Monorepo vs multi-repo setup. | **Design**: Finalize Figma screens. |
| 11:00 - 13:00 | CI/CD Setup (Vercel for Next.js, Render/Fly for FastAPI). | **Backend**: Scaffold FastAPI, define `requirements.txt`. |
| 14:00 - 16:00 | DB Initialization. Provision Supabase, run initial schema migrations. | **Frontend**: Scaffold Next.js, configure Tailwind variables. |
| 16:00 - 19:00 | **End-to-End Vertical Slice 1**: Next.js hits FastAPI `GET /health` which hits Supabase. | **AI**: Write first CLI script hitting Groq API. |
| 19:00 - 20:00 | **Daily Demo**: Verify live deployment URL and DB connection. | **Buffer/Risk Mitigation** |

---

## Day 2: Authentication & Core Architecture (The Skeleton)
**Goal**: Users can log in, and the basic UI shell is in place.

| Time | Critical Path (All Hands) | Parallel Work |
| :--- | :--- | :--- |
| 09:00 - 12:00 | Supabase Auth Integration. JWT validation in FastAPI. | **Frontend**: Build Login Page and Dashboard UI shell. |
| 12:00 - 15:00 | Define Core Models (`Users`, `Sessions`, `Messages`). | **Backend**: CRUD endpoints for creating a new learning session. |
| 16:00 - 19:00 | **End-to-End Vertical Slice 2**: User logs in (Frontend) → Creates Session (Backend) → Persisted in DB. | **AI**: Refine base prompt for Socrates (text only). |
| 19:00 - 20:00 | **Daily Demo**: Live login and session creation. | **Buffer/Risk Mitigation** |

---

## Day 3: Realtime Communication & WebSocket (The Pipeline)
**Goal**: Bidirectional communication established between Frontend, Backend, and AI.

| Time | Critical Path (All Hands) | Parallel Work |
| :--- | :--- | :--- |
| 09:00 - 13:00 | Web Speech API setup. Audio capture and local STT in browser. | **Backend**: WebSocket endpoint in FastAPI to receive text chunks. |
| 14:00 - 17:00 | Bridge FastAPI WebSocket to Groq API. | **AI**: Implement prompt injection over Groq context window. |
| 17:00 - 19:00 | **End-to-End Vertical Slice 3**: User speaks into mic (STT) → Text routes through FastAPI to Groq → AI text back to client (TTS). | **Frontend**: Basic Classroom UI (mic mute/unmute buttons). |
| 19:00 - 20:00 | **Daily Demo**: The "Echo Chamber" demo (talking to raw Groq through our UI). | **Buffer/Risk Mitigation** |

---

## Day 4: The Agentic Brain (The Socratic Method)
**Goal**: The AI behaves like a peer/student, not ChatGPT.

| Time | Critical Path (All Hands) | Parallel Work |
| :--- | :--- | :--- |
| 09:00 - 13:00 | Implement the "Socrates" prompt architecture. | **AI**: Tool calling (e.g., `update_student_mastery`). |
| 14:00 - 17:00 | Agent State Machine. Determining *when* the agent speaks vs listens. | **Backend**: Event Bus (Redis or internal queue) to broadcast transcripts. |
| 17:00 - 19:00 | **End-to-End Vertical Slice 4**: User teaches Socrates. Socrates asks a clarifying question. | **Frontend**: Visualize agent speaking state (UI glowing orb). |
| 19:00 - 20:00 | **Daily Demo**: First real Socratic dialogue. | **Buffer/Risk Mitigation** |

---

## Day 5: Memory & Knowledge Graph (The Continuity)
**Goal**: The agent remembers what was discussed and evaluates the user.

| Time | Critical Path (All Hands) | Parallel Work |
| :--- | :--- | :--- |
| 09:00 - 12:00 | Background tasks for generating embeddings of the transcript. | **Backend**: Celery or BackgroundTasks setup for memory pipeline. |
| 13:00 - 16:00 | Supabase `pgvector` integration. Querying similar past contexts. | **AI**: Evaluation Prompt. Assess user understanding out of 100%. |
| 16:00 - 19:00 | **End-to-End Vertical Slice 5**: Session ends → Async evaluation runs → Dashboard updates with user score. | **Frontend**: Dashboard analytics graphs and mastery UI. |
| 19:00 - 20:00 | **Daily Demo**: Ending a session and seeing the evaluation report. | **Buffer/Risk Mitigation** |

---

## Day 6: Polish, UI/UX, and Stretch Goals (The Wow Factor)
**Goal**: Make it look like a $1B startup. Address critical bugs.

| Time | Critical Path (All Hands) | Parallel Work |
| :--- | :--- | :--- |
| 09:00 - 13:00 | Glassmorphism, animations, loading states, and error handling. | **Frontend**: Implement "Thought Stream" visualizer in Classroom UI. |
| 14:00 - 17:00 | Latency optimization. Fixing audio cutouts or VAD (Voice Activity Detection) issues. | **AI**: (Stretch Goal) Add second agent "Hypatia" to the prompt context. |
| 17:00 - 19:00 | Code freeze for new features. Master branch lockdown. | **Backend**: Scale testing, logging, and monitoring checks. |
| 19:00 - 20:00 | **Daily Demo**: The polished MVP. | **Buffer/Risk Mitigation** |

---

## Day 7: Demo Preparation & Pitch (The Delivery)
**Goal**: Flawless pitch, stable demo environment, presentation deck.

| Time | Critical Path (All Hands) | Parallel Work |
| :--- | :--- | :--- |
| 09:00 - 12:00 | **Demo Rehearsal 1**: Walkthrough the golden path. Break things intentionally to test error boundaries. | **Design**: Finalize pitch deck and architecture diagrams. |
| 14:00 - 17:00 | Bug bashing based on rehearsal. Hardcode fallbacks if APIs fail. | **Backend/AI**: Pre-warm databases or Groq models for the demo. |
| 16:00 - 18:00 | **Demo Rehearsal 2**: Timed and scripted. | **Frontend**: Final CSS tweaks. |
| 18:00+ | **SUBMISSION & PRESENTATION** | Celebration. |

---

## Risk Matrix & Mitigation
1. **Groq API Latency**: *Mitigation*: Provide visual indicators (thought streams, typing indicators) to mask 500ms+ latency.
2. **Web Speech API Accuracy**: *Mitigation*: Prompt the user to speak clearly and provide manual text-input fallbacks if STT fails completely.
3. **Over-engineering AI**: *Mitigation*: Limit MVP to 1 Socratic agent initially before activating Maya and Leo's separate voices.
