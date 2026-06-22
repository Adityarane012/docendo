# Docendo — Architecture Analysis & Risk Assessment

> **Status:** Ground-truth consolidated reference. All implementation decisions below are **final and applied**.

Before proceeding with the implementation of the Docendo backend, a comprehensive analysis of the existing documentation (`context.md`, `architecture.md`, `tech-stack.md`, `agent-design.md`, `database-schema.md`, `api-spec.md`) reveals several critical inconsistencies, architectural conflicts, and severe implementation risks.

This document consolidates these findings to establish a ground truth before any code is written.

---

## 1. Major Architectural Conflicts (Resolved)

### A. The "AI Stack" Schism (OpenAI Realtime vs. Pipecat/Llama-3)
There was a massive contradiction between the documents regarding the core AI infrastructure:
- **`tech-stack.md` & `architecture.md`** originally mandated the **OpenAI Realtime API (GPT-4o)** to bypass STT/TTS latency, utilizing native audio-to-audio streaming.
- **`agent-design.md`** mandated the exact opposite: **Pipecat + Groq (Llama-3-8B) + Whisper.cpp + Kokoro TTS**, arguing that open-source is superior for multi-agent routing and cost.

**✅ Resolution Applied (FINAL):** We have pivoted to a **100% Zero-Cost Stack** utilizing **Groq (Llama-3)** for rapid text inference and the browser's native **Web Speech API** for STT/TTS. This eliminates the high cost of OpenAI Realtime API and resolves the multi-agent voice issue perfectly by using distinct OS voices for each agent.

- **Models used in production:**
  - Main agent responses: `llama-3.3-70b-versatile`
  - Background evaluator: `llama-3.1-8b-instant`

### B. Realtime Networking (WebSockets vs. LiveKit vs. Serverless)
- **`api-spec.md` & `tech-stack.md`** originally stated that the proxy/router was built on **Next.js Edge Functions/Serverless**.
- **The Risk:** Serverless functions (like Vercel API routes) have strict execution timeout limits (10 seconds to 5 minutes). A classroom session lasts 30+ minutes. You **cannot** run a continuous WebSocket proxy or a LiveKit Agent inside a Next.js Serverless function.

**✅ Resolution Applied (FINAL):** The Turn-Taking Router and WebSocket proxy have been moved to a long-running **FastAPI** backend hosted on Render.com (Free Tier). Next.js is now strictly used for the frontend UI. LiveKit has been **removed** from the MVP scope.

---

## 2. Inconsistencies & Overengineering (Resolved)

### A. Multi-Agent Turn-Taking (The Mutex Router)
- **`agent-design.md`** originally described an "Intent Phase" where every time the human stops speaking, the orchestrator queries all three agents via an LLM before granting the microphone.
- **Overengineering:** Running 3 parallel LLM calls on every pause of speech would add 1–2 seconds of latency.

**✅ Resolution Applied:** The Turn-Taking Router uses **deterministic rules** (round-robin baseline + urgency weighting via evaluator scores) rather than per-pause LLM inference. A single orchestrator FastAPI endpoint handles routing.

### B. Single Socket vs Multi-Voice Conflict
- If using OpenAI Realtime API, a single WebSocket session shares one context window and one voice.
- Running 3 agents on one OpenAI Realtime connection requires dynamic `session.update` calls per turn (unacceptable latency).

**✅ Resolution Applied:** Web Speech API uses distinct **OS-level voices** natively for Soren, Maya, and Leo — free, zero-latency, and no network dependency.

---

## 3. Missing APIs & Database Entities (Addressed)

### A. Previously Missing APIs — Now Implemented
- `GET /api/v1/sessions` — fetch session history for the user dashboard. ✅
- `GET /api/v1/sessions/{id}/state` — fetch initial Trust/Comprehension meter values before the WebSocket connects. ✅
- `GET /api/v1/classrooms` — list available curriculums. ✅
- `GET /api/v1/analytics/users/{user_id}/gains` — aggregate user learning gains. ✅

### B. Database Fallback
- **Transcripts:** Event-sourced via `conversation_events` table (includes `speech_human`, `speech_agent`, `system` event types).
- **Redis Fallback:** All Redis operations in `main.py` are wrapped in `try/except`. If Redis is unavailable, the app falls back to direct SQL reads transparently.
- **SQLite Fallback:** If `DATABASE_URL` env var is not set, the backend automatically uses a local SQLite file (`apps/api/docendo_fallback.db`) for development.

---

## 4. Implementation Risks & Mitigations

| Risk | Status | Mitigation |
|---|---|---|
| State desync (UI meters vs. audio) | **Mitigated** | Evaluator updates are sent directly over the active WebSocket as `type: "system"` events, synchronously with the turn. |
| Audio echo cancellation | **Mitigated** | Web Speech API uses browser-native echo cancellation. TTS is halted by the VAD before STT activates. |
| Database RLS vs. WebSockets | **Mitigated** | MVP uses deterministic session UUIDs and email-based user resolution. JWT RLS is a Phase 2 hardening task. |
| Groq rate limits | **Mitigated** | Evaluator uses the faster `8b-instant` model; main agents use `70b-versatile` to share quota efficiently. |
| Redis unavailability | **Mitigated** | All Redis calls are non-fatal; SQL is the authoritative store. Redis is a performance optimization only. |

---

## 5. Consolidated Architecture Directives (The Zero-Cost Stack — FINAL)

This is the single source of truth for all implementation decisions:

1. **AI Inference:** **Groq API (Llama-3)** — `llama-3.3-70b-versatile` for agents, `llama-3.1-8b-instant` for the evaluator. Requires `GROQ_API_KEY` env var.
2. **STT/TTS:** Browser **Web Speech API** (`SpeechRecognition` for STT, `SpeechSynthesis` for TTS). 100% client-side. Zero cost. Zero backend audio bandwidth.
3. **Backend:** **FastAPI (Python)** — stateful WebSocket server at `/ws/classroom/{session_id}`. Hosted on Render.com free tier. Next.js is frontend-only.
4. **Primary Data Store:** **Supabase PostgreSQL** via `DATABASE_URL`. Falls back to SQLite (`docendo_fallback.db`) if not configured.
5. **Working Memory Cache:** **Upstash Redis** via `REDIS_URL`. Non-fatal if unavailable; app degrades gracefully to SQL reads.
6. **Frontend:** **Next.js 15** (App Router) deployed on **Vercel**. Connects to FastAPI via `NEXT_PUBLIC_WS_URL` and `NEXT_PUBLIC_API_URL`.
7. **No LiveKit:** Removed from MVP. Re-evaluate for Phase 2 spatial audio.

---

## 6. Environment Variable Summary

| Variable | Where Used | Required? |
|---|---|---|
| `GROQ_API_KEY` | `apps/api/main.py` — Groq client init | Yes (falls back to echo mode) |
| `DATABASE_URL` | `apps/api/database.py` — SQLAlchemy engine | No (falls back to SQLite) |
| `SUPABASE_URL` | Admin/migration tooling | Optional |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side Supabase admin calls | Optional |
| `REDIS_URL` | `apps/api/database.py` — Redis client | No (falls back to SQL) |
| `ALLOWED_ORIGINS` | FastAPI CORS middleware | No (defaults to `*`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Next.js browser client | Yes (for auth) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Next.js browser client | Yes (for auth) |
| `NEXT_PUBLIC_API_URL` | Next.js REST calls to FastAPI | Yes |
| `NEXT_PUBLIC_WS_URL` | Next.js WebSocket hook | Yes |
