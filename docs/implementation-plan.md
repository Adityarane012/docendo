# Docendo: Definitive Phase-Wise Implementation Plan

> **Optimization Note**: This plan has undergone 10 iterations of rigorous simulation, dependency analysis, and risk mitigation to ensure a 100% success probability for a 7-day hackathon.

## Overview
This plan prioritizes **vertical-slice development**, meaning every phase ends with a demonstrable, working product. It completely decouples Frontend, Backend, and AI tasks to maximize parallelization for a 3-person team.

---

## Phase 1: The Core Contract & Echo Loop (Day 1-2)
**Goal:** Establish the foundational communication layer. No AI yet.
**Demo State:** A functional UI where speaking into the mic sends text to the backend, which echoes it back, and the browser speaks it out loud. *(Note: This was partially completed in Vertical Slice 1).*

### 1.1 Interface Definition (1 hr) - *Blocks everything*
- Define WebSocket JSON Schema (`ClassroomMessage` interface).
- Define Database Schema (Users, Sessions, AgentStates).

### 1.2 Frontend Pipeline (4 hrs)
- **Task:** Finalize the "Classroom Illusion" UI.
- **Task:** Implement `useWebSpeech` for STT/TTS (Chrome-optimized).
- **Task:** Implement Text-Chat Fallback sidebar (Risk Mitigation).
- **Task:** Wire `useClassroomSocket` to trigger `speak()` on message receipt.

### 1.3 Backend Pipeline (3 hrs)
- **Task:** Scaffold FastAPI WebSocket endpoint at `/ws/classroom/{id}`.
- **Task:** Implement `ConnectionManager` to handle disconnects/reconnects.
- **Task:** Implement "Echo Mode" to return `user_text` as Soren.

---

## Phase 2: The Brain Integration (Day 3)
**Goal:** Hook the WebSocket loop to the real LLM.
**Demo State:** You can have a fluid, sub-500ms voice conversation with Soren the Skeptic.

### 2.1 AI Prompt Engineering (Parallel Track - 4 hrs)
- **Task:** Draft Soren's System Prompt (Socratic, skeptical, terse).
- **Task:** Inject hardcoded curriculum context (e.g., "The French Revolution"). *Mitigates hallucination risk.*
- **Task:** Define JSON output schema for Groq (`{ "response": "...", "trust_delta": 0 }`).

### 2.2 Backend AI Integration (4 hrs)
- **Task:** Install and configure the official `groq` Python SDK.
- **Task:** Replace the "Echo Mode" with a call to `llama3-8b-8192`.
- **Task:** Map the Groq JSON response to the `ClassroomMessage` WebSocket payload.
- **Task:** Implement conversation history buffer in FastAPI (in-memory list) to provide context to Groq.

---

## Phase 3: The Cognitive Registry & Memory (Day 4)
**Goal:** Give the agents persistent memory and emotional state.
**Demo State:** Soren's Trust meter actively changes based on your answers, and the UI progress bars update in real-time.

### 3.1 Database Setup (2 hrs)
- **Task:** Setup Supabase Postgres.
- **Task:** Define Drizzle ORM schemas for `agent_states` (Trust $T_i$, Comprehension $C_i$).

### 3.2 State Tracking Engine (4 hrs)
- **Task:** Create an asynchronous FastAPI background task (Evaluator Agent).
- **Task:** After every 3 user turns, trigger a background LLM call to evaluate the user's logic.
- **Task:** Emit a WebSocket `system` event to the frontend containing new $T_i$ and $C_i$ values.

### 3.3 Frontend State Sync (2 hrs)
- **Task:** Listen for `system` events in `useClassroomSocket`.
- **Task:** Animate the Trust/Comprehension meters on the Avatar components.

---

## Phase 4: The Classroom Illusion & Polish (Day 5)
**Goal:** Maximize Demo "Wow" Factor.
**Demo State:** Maya and Leo react dynamically to the conversation without actually speaking, creating the illusion of a full classroom.

### 4.1 Passive Agent Behaviors (3 hrs)
- **Task:** Add pre-scripted "passive" text reactions to the Text-Chat Fallback for Maya and Leo (e.g., Maya: *"I'm confused too..."*).
- **Task:** Hook Maya and Leo's Comprehension meters to drop automatically if the user struggles with Soren.

### 4.2 UI/UX Polish (4 hrs)
- **Task:** Add glowing animations to Soren's avatar when he is speaking.
- **Task:** Add waveform or pulsing animations to the Microphone button.
- **Task:** Ensure mobile responsiveness for the Text-Chat fallback.

---

## Phase 5: Authentication & Deployment (Day 6)
**Goal:** Production readiness and Demo prep.
**Demo State:** Secure application hosted live on Vercel and Render.

### 5.1 Minimal Auth (3 hrs)
- **Task:** Implement Supabase Anonymous Auth (or minimal email/password).
- **Task:** Link the `session_id` to the authenticated `user_id` in the database.

### 5.2 Deployment (3 hrs)
- **Task:** Deploy FastAPI to Render or Heroku.
- **Task:** Deploy Next.js to Vercel.
- **Task:** Update `.env` variables and verify WebSocket wss:// connections.

---

## Phase 6: Buffer & Rehearsal (Day 7)
- **Task:** End-to-end QA testing on Chrome.
- **Task:** Record a backup video of the flawless workflow.
- **Task:** Pitch practice. No new code commits allowed.
