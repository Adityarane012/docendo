import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, ForeignKey, Text, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String, unique=True, nullable=False)
    learning_profile = Column(JSON, nullable=True, default=dict)

    sessions = relationship("Session", back_populates="user", cascade="all, delete-orphan")

class Classroom(Base):
    __tablename__ = "classrooms"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    topic = Column(String, nullable=False)
    difficulty = Column(String, nullable=False, default="intermediate")
    config = Column(JSON, nullable=True, default=dict)

    sessions = relationship("Session", back_populates="classroom", cascade="all, delete-orphan")

class Session(Base):
    __tablename__ = "sessions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    classroom_id = Column(UUID(as_uuid=True), ForeignKey("classrooms.id", ondelete="CASCADE"), nullable=False)
    status = Column(String, nullable=False, default="active")  # active, completed
    started_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="sessions")
    classroom = relationship("Classroom", back_populates="sessions")
    agent_states = relationship("AgentState", back_populates="session", cascade="all, delete-orphan")
    conversation_events = relationship("ConversationEvent", back_populates="session", cascade="all, delete-orphan")

class Agent(Base):
    __tablename__ = "agents"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String, nullable=False, unique=True)
    archetype = Column(String, nullable=False)

class AgentState(Base):
    __tablename__ = "agent_states"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(UUID(as_uuid=True), ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False)
    agent_id = Column(String, nullable=False)  # e.g., 'soren', 'maya', 'leo'
    current_trust_ti = Column(Float, nullable=False, default=50.0)
    current_comprehension_ci = Column(Float, nullable=False, default=50.0)
    misconceptions = Column(JSON, nullable=True, default=dict)

    # ── Parametric Emotion Engine Matrix ─────────────────────────────────────
    # All values are clamped to [0.0, 1.0] at the application layer.
    # frustration  – rises when user explanations are vague/repetitive/wrong.
    # assertiveness – baseline personality drive; decays slowly when trust rises.
    # patience     – depletes as frustration grows; affects response verbosity.
    frustration   = Column(Float, nullable=False, default=0.0)
    assertiveness = Column(Float, nullable=False, default=0.5)
    patience      = Column(Float, nullable=False, default=0.8)

    session = relationship("Session", back_populates="agent_states")


class ConversationEvent(Base):
    __tablename__ = "conversation_events"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(UUID(as_uuid=True), ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False)
    event_type = Column(String, nullable=False)  # speech_human, speech_agent, system, belief_update
    speaker_id = Column(String, nullable=True)     # 'You', 'Soren', 'Maya', 'Leo', or 'System'
    content = Column(Text, nullable=False)
    metadata_json = Column(JSON, nullable=True, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow)

    session = relationship("Session", back_populates="conversation_events")


# ─────────────────────────────────────────────────────────────────────────────
# Knowledge Graph — Vector RAG
# ─────────────────────────────────────────────────────────────────────────────

class Concept(Base):
    """
    A knowledge-graph node. The ``embedding`` column stores a List[float]
    (1536-dim by default, matching text-embedding-3-small) as JSON so the
    schema stays portable across SQLite (dev) and Postgres (prod).
    When running on Postgres with pgvector you can migrate this column to
    VECTOR(1536) without touching the ORM code — numpy cosine similarity is
    used in Python either way.
    """
    __tablename__ = "concepts"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name        = Column(String(255), unique=True, nullable=False)
    description = Column(Text, nullable=False)
    # Stored as JSON array of floats; shape: (embedding_dim,)
    embedding   = Column(JSON, nullable=True, default=list)

    # Edges where this concept is the *source* (prerequisite)
    outgoing_edges = relationship(
        "ConceptEdge",
        foreign_keys="[ConceptEdge.source_concept_id]",
        back_populates="source",
        cascade="all, delete-orphan",
    )
    # Edges where this concept is the *target* (dependent)
    incoming_edges = relationship(
        "ConceptEdge",
        foreign_keys="[ConceptEdge.target_concept_id]",
        back_populates="target",
        cascade="all, delete-orphan",
    )


class ConceptEdge(Base):
    """
    Directed edge between two Concept nodes.
    relationship_type: 'prerequisite' | 'misconception'
    """
    __tablename__ = "concept_edges"

    source_concept_id = Column(
        UUID(as_uuid=True),
        ForeignKey("concepts.id", ondelete="CASCADE"),
        primary_key=True,
    )
    target_concept_id = Column(
        UUID(as_uuid=True),
        ForeignKey("concepts.id", ondelete="CASCADE"),
        primary_key=True,
    )
    relationship_type = Column(String(100), nullable=False)  # 'prerequisite' | 'misconception'

    source = relationship("Concept", foreign_keys=[source_concept_id], back_populates="outgoing_edges")
    target = relationship("Concept", foreign_keys=[target_concept_id], back_populates="incoming_edges")

