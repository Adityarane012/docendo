# Docendo — Architecture Analysis & Risk Assessment

Before proceeding with the implementation of the Docendo backend, a comprehensive analysis of the existing documentation (`context.md`, `architecture.md`, `tech-stack.md`, `agent-design.md`, `database-schema.md`, `api-spec.md`) reveals several critical inconsistencies, architectural conflicts, and severe implementation risks. 

This document consolidates these findings to establish a ground truth before any code is written.

---

## 1. Major Architectural Conflicts

### A. The "AI Stack" Schism (OpenAI Realtime vs. Pipecat/Llama-3)
There is a massive contradiction between the documents regarding the core AI infrastructure:
- **`tech-stack.md` & `architecture.md`** strictly mandate the **OpenAI Realtime API (GPT-4o)** to bypass STT/TTS latency, utilizing native audio-to-audio streaming.
- **`agent-design.md`** mandates the exact opposite: **Pipecat + Groq (Llama-3-8B) + Whisper.cpp + Kokoro TTS**, arguing that open-source is superior for multi-agent routing and cost. 

**Resolution Applied**: We have pivoted to a **100% Zero-Cost Stack** utilizing **Groq (Llama-3)** for rapid text inference and the browser's native **Web Speech API** for STT/TTS. This eliminates the high cost of OpenAI Realtime API and resolves the multi-agent voice issue perfectly by using distinct OS voices for each agent.

### B. Realtime Networking (WebSockets vs. LiveKit vs. Serverless)
- **`api-spec.md` & `tech-stack.md`** state that the proxy/router is built on **Next.js Edge Functions/Serverless**. 
- **The Risk**: Serverless functions (like Vercel API routes) have strict execution timeout limits (10 seconds to 5 minutes). A classroom session lasts 30+ minutes. You **cannot** run a continuous WebSocket proxy or a LiveKit Agent inside a Next.js Serverless function.
**Resolution Applied**: The Turn-Taking Router and WebSocket proxy have been moved to a long-running **FastAPI** backend hosted on Render/Fly.io (Free Tier). Next.js is now strictly used for the frontend UI.

---

## 2. Inconsistencies & Overengineering

### A. Multi-Agent Turn-Taking (The Mutex Router)
- **`agent-design.md`** describes an "Intent Phase" where every time the human stops speaking, the orchestrator queries *all three agents* via an LLM (`"Do you have an urge to speak?"`) before granting the microphone.
- **Overengineering**: Running 3 parallel LLM calls on every pause of speech will add 1-2 seconds of latency, entirely defeating the purpose of the OpenAI Realtime API. 
- **Correction**: The Turn-Taking Router should use deterministic rules (e.g., Round Robin, or simple keyword matching) rather than LLM inference to decide who speaks, OR use a single orchestrator prompt to route the response.

### B. Single Socket vs Multi-Voice Conflict
- If using **OpenAI Realtime API**, a single WebSocket session shares one context window and one Voice (e.g., `alloy`). 
- **Inconsistency**: You cannot natively have three different voices (Soren, Maya, Leo) speaking from three different system prompts simultaneously on a single OpenAI Realtime connection. To achieve this, you would need to either:
  1. Open 3 parallel WebSocket connections to OpenAI (costs 3x tokens and overlaps audio).
  2. Dynamically call `session.update` to change the voice and system instructions right before an agent speaks (introduces unacceptable latency and ruins the conversation buffer).

---

## 3. Missing APIs & Database Entities

### A. Missing APIs
- `api-spec.md` defines `POST /classrooms` and `POST /sessions`. 
- **Missing**: 
  - `GET /sessions` (to fetch user history for the dashboard).
  - `GET /sessions/{id}/state` (to fetch the initial Trust/Comprehension meters before the WebSocket connects).
  - `GET /classrooms` (to list available curriculums).

### B. Missing Database Entities
- **Transcripts Table**: `database-schema.md` states "The raw transcript... must be summarized by the Memory Agent first" and stores only `conversation_events`. While `conversation_events` can act as a transcript, there is no explicit `transcripts` table for easy document-based retrieval for the UI.
- **Memory vs. Context**: The documents mention Redis for ephemeral storage, but do not specify a fallback mechanism if Redis is flushed mid-session.

---

## 4. Implementation Risks (Hackathon MVP Constraints)

1. **State Desync**: Using Supabase Realtime to update the UI meters (Trust/Comprehension) while audio flows through LiveKit/WebSockets creates a race condition. The UI might show Soren's trust dropping *before* the user hears Soren actually say the dialogue that drops the trust.
2. **Audio Collision (Echo Cancellation)**: If multiple agents speak, or if the human speaks over the agent, browser echo cancellation must be perfectly tuned, or the AI will "hear itself" speaking and hallucinate.
3. **Database RLS vs WebSockets**: The docs mention Supabase Row Level Security (RLS) for auth, but WebSockets/LiveKit do not natively pass HTTP cookies continuously. The initial connection must validate a short-lived token.

---

## 5. Consolidated Architecture Directives (The Zero-Cost Pivot)

To successfully build this in 7 days with **Zero Budget**, we enforce the following consolidated truth:

1. **AI Infrastructure**: Use **Groq (Llama-3)** for lightning-fast text inference. Use the client's **Web Speech API** for local STT/TTS. This costs $0 and supports multiple AI voices natively.
2. **Backend Infrastructure**: Next.js is **Frontend ONLY**. **FastAPI** is the Stateful Backend handling WebSockets and text routing.
3. **Turn Taking**: Simplify to **Half-Duplex** (walkie-talkie mode) using `SpeechRecognition` events. When human speaks, AI is muted. No complex LLM intent polling.
4. **Data Layer**: Supabase Postgres (Free Tier) + `pgvector`. Upstash Redis (Free Tier) for active transcript memory.
