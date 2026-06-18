# Project Docendo — Database Architecture & Schema Design

**Role:** Principal Database Architect / AI Systems Engineer
**Context:** Data layer for the Living Classroom MVP and beyond.

---

## 1. Database Design Philosophy

The database architecture for Docendo is uniquely constrained by its **AI-native, multi-agent** requirements. 

* **PostgreSQL as the Source of Truth:** We strictly utilize **PostgreSQL (via Supabase)**. Introducing a fragmented polyglot persistence layer (e.g., MongoDB for documents + Pinecone for vectors + Neo4j for graphs) introduces unacceptable latency, data synchronization failure points, and DevOps overhead for a 7-day MVP.
* **pgvector:** By using the `pgvector` extension, semantic memories and embeddings are co-located with relational data. This allows for powerful queries like: *"Find semantic memories related to 'calculus' [Vector] but only for User X in Session Y [Relational]."*
* **Event Sourcing over Mutable State:** For conversations, we do not simply store `messages`. We store `conversation_events` (e.g., `AgentJoined`, `Speech`, `Interruption`, `BeliefUpdate`). This allows us to "replay" the classroom state.
* **Hybrid Relational + JSONB:** Hard relational constraints for core domain models (Users, Classrooms). Schema-less `JSONB` for rapidly evolving AI agent metadata, prompt wrappers, and evaluator rubrics.

---

## 2. Database Overview (Entity Relationship)

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : participates
    USERS ||--o{ LEARNING_ANALYTICS : has
    CLASSROOMS ||--o{ SESSIONS : hosts
    CLASSROOMS ||--o{ CONCEPTS : contains
    SESSIONS ||--o{ CONVERSATION_EVENTS : generates
    SESSIONS ||--o{ EVALUATIONS : receives
    AGENTS ||--|| AGENT_PROFILES : defines
    SESSIONS ||--o{ AGENT_STATES : tracks
    AGENT_STATES ||--o{ MEMORIES : stores
    MEMORIES ||--o| EMBEDDINGS : references
    CONCEPTS ||--o{ CONCEPT_EDGES : relates_to

    USERS {
        uuid id PK
    }
    CLASSROOMS {
        uuid id PK
    }
    SESSIONS {
        uuid id PK
        uuid user_id FK
    }
    CONVERSATION_EVENTS {
        uuid id PK
        uuid session_id FK
    }
    AGENTS {
        uuid id PK
    }
    AGENT_STATES {
        uuid id PK
        uuid session_id FK
        uuid agent_id FK
    }
    MEMORIES {
        uuid id PK
        uuid agent_state_id FK
    }
    EMBEDDINGS {
        uuid id PK
        vector embedding
    }
```

---

## 3. Core Tables

### 3.1 `users`
* **Purpose:** Core authentication and global user profile.
* **Columns:** `id` (UUID, PK), `email` (String), `learning_profile` (JSONB).
* **Constraints:** FK to `auth.users` (Supabase).

### 3.2 `classrooms`
* **Purpose:** Defines the curriculum/topic for a specific environment.
* **Columns:** `id` (UUID), `topic` (Text), `difficulty` (Int), `config` (JSONB).
* **Config JSON:** `{"max_duration_mins": 30, "allowed_agents": ["soren", "maya"]}`.

### 3.3 `sessions`
* **Purpose:** A specific instance of a user entering a classroom.
* **Columns:** `id` (UUID), `user_id` (UUID, FK), `classroom_id` (UUID, FK), `status` (Enum: `active`, `completed`), `started_at` (Timestamp).
* **Cascade Behavior:** If a session is deleted, all events and ephemeral agent states cascade delete.

### 3.4 `agents`
* **Purpose:** Global definition of an AI Peer.
* **Columns:** `id` (UUID), `name` (Text), `archetype` (Text).

### 3.5 `agent_profiles` (Normalized Personality)
* **Purpose:** The parametric weights driving prompt generation. Evolves slowly across multiple sessions as the human impacts the AI.
* **Columns:** `id`, `agent_id` (FK), `confidence` (Float 0-1), `skepticism` (Float 0-1), `verbosity` (Float 0-1), `frustration_tolerance` (Float 0-1).

### 3.6 `agent_states`
* **Purpose:** Tracks the volatile state of an agent *during* a specific session.
* **Columns:** `id`, `session_id` (FK), `agent_id` (FK), `current_trust_ti` (Float), `current_comprehension_ci` (Float), `misconceptions` (JSONB).
* **Example JSON:** `{"active_misconceptions": ["Believes velocity is the same as acceleration"]}`.

### 3.7 `conversation_events`
* **Purpose:** Event-sourced classroom timeline.
* **Columns:** `id`, `session_id` (FK), `event_type` (Enum: `speech_human`, `speech_agent`, `interrupt`, `state_change`), `speaker_id` (UUID, nullable), `content` (Text), `metadata` (JSONB), `created_at`.

### 3.8 `memories`
* **Purpose:** Long-term and semantic memory blocks. (Short-term transcript lives in Redis).
* **Columns:** `id`, `agent_state_id` (FK), `memory_type` (Enum: `semantic`, `reflection`), `content` (Text), `embedding_id` (FK, nullable), `importance_score` (Float).

### 3.9 `embeddings`
* **Purpose:** Centralized vector storage for similarity search.
* **Columns:** `id`, `embedding` (Vector: 1536 dims), `source_table` (Text), `source_id` (UUID).

### 3.10 `learning_analytics`
* **Purpose:** Rollup of the human's educational progress over time.
* **Columns:** `id`, `user_id` (FK), `topic` (Text), `concept_mastery_score` (Float), `leadership_score` (Float).

### 3.11 `evaluations`
* **Purpose:** The background Evaluator Agent's rubrics and scores.
* **Columns:** `id`, `session_id` (FK), `evaluator_version` (Text), `raw_json_report` (JSONB).

---

## 4. Vector Database Design (pgvector)

* **What gets embedded:** Synthesized memories ("The human explained recursion using a Russian doll analogy"), Curriculum Core Concepts.
* **What does NOT get embedded:** The raw transcript. It is too noisy. It must be summarized by the Memory Agent first.
* **Retrieval:** Cosine distance (`<=>`).
* **Caching:** Results of common semantic searches (e.g., "What are the core concepts of Algebra?") are cached in Upstash Redis.

---

## 5. Knowledge Graph Design

**Decision:** We use PostgreSQL relational tables (`concepts` and `concept_edges`) rather than Neo4j.
* **Why:** Neo4j requires a separate deployment, learning Cypher, and managing a separate network boundary. Postgres Recursive CTEs easily handle prerequisite graphs of depth 10, which is more than enough for a curriculum.

**Tables:**
* `concepts`: `id`, `name` ("Recursion"), `description`.
* `concept_edges`: `source_concept_id`, `target_concept_id`, `relationship_type` (Enum: `prerequisite`, `common_misconception`).

---

## 6. Indexing Strategy

* **JSONB (GIN Index):** We index the `metadata` column in `conversation_events` to rapidly query specific event subtypes (e.g., `SELECT * WHERE metadata->>'interruption' = 'true'`).
* **Vectors (HNSW Index):** Hierarchical Navigable Small World indexes on the `embedding` column for ultra-fast Approximate Nearest Neighbor (ANN) search, bypassing sequential scans.
* **B-Tree:** Standard indexes on all Foreign Keys (`session_id`, `user_id`) to prevent table scans during JOINs.

---

## 7. Caching Strategy

1. **Redis (Upstash):** The "Working Memory" transcript. Every spoken word streams here. Sub-millisecond latency for the Turn-Router to make decisions.
2. **PostgreSQL:** Long-term storage. Flushed from Redis at the end of the session, or continuously replicated via background workers.
3. **Realtime Cache:** Supabase Realtime propagates $T_i$ and $C_i$ math updates to the UI natively without custom WebSockets.

---

## 8. Security (Row Level Security - RLS)

All queries are executed with the user's JWT.
```sql
-- Example RLS Policy for Sessions
CREATE POLICY "Users can only view their own sessions"
ON sessions FOR SELECT
USING (auth.uid() = user_id);
```
* **Agent Permissions:** Edge functions run with a `SERVICE_ROLE` key to bypass RLS when writing AI Evaluation data, ensuring users cannot spoof their own grades.

---

## 9. Migrations (Execution Order)

1. `0001_extensions.sql` (Enable `pgvector`, `uuid-ossp`)
2. `0002_users_and_auth.sql`
3. `0003_classrooms_and_concepts.sql` (Knowledge Graph base)
4. `0004_sessions_and_agents.sql`
5. `0005_events_and_state.sql` (Conversation events, volatile states)
6. `0006_memory_and_vectors.sql` (Embeddings)
7. `0007_analytics.sql`

---

## 10. Sample Data (JSON Representation)

**Agent State Update (Evaluator Output):**
```json
{
  "session_id": "550e8400-e29b-41d4-a716-446655440000",
  "agent_id": "soren_the_skeptic",
  "updates": {
    "current_trust_ti": 0.65,
    "current_comprehension_ci": 0.88,
    "misconceptions_cleared": ["Believed velocity = acceleration"]
  }
}
```

---

## 11. Query Examples

**1. Retrieve Agent Memory (Vector Search):**
```sql
SELECT m.content, 1 - (e.embedding <=> '[0.1, 0.2, ...]') AS similarity
FROM memories m
JOIN embeddings e ON m.embedding_id = e.id
WHERE m.agent_state_id = 'uuid'
ORDER BY e.embedding <=> '[0.1, 0.2, ...]'
LIMIT 3;
```

**2. Knowledge Graph Traversal (Prerequisites):**
```sql
WITH RECURSIVE prereqs AS (
  SELECT source_concept_id, target_concept_id, 1 as depth
  FROM concept_edges
  WHERE source_concept_id = 'recursion_uuid'
  UNION ALL
  SELECT ce.source_concept_id, ce.target_concept_id, p.depth + 1
  FROM concept_edges ce
  JOIN prereqs p ON ce.source_concept_id = p.target_concept_id
)
SELECT * FROM prereqs;
```

---

## 12. MVP vs Production

### Hackathon MVP (Must Build):
* `users`, `sessions`, `agents`, `agent_states`.
* Ephemeral transcript in memory.
* Simple `evaluations` JSON dump.

### Nice to Have (If time permits):
* `pgvector` for injecting long-term memories.
* Relational `concepts` Knowledge Graph.

### Enterprise Scale (Post-Hackathon):
* Full `learning_analytics` dashboards.
* `experiments` tables for A/B testing pedagogy prompts.

---

## 13. Final Recommendation

For Project Docendo, the definitive database architecture is **Supabase (PostgreSQL 15+) with `pgvector` and `JSONB`**.

* **Why it wins:** We get Auth, Realtime WebSockets, Vector search, and Relational integrity in one unified API.
* **Why we rejected alternatives:** Neo4j (Graph), Pinecone (Vector), and MongoDB (Document) would require our Next.js backend to orchestrate distributed transactions across four separate SaaS products, which guarantees failure during a 7-day hackathon. By utilizing Postgres as a multi-model database (Relational + JSONB + Vectors), we optimize for extreme developer velocity while maintaining a fully production-grade, extensible data layer.
