import os
import json
import uuid
import random
import asyncio
from contextlib import asynccontextmanager
from typing import Any, Dict, Optional
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv
from sqlalchemy.future import select
from sqlalchemy import func

# Import DB and models
from database import AsyncSessionLocal, get_redis, close_redis
import models

# Knowledge Graph + Vector RAG
from loops.optimizer import retrieve_rag_context, seed_default_concepts

from groq import Groq

# Load environment variables from .env
load_dotenv(dotenv_path="../../.env")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Start-up: seed knowledge graph concepts. Shut-down: close Redis pool."""
    # Seed starter concepts into the knowledge graph on first boot
    async with AsyncSessionLocal() as db:
        try:
            await seed_default_concepts(db)
        except Exception as seed_err:
            print(f"[RAG] Concept seeding error (non-fatal): {seed_err}")
    yield
    await close_redis()

app = FastAPI(title="Docendo API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
USE_ECHO_FALLBACK = not GROQ_API_KEY or GROQ_API_KEY == "your_groq_api_key_here"

groq_client = None
if GROQ_API_KEY and GROQ_API_KEY != "your_groq_api_key_here":
    try:
        groq_client = Groq(api_key=GROQ_API_KEY)
    except Exception as e:
        print(f"Error initializing Groq client: {e}")
        USE_ECHO_FALLBACK = True

# ─────────────────────────────────────────────────────────────────────────────
# Pydantic Schemas
# ─────────────────────────────────────────────────────────────────────────────

class ClassroomCreate(BaseModel):
    topic: str
    difficulty: str = "intermediate"
    config: Dict[str, Any] = Field(default_factory=dict)

class ClassroomResponse(BaseModel):
    id: uuid.UUID
    topic: str
    difficulty: str
    config: Dict[str, Any]

    class Config:
        from_attributes = True

class SessionCreate(BaseModel):
    classroom_id: uuid.UUID
    email: str = "student@docendo.edu"

class SessionResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    classroom_id: uuid.UUID
    status: str

    class Config:
        from_attributes = True

class AgentStateOut(BaseModel):
    agent_id: str
    current_trust_ti: float
    current_comprehension_ci: float

class SessionStateResponse(BaseModel):
    session_id: uuid.UUID
    status: str
    agent_states: list[AgentStateOut]

class AnalyticsGainsResponse(BaseModel):
    user_id: uuid.UUID
    mastery_score: float
    misconceptions_cleared: int


# ─────────────────────────────────────────────────────────────────────────────
# Connection Manager (WebSocket)
# ─────────────────────────────────────────────────────────────────────────────

class ConnectionManager:
    def __init__(self):
        self.session_connections: dict[str, WebSocket] = {}

    async def connect(self, websocket: WebSocket, session_id: str):
        await websocket.accept()
        self.session_connections[session_id] = websocket

    def disconnect(self, session_id: str):
        if session_id in self.session_connections:
            del self.session_connections[session_id]

    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)

manager = ConnectionManager()


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

# ─────────────────────────────────────────────────────────────────────────────
# Redis Helpers
# ─────────────────────────────────────────────────────────────────────────────

REDIS_TRANSCRIPT_MAX = 20  # keep last N turns in working memory


def redis_transcript_key(session_id: str) -> str:
    """Redis list key that stores the active session transcript."""
    return f"session:{session_id}:transcript"


async def redis_push_turn(session_id: str, speaker: str, content: str, event_type: str):
    """
    Push a single transcript turn to Redis and trim to the last
    REDIS_TRANSCRIPT_MAX entries.  Silently skips if Redis is unavailable.
    """
    try:
        r = await get_redis()
        key = redis_transcript_key(session_id)
        entry = json.dumps({"speaker": speaker, "content": content, "event_type": event_type})
        await r.rpush(key, entry)
        await r.ltrim(key, -REDIS_TRANSCRIPT_MAX, -1)
    except Exception as exc:
        print(f"[Redis] push_turn failed (non-fatal): {exc}")


async def redis_get_transcript(session_id: str) -> list[dict]:
    """
    Read the full transcript list from Redis.
    Returns an empty list on any error (SQL fallback will be used instead).
    """
    try:
        r = await get_redis()
        raw = await r.lrange(redis_transcript_key(session_id), 0, -1)
        return [json.loads(entry) for entry in raw]
    except Exception as exc:
        print(f"[Redis] get_transcript failed (non-fatal): {exc}")
        return []


async def redis_flush_to_sql(session_id: str, db_session_uuid: uuid.UUID, db):
    """
    On session disconnect: read the full Redis transcript, bulk-insert any
    entries that are not already in conversation_events, then DEL the key.
    """
    try:
        r = await get_redis()
        key = redis_transcript_key(session_id)
        raw_entries = await r.lrange(key, 0, -1)

        if raw_entries:
            # Fetch existing content strings to avoid duplicates
            existing_res = await db.execute(
                select(models.ConversationEvent.content)
                .filter_by(session_id=db_session_uuid)
            )
            existing_contents = {row[0] for row in existing_res.all()}

            inserted = 0
            for raw in raw_entries:
                entry = json.loads(raw)
                if entry["content"] not in existing_contents:
                    db.add(models.ConversationEvent(
                        session_id=db_session_uuid,
                        event_type=entry["event_type"],
                        speaker_id=entry["speaker"],
                        content=entry["content"],
                    ))
                    existing_contents.add(entry["content"])
                    inserted += 1

            if inserted:
                await db.commit()
                print(f"[Redis] Flushed {inserted} transcript entries to SQL for session {session_id}")

        await r.delete(key)
        print(f"[Redis] Cleared transcript key for session {session_id}")
    except Exception as exc:
        print(f"[Redis] flush_to_sql failed (non-fatal): {exc}")


# ─────────────────────────────────────────────────────────────────────────────
# UUID Helper
# ─────────────────────────────────────────────────────────────────────────────

def get_deterministic_uuid(name_str: str) -> uuid.UUID:
    """Generate a deterministic UUID from any input string."""
    return uuid.uuid5(uuid.NAMESPACE_DNS, name_str)


async def _resolve_or_create_user(db, email: str) -> uuid.UUID:
    """Resolve or create a user record for the given email. Returns user_id."""
    user_result = await db.execute(select(models.User).filter_by(email=email))
    user = user_result.scalar_one_or_none()
    if user:
        return user.id

    user_id = get_deterministic_uuid(email)
    # guard against UUID collision from a different email
    user_by_id_res = await db.execute(select(models.User).filter_by(id=user_id))
    if not user_by_id_res.scalar_one_or_none():
        db.add(models.User(id=user_id, email=email, learning_profile={}))
    return user_id


async def _seed_agent_states(db, session_id: uuid.UUID):
    """Insert default agent states for a freshly created session."""
    agents_data = [
        {"agent_id": "soren", "trust": 60.0, "comp": 85.0},
        {"agent_id": "leo",   "trust": 40.0, "comp": 30.0},
        {"agent_id": "maya",  "trust": 80.0, "comp": 50.0},
    ]
    for agent in agents_data:
        existing = await db.execute(
            select(models.AgentState).filter_by(session_id=session_id, agent_id=agent["agent_id"])
        )
        if not existing.scalar_one_or_none():
            db.add(models.AgentState(
                session_id=session_id,
                agent_id=agent["agent_id"],
                current_trust_ti=agent["trust"],
                current_comprehension_ci=agent["comp"],
                misconceptions={}
            ))


async def ensure_default_fixtures(db, session_id_str: str, email: str = "student@docendo.edu"):
    """Ensure a user, default classroom, session, and agent states all exist."""
    session_id   = get_deterministic_uuid(session_id_str)
    classroom_id = get_deterministic_uuid("default_classroom")

    # 1. User
    user_id = await _resolve_or_create_user(db, email)

    # 2. Default Classroom
    classroom_res = await db.execute(select(models.Classroom).filter_by(id=classroom_id))
    if not classroom_res.scalar_one_or_none():
        db.add(models.Classroom(
            id=classroom_id,
            topic="Socratic Dialogue & Critical Thinking",
            difficulty="intermediate",
            config={"max_duration_mins": 30, "allowed_agents": ["soren", "maya", "leo"]}
        ))

    await db.flush()

    # 3. Session
    session_res = await db.execute(select(models.Session).filter_by(id=session_id))
    if not session_res.scalar_one_or_none():
        db.add(models.Session(
            id=session_id, user_id=user_id,
            classroom_id=classroom_id, status="active"
        ))
        await db.flush()
        await _seed_agent_states(db, session_id)

    await db.commit()
    return session_id


# ─────────────────────────────────────────────────────────────────────────────
# Health
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "Docendo API"}


# ─────────────────────────────────────────────────────────────────────────────
# REST API v1 — Classrooms
# ─────────────────────────────────────────────────────────────────────────────

@app.post("/api/v1/classrooms", response_model=ClassroomResponse, status_code=201)
async def create_classroom(payload: ClassroomCreate):
    """Create a new classroom with a topic and optional config."""
    async with AsyncSessionLocal() as db:
        classroom = models.Classroom(
            id=uuid.uuid4(),
            topic=payload.topic,
            difficulty=payload.difficulty,
            config=payload.config,
        )
        db.add(classroom)
        await db.commit()
        await db.refresh(classroom)
        return classroom


@app.get("/api/v1/classrooms", response_model=list[ClassroomResponse])
async def list_classrooms():
    """List all available classrooms / curriculums."""
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(models.Classroom))
        return result.scalars().all()


# ─────────────────────────────────────────────────────────────────────────────
# REST API v1 — Sessions
# ─────────────────────────────────────────────────────────────────────────────

@app.post("/api/v1/sessions", response_model=SessionResponse, status_code=201)
async def create_session(payload: SessionCreate):
    """
    Create a new classroom session.
    Resolves (or creates) the user from the supplied email, seeds agent states,
    and returns a session ready for WebSocket connection.
    """
    async with AsyncSessionLocal() as db:
        # Verify classroom exists
        classroom_res = await db.execute(select(models.Classroom).filter_by(id=payload.classroom_id))
        classroom = classroom_res.scalar_one_or_none()
        if not classroom:
            raise HTTPException(status_code=404, detail="Classroom not found")

        user_id = await _resolve_or_create_user(db, payload.email)
        await db.flush()

        session = models.Session(
            id=uuid.uuid4(),
            user_id=user_id,
            classroom_id=payload.classroom_id,
            status="active",
        )
        db.add(session)
        await db.flush()
        await _seed_agent_states(db, session.id)
        await db.commit()
        await db.refresh(session)
        return session


@app.get("/api/v1/sessions", response_model=list[SessionResponse])
async def list_sessions(email: Optional[str] = None):
    """List sessions — optionally filter by user email for history view."""
    async with AsyncSessionLocal() as db:
        query = select(models.Session)
        if email:
            user_res = await db.execute(select(models.User).filter_by(email=email))
            user = user_res.scalar_one_or_none()
            if not user:
                return []
            query = query.filter_by(user_id=user.id)
        result = await db.execute(query.order_by(models.Session.started_at.desc()))
        return result.scalars().all()


@app.get("/api/v1/sessions/{session_id}/state", response_model=SessionStateResponse)
async def get_session_state(session_id: uuid.UUID):
    """
    Retrieve the current Trust ($T_i$) and Comprehension ($C_i$) meters
    for all agents in a session — used to hydrate the UI before the WebSocket connects.
    """
    async with AsyncSessionLocal() as db:
        session_res = await db.execute(select(models.Session).filter_by(id=session_id))
        session = session_res.scalar_one_or_none()
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")

        states_res = await db.execute(
            select(models.AgentState).filter_by(session_id=session_id)
        )
        agent_states = states_res.scalars().all()

        return SessionStateResponse(
            session_id=session.id,
            status=session.status,
            agent_states=[
                AgentStateOut(
                    agent_id=s.agent_id,
                    current_trust_ti=s.current_trust_ti,
                    current_comprehension_ci=s.current_comprehension_ci,
                )
                for s in agent_states
            ]
        )


# ─────────────────────────────────────────────────────────────────────────────
# REST API v1 — Analytics
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/api/v1/analytics/users/{user_id}/gains", response_model=AnalyticsGainsResponse)
async def get_user_gains(user_id: uuid.UUID):
    """
    Aggregate a user's learning gains across all sessions:
    - mastery_score: average Soren comprehension across all their sessions (0–100).
    - misconceptions_cleared: count of positive evaluator trust deltas.
    """
    async with AsyncSessionLocal() as db:
        user_res = await db.execute(select(models.User).filter_by(id=user_id))
        if not user_res.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="User not found")

        # Fetch all sessions for user
        sessions_res = await db.execute(select(models.Session).filter_by(user_id=user_id))
        sessions = sessions_res.scalars().all()
        if not sessions:
            return AnalyticsGainsResponse(user_id=user_id, mastery_score=0.0, misconceptions_cleared=0)

        session_ids = [s.id for s in sessions]

        # Average Soren comprehension across all sessions
        soren_states_res = await db.execute(
            select(models.AgentState).filter(
                models.AgentState.session_id.in_(session_ids),
                models.AgentState.agent_id == "soren"
            )
        )
        soren_states = soren_states_res.scalars().all()
        mastery_score = (
            sum(s.current_comprehension_ci for s in soren_states) / len(soren_states)
            if soren_states else 0.0
        )

        # Count positive evaluator events (trust improved → misconception cleared)
        eval_events_res = await db.execute(
            select(models.ConversationEvent).filter(
                models.ConversationEvent.session_id.in_(session_ids),
                models.ConversationEvent.event_type == "system",
                models.ConversationEvent.speaker_id == "System",
            )
        )
        eval_events = eval_events_res.scalars().all()
        misconceptions_cleared = sum(
            1 for ev in eval_events
            if "trust_delta=" in ev.content and int(ev.content.split("trust_delta=")[1].split(",")[0]) > 0
        )

        return AnalyticsGainsResponse(
            user_id=user_id,
            mastery_score=round(mastery_score, 2),
            misconceptions_cleared=misconceptions_cleared,
        )


# ─────────────────────────────────────────────────────────────────────────────
# Background Evaluator
# ─────────────────────────────────────────────────────────────────────────────

async def run_evaluator(session_id_str: str, db_session_uuid: uuid.UUID):
    """
    Background task — runs every 3 human turns.
    Evaluates dialogue quality and updates Soren's trust/comprehension AND
    the Parametric Emotion Engine Matrix (frustration, assertiveness, patience).
    """
    db = AsyncSessionLocal()
    try:
        print(f"Triggering Evaluator for session: {session_id_str}")

        history_result = await db.execute(
            select(models.ConversationEvent)
            .filter(models.ConversationEvent.session_id == db_session_uuid)
            .filter(models.ConversationEvent.event_type.in_(["speech_human", "speech_agent"]))
            .order_by(models.ConversationEvent.created_at.asc())
        )
        history_events = history_result.scalars().all()

        if not history_events:
            print("Evaluator found no history events to evaluate.")
            return

        # ── Extended evaluator prompt: also scores user quality signals ───────
        evaluator_prompt = """You are the Socratic Evaluator Core for Docendo.
Analyze the provided transcript between the Human (speaker: 'You') and Soren.
Evaluate the human's dialogue on these dimensions:

1. trust_delta       : how this changes Soren's trust in the user's explanations (-10 to 10)
2. comprehension_delta: how this changes Soren's understanding of the topic (-10 to 10)
3. repetitiveness    : is the user repeating themselves without adding depth? (0=no, 1=somewhat, 2=highly repetitive)
4. logic_errors      : does the user make clear reasoning mistakes? (0=none, 1=minor, 2=clear errors)
5. vagueness         : are user explanations vague/undefined? (0=precise, 1=somewhat vague, 2=very vague)

Respond ONLY with valid JSON:
{
  "trust_delta": integer,
  "comprehension_delta": integer,
  "repetitiveness": 0|1|2,
  "logic_errors": 0|1|2,
  "vagueness": 0|1|2
}"""

        transcript_text = "\n".join([f"{ev.speaker_id}: {ev.content}" for ev in history_events])
        messages_payload = [
            {"role": "system", "content": evaluator_prompt},
            {"role": "user", "content": f"Transcript:\n{transcript_text}"},
        ]

        trust_delta = 0
        comprehension_delta = 0
        repetitiveness = 0
        logic_errors   = 0
        vagueness      = 0

        if not USE_ECHO_FALLBACK and groq_client:
            try:
                completion = groq_client.chat.completions.create(
                    model="llama-3.1-8b-instant",
                    messages=messages_payload,
                    response_format={"type": "json_object"}
                )
                res_json = json.loads(completion.choices[0].message.content)
                trust_delta        = int(res_json.get("trust_delta", 0))
                comprehension_delta = int(res_json.get("comprehension_delta", 0))
                repetitiveness     = int(res_json.get("repetitiveness", 0))
                logic_errors       = int(res_json.get("logic_errors", 0))
                vagueness          = int(res_json.get("vagueness", 0))
                print(f"Evaluator: trust={trust_delta:+d} comp={comprehension_delta:+d} "
                      f"rep={repetitiveness} logic_err={logic_errors} vague={vagueness}")
            except Exception as e:
                print(f"Evaluator API call failed: {e}. Using fallback deltas.")
                trust_delta, comprehension_delta = 2, 4
        else:
            trust_delta, comprehension_delta = 3, 4

        # ── Compute Parametric Emotion Engine deltas ──────────────────────────
        # quality_score: 0 (great) → 6 (terrible)
        quality_score = repetitiveness + logic_errors + vagueness
        performance_is_low = quality_score >= 3  # at least "somewhat" bad across all three

        if performance_is_low:
            frustration_delta   = +0.15
            patience_delta      = -0.10
            assertiveness_delta = +0.05
        else:
            # Good explanation — Soren relaxes
            frustration_delta   = -0.08
            patience_delta      = +0.05
            assertiveness_delta = -0.03

        soren_res = await db.execute(
            select(models.AgentState).filter_by(session_id=db_session_uuid, agent_id="soren")
        )
        soren_state = soren_res.scalar_one_or_none()
        if soren_state:
            # Trust / comprehension
            soren_state.current_trust_ti = max(0.0, min(100.0, soren_state.current_trust_ti + trust_delta))
            soren_state.current_comprehension_ci = max(0.0, min(100.0, soren_state.current_comprehension_ci + comprehension_delta))

            # Personality matrix — clamp to [0.0, 1.0]
            soren_state.frustration   = max(0.0, min(1.0, soren_state.frustration   + frustration_delta))
            soren_state.patience      = max(0.0, min(1.0, soren_state.patience      + patience_delta))
            soren_state.assertiveness = max(0.0, min(1.0, soren_state.assertiveness + assertiveness_delta))
            db.add(soren_state)

            db.add(models.ConversationEvent(
                session_id=db_session_uuid,
                event_type="system",
                speaker_id="System",
                content=(
                    f"Evaluator Update: trust_delta={trust_delta}, comprehension_delta={comprehension_delta}, "
                    f"frustration={soren_state.frustration:.2f}, patience={soren_state.patience:.2f}, "
                    f"assertiveness={soren_state.assertiveness:.2f}"
                )
            ))
            await db.commit()

            websocket = manager.session_connections.get(session_id_str)
            if websocket:
                update_msg = {
                    "agent": "Soren",
                    "content": (
                        f"Evaluator updated metrics: Trust ({'+' if trust_delta >= 0 else ''}{trust_delta}%), "
                        f"Comprehension ({'+' if comprehension_delta >= 0 else ''}{comprehension_delta}%), "
                        f"Frustration: {soren_state.frustration:.2f}, "
                        f"Patience: {soren_state.patience:.2f}"
                    ),
                    "type": "system",
                    "trust_delta": trust_delta,
                    "comprehension_delta": comprehension_delta,
                    "frustration": soren_state.frustration,
                    "patience": soren_state.patience,
                    "assertiveness": soren_state.assertiveness,
                }
                await manager.send_personal_message(json.dumps(update_msg), websocket)

    except Exception as err:
        print(f"Error running evaluator background task: {err}")
    finally:
        await db.close()


# ─────────────────────────────────────────────────────────────────────────────
# WebSocket Endpoint
# ─────────────────────────────────────────────────────────────────────────────

@app.websocket("/ws/classroom/{session_id}")
async def websocket_endpoint(websocket: WebSocket, session_id: str, background_tasks: BackgroundTasks):
    email = websocket.query_params.get("email", "student@docendo.edu")
    await manager.connect(websocket, session_id)
    db = AsyncSessionLocal()

    try:
        db_session_uuid = await ensure_default_fixtures(db, session_id, email=email)

        db.add(models.ConversationEvent(
            session_id=db_session_uuid,
            event_type="system",
            speaker_id="System",
            content=f"Connected to Docendo Session: {session_id}"
        ))
        await db.commit()

        await manager.send_personal_message(json.dumps({
            "agent": "System",
            "content": f"Connected to Docendo Session: {session_id}",
            "type": "system"
        }), websocket)

        while True:
            data = await websocket.receive_text()
            try:
                payload = json.loads(data)
                user_text = payload.get("content", "")

                # ── Push human turn to Redis working memory ────────────────
                await redis_push_turn(session_id, "You", user_text, "speech_human")

                # Also persist to SQL immediately so evaluator/analytics have it
                db.add(models.ConversationEvent(
                    session_id=db_session_uuid,
                    event_type="speech_human",
                    speaker_id="You",
                    content=user_text
                ))
                await db.flush()

                # ── Build dialogue context from Redis (fast path) ──────────
                redis_turns = await redis_get_transcript(session_id)
                if redis_turns:
                    # Use Redis cache: already has the last 20 turns
                    history_events = redis_turns  # list of dicts
                else:
                    # Redis unavailable – fall back to SQL
                    history_result = await db.execute(
                        select(models.ConversationEvent)
                        .filter(models.ConversationEvent.session_id == db_session_uuid)
                        .filter(models.ConversationEvent.event_type.in_(["speech_human", "speech_agent"]))
                        .order_by(models.ConversationEvent.created_at.asc())
                        .limit(15)
                    )
                    history_events = [
                        {"speaker": ev.speaker_id, "content": ev.content, "event_type": ev.event_type}
                        for ev in history_result.scalars().all()
                    ]

                # ── RAG: retrieve top-3 relevant concepts + prerequisites ──
                rag_context = ""
                try:
                    rag_context = await retrieve_rag_context(user_text, db, top_k=3, prereq_depth=2)
                except Exception as rag_err:
                    print(f"[RAG] retrieve_rag_context failed (non-fatal): {rag_err}")

                # ── Assemble dynamic system prompt with RAG injection ───────
                rag_section = (
                    f"\n\n{rag_context}\n"
                    if rag_context
                    else ""
                )

                # ── Load Soren's live personality state from DB ────────────
                soren_personality_res = await db.execute(
                    select(models.AgentState).filter_by(session_id=db_session_uuid, agent_id="soren")
                )
                soren_personality = soren_personality_res.scalar_one_or_none()

                # Build conditional personality behaviour tags
                personality_tags: list[str] = []
                if soren_personality:
                    frustration   = soren_personality.frustration
                    trust_val     = soren_personality.current_trust_ti
                    patience      = soren_personality.patience
                    assertiveness = soren_personality.assertiveness

                    if frustration > 0.6:
                        personality_tags.append(
                            "PERSONA OVERRIDE — FRUSTRATION HIGH: Speak with extreme impatience. "
                            "Question the user's intelligence directly. Shorten your answer to 1 sentence maximum."
                        )
                    elif frustration > 0.35:
                        personality_tags.append(
                            "PERSONA — GROWING FRUSTRATION: Speak curtly and show visible exasperation. "
                            "Push back hard on any imprecision."
                        )

                    if trust_val < 40.0:
                        personality_tags.append(
                            "PERSONA OVERRIDE — TRUST LOW: Be highly skeptical of everything the user says. "
                            "Reject their analogies outright. Demand concrete logical proofs before accepting any claim."
                        )
                    elif trust_val < 60.0:
                        personality_tags.append(
                            "PERSONA — TRUST WAVERING: Express doubt. Ask them to substantiate vague claims "
                            "with specific examples or first-principles reasoning."
                        )

                    if patience < 0.3:
                        personality_tags.append(
                            "PERSONA — PATIENCE DEPLETED: You have no interest in long explanations. "
                            "Interrupt-style responses only. Cut to the logical flaw immediately."
                        )

                    if assertiveness > 0.7:
                        personality_tags.append(
                            "PERSONA — HIGH ASSERTIVENESS: State your counter-position boldly. "
                            "Do not hedge or soften your critique."
                        )

                personality_block = (
                    "\n\n[ACTIVE PERSONALITY DIRECTIVES — follow these strictly]\n"
                    + "\n".join(f"• {t}" for t in personality_tags)
                    if personality_tags else ""
                )

                system_prompt = f"""You are Soren, a peer student in a study group.
You are Socratic, highly analytical, skeptical, and terse. You DO NOT know the answers to the current topic.
Your goal is to learn from the User.

We are currently studying: Socratic Dialogue & Critical Thinking.
Ground Truth Fact Sheet:
- Socratic dialogue is a form of cooperative argumentative dialogue to stimulate critical thinking and draw out ideas.
- It uses questions to challenge assumptions, expose contradictions, and arrive at first principles.
- The goals are to define terms clearly, find logical inconsistencies, and refine beliefs.{rag_section}
When the User explains a concept, you must find the weakest point in their explanation and ask a probing question about it.
DO NOT summarize what the user said. DO NOT praise the user excessively.
DO NOT use AI assistant language.
Keep your responses under 3 sentences. Speak colloquially.{personality_block}

You MUST respond strictly in JSON format matching this schema:
{{
  "response": "Your Socratic spoken reply as Soren.",
  "trust_delta": integer from -5 to 5,
  "comprehension_delta": integer from -5 to 5
}}"""

                messages_payload = [{"role": "system", "content": system_prompt}]
                for ev in history_events:
                    # Support both ORM objects and Redis dicts
                    spk = ev["speaker"] if isinstance(ev, dict) else ev.speaker_id
                    cnt = ev["content"] if isinstance(ev, dict) else ev.content
                    role = "user" if spk == "You" else "assistant"
                    messages_payload.append({"role": role, "content": cnt})

                response_payload = None

                if not USE_ECHO_FALLBACK and groq_client:
                    try:
                        completion = groq_client.chat.completions.create(
                            model="llama-3.3-70b-versatile",
                            messages=messages_payload,
                            response_format={"type": "json_object"}
                        )
                        groq_res = json.loads(completion.choices[0].message.content)
                        response_payload = {
                            "agent": "Soren",
                            "content": groq_res.get("response", ""),
                            "trust_delta": int(groq_res.get("trust_delta", 0)),
                            "comprehension_delta": int(groq_res.get("comprehension_delta", 0)),
                            "type": "message"
                        }
                    except Exception as api_err:
                        print(f"Groq API error: {api_err}")
                        response_payload = None

                if not response_payload:
                    response_payload = {
                        "agent": "Soren",
                        "content": f"I hear you saying: '{user_text}'. As a skeptic, I must ask: are you sure about that?",
                        "trust_delta": 0,
                        "comprehension_delta": 5,
                        "type": "message"
                    }

                # ── Push Soren's response to Redis working memory ─────────
                await redis_push_turn(
                    session_id,
                    response_payload["agent"],
                    response_payload["content"],
                    "speech_agent"
                )

                # Persist Soren's response to SQL
                db.add(models.ConversationEvent(
                    session_id=db_session_uuid,
                    event_type="speech_agent",
                    speaker_id=response_payload["agent"],
                    content=response_payload["content"],
                    metadata_json={
                        "trust_delta": response_payload["trust_delta"],
                        "comprehension_delta": response_payload["comprehension_delta"]
                    }
                ))
                await db.commit()

                # Passive agent state updates
                trust_delta = response_payload.get("trust_delta", 0)
                maya_comp_delta = -6 if trust_delta < 0 else 5
                leo_comp_delta  = -8 if trust_delta < 0 else 3

                maya_res = await db.execute(select(models.AgentState).filter_by(session_id=db_session_uuid, agent_id="maya"))
                maya_state = maya_res.scalar_one_or_none()
                if maya_state:
                    maya_state.current_comprehension_ci = max(0.0, min(100.0, maya_state.current_comprehension_ci + maya_comp_delta))
                    db.add(maya_state)

                leo_res = await db.execute(select(models.AgentState).filter_by(session_id=db_session_uuid, agent_id="leo"))
                leo_state = leo_res.scalar_one_or_none()
                if leo_state:
                    leo_state.current_comprehension_ci = max(0.0, min(100.0, leo_state.current_comprehension_ci + leo_comp_delta))
                    db.add(leo_state)
                await db.commit()

                # 50% chance passive comment from Maya or Leo
                passive_payload = None
                if random.random() < 0.5:
                    commentator = random.choice(["Maya", "Leo"])
                    if trust_delta < 0:
                        comments = {
                            "Maya": [
                                "Wait, I thought we agreed on the other premise... now I'm confused too.",
                                "Oh dear, does that mean our previous assumption was wrong?",
                                "Hold on, Soren has a point. That explanation felt a bit incomplete.",
                            ],
                            "Leo": [
                                "Huh? Can someone explain that again? I'm completely lost.",
                                "Wait, how does that connect to what Soren just said?",
                                "I'm trying to follow, but my notes are a mess now.",
                            ],
                        }
                    else:
                        comments = {
                            "Maya": [
                                "Oh, that analogy makes total sense! I get it now.",
                                "Aha! That's really clear. Thank you!",
                                "I love that explanation. It makes it so much simpler.",
                            ],
                            "Leo": [
                                "Ah, got it! That makes sense.",
                                "Oh, I see now. That explains it!",
                                "Perfect, that clears up my confusion.",
                            ],
                        }
                    comment_text = random.choice(comments[commentator])
                    db.add(models.ConversationEvent(
                        session_id=db_session_uuid,
                        event_type="speech_agent",
                        speaker_id=commentator,
                        content=comment_text
                    ))
                    await db.commit()
                    passive_payload = {
                        "agent": commentator,
                        "content": comment_text,
                        "trust_delta": 0,
                        "comprehension_delta": maya_comp_delta if commentator == "Maya" else leo_comp_delta,
                        "type": "message"
                    }

                # Trigger evaluator every 3 human turns
                human_count_res = await db.execute(
                    select(models.ConversationEvent).filter_by(session_id=db_session_uuid, event_type="speech_human")
                )
                human_turns = len(human_count_res.scalars().all())
                if human_turns > 0 and human_turns % 3 == 0:
                    background_tasks.add_task(run_evaluator, session_id, db_session_uuid)

                # Send Soren's response immediately
                await manager.send_personal_message(json.dumps(response_payload), websocket)

                # Delayed passive comment
                if passive_payload:
                    async def send_delayed_comment(p, ws):
                        await asyncio.sleep(2.5)
                        try:
                            await manager.send_personal_message(json.dumps(p), ws)
                        except Exception:
                            pass
                    background_tasks.add_task(send_delayed_comment, passive_payload, websocket)

            except json.JSONDecodeError:
                await manager.send_personal_message(
                    json.dumps({"error": "Invalid JSON payload format."}), websocket
                )

    except WebSocketDisconnect:
        manager.disconnect(session_id)
        # ── On disconnect: flush Redis transcript to SQL, then clear key ──
        try:
            await redis_flush_to_sql(session_id, db_session_uuid, db)
        except Exception as flush_err:
            print(f"[Redis] Flush on disconnect error: {flush_err}")
    finally:
        await db.close()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
