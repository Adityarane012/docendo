# 🎓 Docendo — Living Classroom

[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=flat&logo=supabase&logoColor=white)](https://supabase.com/)
[![Upstash Redis](https://img.shields.io/badge/Upstash_Redis-FF4438?style=flat&logo=redis&logoColor=white)](https://upstash.com/)
[![Groq Llama-3](https://img.shields.io/badge/AI-Groq%20Llama--3-orange?style=flat)](https://groq.com/)

**Docendo** is a real-time, voice-first learning environment designed for the EdTech 3.0 Hackathon. It features the **"Living Classroom"** concept: a pedagogical flip-the-classroom paradigm where a human student assumes the role of **"teacher"** to synthetic AI classmates.

---

## 🌟 Key Features

- **Blazing Fast Voice Loop:** Under 500ms conversational turnarounds. STT (Speech-to-Text) and TTS (Text-to-Speech) are processed client-side using browser-native Web Speech APIs ($0 cost, zero network audio latency).
- **Dynamic Classroom Illusion:** Engage with **Soren the Skeptic** (your primary AI challenger), along with passive AI classmates **Maya** and **Leo** who react in real-time, forming a parametric multi-agent classroom.
- **Parametric Emotion & Trust Engine:** Every response triggers an update of Soren's **Trust** ($T_i$) and **Comprehension** ($C_i$) metrics. Visualized in real-time on frontend meters.
- **Automatic Fallbacks:** 
  - Works without a hosted PostgreSQL/Supabase database by automatically falling back to a local SQLite instance (`docendo_fallback.db`).
  - Works without Redis by automatically falling back to direct SQL queries for rolling transcript history.
  - Backend runs an "Echo Mode" if no Groq API Key is supplied, allowing easy UI debugging.

---

## 🏗️ Architecture Overview

```mermaid
graph TD
    Client[Web Client: Next.js 15] <-->|WebSockets| WS_Endpoint[FastAPI App: apps/api/main.py]
    Client -.->|STT / TTS| WebSpeech[Browser-Native Web Speech API]
    WS_Endpoint -->|Inference ~800 t/s| Groq[Groq API: Llama-3]
    WS_Endpoint -->|Working Memory Transcript| Redis[(Upstash Redis Cache)]
    WS_Endpoint -->|Long-term / SQLite Fallback| Postgres[(Supabase PostgreSQL / SQLite)]
```

For more details on the technical design, consult:
- [Technical Architecture Specification](file:///c:/Users/Aditya%20Rane/Downloads/EdTech%203.0%20Docendo/docs/architecture.md)
- [Backend Implementation & Design](file:///c:/Users/Aditya%20Rane/Downloads/EdTech%203.0%20Docendo/docs/backend-design.md)
- [Database Schema & Memory Layer](file:///c:/Users/Aditya%20Rane/Downloads/EdTech%203.0%20Docendo/docs/database-schema.md)

---

## 📁 Repository Structure

```text
/docendo
├── /apps
│   ├── /api                # FastAPI Backend
│   │   ├── main.py         # REST routes, WebSocket endpoint, and evaluator
│   │   ├── database.py     # Database engine & Upstash Redis client
│   │   ├── models.py       # SQLAlchemy ORM models (Users, Sessions, AgentStates)
│   │   ├── requirements.txt
│   │   └── /loops
│   │       └── optimizer.py # Concept database seeding & RAG routines
│   └── /web                # Next.js 15 Frontend
│       └── /src
│           ├── /app        # Next.js App Router (Dashboard & Classroom view)
│           ├── /components # Component library (Avatars, charts, and meters)
│           ├── /hooks      # Custom hooks (useClassroomSocket, useWebSpeech)
│           └── /lib        # Supabase client utilities
├── /docs                   # In-depth architectural & design documentation
├── /supabase               # SQL schemas & DB migrations
├── .env                    # Root backend variables configuration
├── .env.local              # Frontend variables configuration
└── render.yaml             # Render.com production deployment blueprint
```

---

## 🚀 Local Development Setup

Follow these steps to run the complete monorepo application locally:

### 1. Prerequisites
- **Node.js:** v18.x or later
- **Python:** v3.10 or later

### 2. Install Dependencies
Run the following from the root directory to install both frontend and backend packages:

```bash
# Install frontend & workspace dependencies
npm install

# Install python backend dependencies
pip install -r apps/api/requirements.txt
```

### 3. Environment Variables

Create and customize the environment files using the templates provided:

#### Root `.env` (Backend Variables)
Copy and set your variables in `.env`:
```ini
GROQ_API_KEY=your_groq_api_key
DATABASE_URL=postgresql://...         # Optional: Falls back to local SQLite if left empty
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_SERVICE_ROLE_KEY=your_key
REDIS_URL=rediss://...                # Optional: Upstash/Local Redis (Falls back to SQL if left empty)
ALLOWED_ORIGINS=*
```
*For detailed setup, see the [Upstash Redis Setup Guide](file:///c:/Users/Aditya%20Rane/Downloads/EdTech%203.0%20Docendo/docs/upstash-redis-setup.md).*

#### `.env.local` (Frontend Variables)
Copy and set your variables in `.env.local`:
```ini
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
```

### 4. Running the Servers
You can run the servers concurrently. In your terminal, run the following commands:

#### Start the FastAPI Backend
```bash
npm run dev:api
```
*Runs by default at [http://127.0.0.1:8000](http://127.0.0.1:8000). Interactive Swagger documentation is available at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).*

#### Start the Next.js Frontend
```bash
npm run dev:web
```
*Runs by default at [http://localhost:3000](http://localhost:3000).*

---

## 🌐 Production Deployment

- **Frontend:** Automatically deploy the `apps/web` directory to **Vercel** (`vercel.json` is configured).
- **Backend:** Automatically deploy the backend service using the included [render.yaml](file:///c:/Users/Aditya%20Rane/Downloads/EdTech%203.0%20Docendo/render.yaml) on **Render** (Python runtime + WebSockets support).
- **Database:** Spin up a free database instance on **Supabase** and update your connection strings.
- **Cache:** Instantiate a serverless Redis database on **Upstash**.
