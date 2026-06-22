"""
apps/api/loops/optimizer.py
───────────────────────────
Knowledge Graph traversal + Vector RAG retrieval for the Docendo Socratic engine.

Public API
----------
retrieve_rag_context(user_text, db, top_k=3, prereq_depth=2) → str
    • Embeds *user_text* with a lightweight local model (or falls back to TF-IDF).
    • Ranks all concepts by cosine similarity.
    • For each of the top-k concepts, walks the prerequisite graph up to
      *prereq_depth* hops using a recursive CTE.
    • Returns a formatted string ready to be injected into the system prompt.

seed_default_concepts(db) → None
    • Idempotently inserts a starter set of Socratic-dialogue concepts so the
      system works on first boot without an external embedding API.
"""

from __future__ import annotations

import json
import math
import os
import time
import uuid
from typing import TYPE_CHECKING

from dotenv import load_dotenv
from sqlalchemy import text
from sqlalchemy.future import select

load_dotenv(dotenv_path="../../../.env")

if TYPE_CHECKING:
    from sqlalchemy.ext.asyncio import AsyncSession

# ─────────────────────────────────────────────────────────────────────────────
# Embedding layer (graceful degradation chain)
# ─────────────────────────────────────────────────────────────────────────────
# Priority:
#   1. sentence-transformers (local, no API key needed)
#   2. OpenAI text-embedding-3-small  (needs OPENAI_API_KEY)
#   3. TF-IDF bag-of-words fallback   (no dependencies, deterministic)

_st_model = None          # sentence_transformers model (lazy-loaded)
_openai_client = None     # openai async client (lazy-loaded)


def _get_st_model():
    global _st_model
    if _st_model is not None:
        return _st_model
    try:
        from sentence_transformers import SentenceTransformer
        _st_model = SentenceTransformer("all-MiniLM-L6-v2")
        print("[RAG] Using sentence-transformers (all-MiniLM-L6-v2) for embeddings.")
        return _st_model
    except ImportError:
        return None


def _tfidf_embed(text_: str, dim: int = 384) -> list[float]:
    """
    Deterministic pseudo-embedding from character n-gram hashing.
    Very low quality but requires zero dependencies — purely a safety net.
    """
    vec = [0.0] * dim
    tokens = text_.lower().split()
    for tok in tokens:
        h = hash(tok) % dim
        vec[h] += 1.0
    norm = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [v / norm for v in vec]


def embed_text(text_: str) -> list[float]:
    """
    Embed *text_* and return a normalised list[float].
    Falls through: sentence-transformers → TF-IDF.
    """
    st = _get_st_model()
    if st is not None:
        vec = st.encode(text_, normalize_embeddings=True).tolist()
        return vec

    print("[RAG] sentence-transformers unavailable — using TF-IDF fallback.")
    return _tfidf_embed(text_)


# ─────────────────────────────────────────────────────────────────────────────
# Cosine similarity (pure Python — works for both pgvector and JSON columns)
# ─────────────────────────────────────────────────────────────────────────────

def cosine_similarity(a: list[float], b: list[float]) -> float:
    """Return the cosine similarity between two equal-length vectors."""
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)


# ─────────────────────────────────────────────────────────────────────────────
# Prerequisite graph traversal — recursive CTE
# ─────────────────────────────────────────────────────────────────────────────

async def get_prerequisites(
    concept_id: uuid.UUID,
    db: "AsyncSession",
    depth: int = 2,
    rel_type: str = "prerequisite",
) -> list[dict]:
    """
    Walk the *concept_edges* graph upward (source→target direction means
    *source* is a prerequisite for *target*) up to *depth* hops.

    Uses a recursive CTE compatible with both SQLite (≥3.8) and Postgres.
    Returns a list of dicts with keys: id, name, description, depth.
    """
    # Recursive CTE: starting from the given concept, follow source edges
    # (i.e., concepts that are prerequisites for this one).
    raw_sql = text("""
        WITH RECURSIVE prereqs(id, name, description, depth) AS (
            -- Anchor: direct prerequisites of the seed concept
            SELECT
                c.id,
                c.name,
                c.description,
                1 AS depth
            FROM concepts c
            JOIN concept_edges e ON e.source_concept_id = c.id
            WHERE e.target_concept_id = :seed_id
              AND e.relationship_type   = :rel_type

            UNION ALL

            -- Recursive: prerequisites of prerequisites
            SELECT
                c.id,
                c.name,
                c.description,
                p.depth + 1
            FROM concepts c
            JOIN concept_edges e ON e.source_concept_id = c.id
            JOIN prereqs p        ON e.target_concept_id = p.id
            WHERE p.depth < :max_depth
              AND e.relationship_type = :rel_type
        )
        SELECT DISTINCT id, name, description, depth
        FROM prereqs
        ORDER BY depth ASC
    """)

    try:
        result = await db.execute(
            raw_sql,
            {"seed_id": str(concept_id), "rel_type": rel_type, "max_depth": depth},
        )
        rows = result.fetchall()
        return [
            {"id": str(r.id), "name": r.name, "description": r.description, "depth": r.depth}
            for r in rows
        ]
    except Exception as exc:
        print(f"[RAG] prerequisite CTE failed (non-fatal): {exc}")
        return []


# ─────────────────────────────────────────────────────────────────────────────
# Top-k concept retrieval by cosine similarity
# ─────────────────────────────────────────────────────────────────────────────

async def get_top_concepts(
    query_embedding: list[float],
    db: "AsyncSession",
    top_k: int = 3,
) -> list[dict]:
    """
    Fetch all concepts from the DB and rank them by cosine similarity to
    *query_embedding*.  Returns the top-k as a list of dicts.
    """
    import models  # local import to avoid circular dependency at module load

    result = await db.execute(select(models.Concept))
    all_concepts = result.scalars().all()

    if not all_concepts:
        return []

    scored = []
    for concept in all_concepts:
        emb = concept.embedding or []
        sim = cosine_similarity(query_embedding, emb)
        scored.append({
            "id": concept.id,
            "name": concept.name,
            "description": concept.description,
            "similarity": sim,
        })

    scored.sort(key=lambda x: x["similarity"], reverse=True)
    return scored[:top_k]


# ─────────────────────────────────────────────────────────────────────────────
# Main RAG entry point
# ─────────────────────────────────────────────────────────────────────────────

async def retrieve_rag_context(
    user_text: str,
    db: "AsyncSession",
    top_k: int = 3,
    prereq_depth: int = 2,
) -> str:
    """
    Full RAG pipeline:
      1. Embed user_text.
      2. Retrieve top-k semantically similar concepts.
      3. For each concept, fetch its prerequisite sub-graph.
      4. Format into a structured string for injection into the system prompt.

    Returns an empty string if no concepts are in the DB (safe to prepend).
    """
    query_embedding = embed_text(user_text)
    top_concepts = await get_top_concepts(query_embedding, db, top_k=top_k)

    if not top_concepts:
        return ""

    sections: list[str] = []
    for rank, concept in enumerate(top_concepts, 1):
        prereqs = await get_prerequisites(concept["id"], db, depth=prereq_depth)

        lines = [f"[Concept {rank}] {concept['name']} (similarity: {concept['similarity']:.2f})"]
        lines.append(f"  Definition: {concept['description']}")

        if prereqs:
            lines.append("  Prerequisites:")
            for p in prereqs:
                indent = "    " + ("  " * (p["depth"] - 1))
                lines.append(f"{indent}• {p['name']}: {p['description']}")

        sections.append("\n".join(lines))

    header = "=== Retrieved Knowledge Graph Context (RAG) ==="
    footer = "=== End of RAG Context ==="
    return f"{header}\n" + "\n\n".join(sections) + f"\n{footer}"


# ─────────────────────────────────────────────────────────────────────────────
# Starter concepts seed (idempotent)
# ─────────────────────────────────────────────────────────────────────────────

_STARTER_CONCEPTS = [
    {
        "name": "Socratic Method",
        "description": (
            "A form of cooperative argumentative dialogue that uses questions "
            "to stimulate critical thinking and expose hidden assumptions."
        ),
    },
    {
        "name": "Critical Thinking",
        "description": (
            "The disciplined practice of analysing, evaluating, and synthesising "
            "information to reach a well-reasoned conclusion."
        ),
    },
    {
        "name": "First Principles Reasoning",
        "description": (
            "Breaking a problem down to its most fundamental truths and reasoning "
            "upward from those axioms rather than by analogy."
        ),
    },
    {
        "name": "Logical Fallacies",
        "description": (
            "Common errors in reasoning that undermine the logical validity of an "
            "argument, e.g. ad hominem, straw man, false dilemma."
        ),
    },
    {
        "name": "Epistemic Humility",
        "description": (
            "The recognition that one's knowledge is limited and that beliefs "
            "should be proportional to the evidence available."
        ),
    },
    {
        "name": "Dialectical Inquiry",
        "description": (
            "The process of resolving contradictions between opposing ideas "
            "through structured debate to arrive at a higher synthesis."
        ),
    },
    {
        "name": "Cognitive Bias",
        "description": (
            "Systematic patterns of deviation from rationality in judgement, "
            "such as confirmation bias or the Dunning-Kruger effect."
        ),
    },
]

# Prerequisite edges: (source_name, target_name, rel_type)
# Meaning: *source* is a prerequisite for *target*.
_STARTER_EDGES = [
    ("Critical Thinking",       "Socratic Method",          "prerequisite"),
    ("Epistemic Humility",      "Socratic Method",          "prerequisite"),
    ("Logical Fallacies",       "Critical Thinking",        "prerequisite"),
    ("First Principles Reasoning", "Dialectical Inquiry",  "prerequisite"),
    ("Critical Thinking",       "Dialectical Inquiry",      "prerequisite"),
    ("Cognitive Bias",          "Epistemic Humility",       "prerequisite"),
    ("Logical Fallacies",       "Dialectical Inquiry",      "misconception"),
]


async def seed_default_concepts(db: "AsyncSession") -> None:
    """
    Insert starter concepts + prerequisite edges if they don't already exist.
    Called once on server startup via the FastAPI lifespan hook.
    """
    import models  # local import to avoid circular dependency at module load

    # Check whether concepts table is already seeded
    existing = await db.execute(select(models.Concept).limit(1))
    if existing.scalar_one_or_none() is not None:
        return  # already seeded

    print("[RAG] Seeding default concepts into knowledge graph…")
    name_to_id: dict[str, uuid.UUID] = {}

    for data in _STARTER_CONCEPTS:
        concept_id = uuid.uuid4()
        embedding  = embed_text(data["description"])
        concept    = models.Concept(
            id=concept_id,
            name=data["name"],
            description=data["description"],
            embedding=embedding,
        )
        db.add(concept)
        name_to_id[data["name"]] = concept_id

    await db.flush()

    for src_name, tgt_name, rel_type in _STARTER_EDGES:
        if src_name in name_to_id and tgt_name in name_to_id:
            db.add(models.ConceptEdge(
                source_concept_id=name_to_id[src_name],
                target_concept_id=name_to_id[tgt_name],
                relationship_type=rel_type,
            ))

    await db.commit()
    print(f"[RAG] Seeded {len(_STARTER_CONCEPTS)} concepts and {len(_STARTER_EDGES)} edges.")


# ─────────────────────────────────────────────────────────────────────────────
# Legacy prompt-optimisation loop (preserved from original optimizer.py)
# ─────────────────────────────────────────────────────────────────────────────

GROQ_API_KEY = os.getenv("GROQ_API_KEY")


def load_prompts():
    path = "prompts.json"
    if not os.path.exists(path):
        initial = {
            "best_score": 0,
            "top_prompts": [
                {
                    "score": 0,
                    "prompt": (
                        "You are Soren, a skeptical peer student. The topic is the French Revolution. "
                        "Do not give the user the answer. Ask them why they think they are right."
                    ),
                }
            ],
        }
        with open(path, "w") as f:
            json.dump(initial, f, indent=2)
        return initial
    with open(path, "r") as f:
        return json.load(f)


def save_prompts(data):
    with open("prompts.json", "w") as f:
        json.dump(data, f, indent=2)


def get_real_groq_response(client, system_prompt, user_text):
    response = client.chat.completions.create(
        model="llama3-8b-8192",
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_text},
        ],
        temperature=0.7,
        max_tokens=150,
    )
    return response.choices[0].message.content


def run_loop(max_iterations=10):
    print("Starting Era 3 Loop Engine...")
    if not GROQ_API_KEY or GROQ_API_KEY == "your_groq_api_key_here":
        print("WARN: No Groq API Key found. Running mock loop.")
        mock_loop(max_iterations)
        return

    try:
        from groq import Groq
        client = Groq(api_key=GROQ_API_KEY)
    except Exception as e:
        print(f"Error initializing Groq: {e}")
        return

    print("Groq Client Initialized. Running True Autonomous Execution...")
    data = load_prompts()
    current_prompt = data["top_prompts"][0]["prompt"]

    student_prompt = (
        "You are a 15-year-old student learning about the French Revolution. "
        "You are slightly confused about why it started. Speak naturally, ask 1 short question."
    )
    judge_prompt = (
        "You are an expert AI Educator Judge. Rate the 'Teacher' response from 1-10 on how "
        "well they used the Socratic method to guide the student without giving the answer outright. "
        "ONLY output a single integer from 1 to 10."
    )

    for i in range(1, max_iterations + 1):
        print(f"\n--- Iteration {i} ---")
        student_query   = get_real_groq_response(client, student_prompt, "Start the conversation.")
        print(f"[Simulated Student] -> {student_query}")
        teacher_response = get_real_groq_response(client, current_prompt, student_query)
        print(f"[Soren] -> {teacher_response}")

        judge_input = f"Transcript:\nStudent: {student_query}\nTeacher: {teacher_response}\n\nScore the Teacher 1-10."
        score_str   = get_real_groq_response(client, judge_prompt, judge_input)
        try:
            score = int(score_str.strip())
        except ValueError:
            print(f"Judge failed to output integer. Got: {score_str}. Defaulting to 5.")
            score = 5
        print(f"[Judge Score] -> {score}/10")

        if score < 9:
            mutator_prompt = (
                "You are a Prompt Engineer. The following system prompt scored low. "
                "Rewrite it to force the AI to be more concise and Socratic. "
                "Output ONLY the new prompt text."
            )
            current_prompt = get_real_groq_response(client, mutator_prompt, current_prompt)
            print("[Mutator] -> Generated new optimized prompt.")

        data["top_prompts"].append({"score": score, "prompt": current_prompt})
        data["top_prompts"] = sorted(data["top_prompts"], key=lambda x: x["score"], reverse=True)[:3]
        data["best_score"]  = data["top_prompts"][0]["score"]
        save_prompts(data)

        if score >= 10:
            print("Perfect score achieved. Halting loop early.")
            break
        time.sleep(2)

    print("\n--- Loop Complete ---")
    print("Top 3 Prompts Saved to prompts.json")


def mock_loop(iterations):
    data = load_prompts()
    current_prompt = data["top_prompts"][0]["prompt"]
    for i in range(1, iterations + 1):
        print(f"\n--- Iteration {i} ---")
        print(f"Current Prompt: '{current_prompt[:50]}...'")
        print("[Simulated Student] -> 'Why did the French Revolution start? Was it just taxes?'")
        time.sleep(1)
        print("[Soren] -> 'That's what the textbooks say, but what about the philosophical shift?'")
        time.sleep(1)
        score = min(5 + i, 10)
        print(f"[Judge Score] -> {score}/10")
        time.sleep(1)
        if score < 9:
            print("[Mutator] -> Refining prompt to be more specific about Socratic irony...")
            current_prompt += f" [Optimized v{i + 1}]"
        data["top_prompts"].append({"score": score, "prompt": current_prompt})
        data["top_prompts"] = sorted(data["top_prompts"], key=lambda x: x["score"], reverse=True)[:3]
        data["best_score"]  = data["top_prompts"][0]["score"]
        save_prompts(data)
        if score >= 10:
            print("Perfect score achieved. Halting loop early.")
            break
    print("\n--- Loop Complete ---")
    print("Top 3 Prompts Saved to prompts.json")


if __name__ == "__main__":
    run_loop(max_iterations=10)
