# Project Docendo — Cognitive Architecture & Agent Design

**Role:** Principal AI Research Engineer
**Context:** AI Brain and Orchestration System for the Living Classroom

---

## 1. Cognitive Philosophy

The cognitive architecture of Docendo is rooted in **Active Learning-by-Teaching (LBT)** and **Constructivism**. The fundamental hypothesis is that humans learn best not by passively consuming information, but by experiencing the *productive struggle* of explaining complex concepts, defending them against skepticism, and adapting explanations to different learning styles. 

* **Socratic Interaction:** Agents do not immediately accept the user's statements. They challenge, ask for analogies, and probe logical gaps.
* **Debate-Based Learning:** Cognitive friction is intentionally engineered. Learning happens when the human student resolves cognitive dissonance in their AI peers.
* **Theory of Mind:** Agents must maintain an internal representation of the human's credibility (Trust) and their own understanding (Comprehension), allowing for dynamic social interaction.

---

## 2. Agent Ecosystem

### Core System Agents
* **Classroom Orchestrator (Turn-Router):** Fast, non-LLM algorithmic service. Manages the "microphone Mutex lock" preventing agents from talking over each other unless an interruption is simulated.
* **Evaluator Agent:** Asynchronous backend observer. Analyzes transcripts to compute the human's pedagogical score and updates peer AI cognitive states.
* **Memory Agent:** Background worker. Summarizes ephemeral conversation into compressed semantic memory blocks.

### Student Agent Archetypes (The Peers)
Instead of static personalities, peers are instantiated with a multidimensional cognitive profile. Here are 10 core archetypes:
1. **The Skeptic (Soren):** Requires rigid proof. Low baseline trust. Always asks "Why?"
2. **The Naive (Maya):** Eager, high trust, but low baseline comprehension. Accepts false info easily, requiring the human to correct her.
3. **The Confused (Leo):** Medium comprehension, poor attention. Frequently asks off-topic or circular questions.
4. **The Overconfident:** Believes they understand the topic but operates on a fundamentally flawed premise. Must be un-taught.
5. **The Detail-Oriented:** Fixates on hyper-specific, trivial facts while missing the macro concept.
6. **The Devil's Advocate:** Intentionally takes the counter-position to test the human's conviction, even if they agree.
7. **The Creative:** Asks for abstract analogies ("So is gravity like a rubber sheet?").
8. **The Quiet One:** Rarely speaks unless directly addressed. Gives brief answers.
9. **The Fast Learner:** High learning rate ($\alpha$). Grasps concepts immediately if the explanation is logical.
10. **The Contrarian:** Challenges the premise of the entire lesson.

---

## 3. Agent Responsibilities (Example: Evaluator Agent)

* **Purpose:** To score the human and update the AI peers' internal state.
* **Responsibilities:** Transcribe analysis, mathematical state updates, rubric alignment.
* **Inputs:** Raw JSON transcripts (Human + AI dialogue), Truth Rubric.
* **Outputs:** Structured JSON (`c_delta`, `t_delta`, `human_logic_score`).
* **Decision Process:** Chain-of-thought grading against the Rubric.
* **Lifecycle:** Runs continuously on a 5-turn sliding window.
* **Failure Modes:** Hallucinating a bad score for a valid, out-of-the-box human analogy.
* **Recovery:** "Human override" in post-game review, retraining the Evaluator's rubric.

---

## 4. Internal Cognitive Model

Every AI peer operates a mathematical "brain state":
* **Goal:** Reach a state of `Comprehension > 0.9` and `Trust > 0.8`.
* **Beliefs & Misconceptions:** Stored as an array of embedded vectors.
* **Attention:** A scalar value (0-1). Decays over time if the human speaks in a monotone or too long without a pause.
* **Confidence vs. Comprehension:** An agent can be highly confident but have zero actual comprehension (The Overconfident archetype).
* **Evolution:** $C_i(t) = C_i(t-1) + \alpha \times (Explanation Quality) - \gamma \times (Cognitive Decay)$.

---

## 5. Multi-Agent Orchestration

### Communication & Interruption State Machine
1. **Human Speaking:** Microphone active. Orchestrator buffers audio.
2. **Threshold Silence (800ms):** Orchestrator triggers *Intent Phase*.
3. **Intent Phase:** Orchestrator queries all agents in parallel via a fast LLM (e.g., Llama-3-8B via Groq): *"Do you have an urge to speak based on the last utterance?"*
4. **Mutex Selection:** Orchestrator receives `[Soren: Urge 0.9, Maya: Urge 0.2]`. Grants microphone to Soren.
5. **Generation & TTS:** Soren speaks.
6. **Interruption:** If human speaks while Soren is talking, Client VAD triggers `INTERRUPT` event. Soren aborts TTS immediately and updates memory: *"Human interrupted me."*

---

## 6. Memory System

* **Working Memory:** Upstash (Redis). Ephemeral transcript of the current session. Fast, raw text.
* **Semantic Memory:** `pgvector`. Compressed insights ("The human is good at math but bad at analogies").
* **Knowledge Graph:** `Neo4j` (Future) or relational tables. Maps concepts (e.g., "French Revolution" -> "Economics" & "Monarchy").
* **Decay & Forgetting:** Working memory is pruned using **Mem0** (an open-source memory framework for LLMs). If an agent learns a concept in Turn 5, it is summarized and pushed to semantic memory by Turn 20, keeping the active context window small.

---

## 7. Knowledge Representation

**Hybrid Approach:** JSON Metadata + Vector Embeddings.
* *Why:* Pure graph databases (Neo4j) are overkill for a 7-day MVP. Pure vectors cannot enforce strict logical dependencies (e.g., "Must know Algebra before Calculus").
* *Implementation:* We use `pgvector`. Each topic has a JSON array of "Required Core Concepts". The Evaluator queries these concepts to grade the human.

---

## 8. Reasoning Pipeline

When an AI peer is granted the floor:
1. **Observation:** Read transcript window.
2. **Memory Retrieval (RAG):** Fetch current $C_i$ state and past human interactions.
3. **Reasoning:** (Hidden prompt constraint) "I am Soren. My trust is low. The human just claimed X. Is X logically sound?"
4. **Response Generation:** Drafts response in character.
5. **Audio Synthesis:** Text streamed to TTS.

---

## 9. Personality Engine

Personalities are parametric, NOT hardcoded monolithic prompts.
We pass a JSON matrix into the system prompt:
```json
{
  "assertiveness": 0.8,
  "skepticism": 0.9,
  "vocabulary_level": "collegiate",
  "frustration_threshold": 0.3
}
```
This allows us to procedurally generate infinite student variations.

---

## 10. Emotion Engine

**Yes, agents have emotions.** 
* *Mechanism:* The Evaluator Agent maps the human's tone. If the human is repetitive, the agent's `frustration` parameter increases.
* *Output impact:* High `frustration` injects instructions into the generation prompt: `[Instruction: Express impatience. Use shorter sentences. Interrupt if necessary.]`
* *Voice Impact:* If using advanced TTS (OpenAI Realtime), we can append text cues like `<sigh>` or `Umm...` based on high `confusion` scores.

---

## 11. Learning Engine

Learning is mathematically tracked, not faked.
* **Acquisition:** The Evaluator scores the human's explanation (0 to 1). 
* **Belief Update:** If the explanation aligns with the Truth Rubric AND the Agent's `Trust` threshold is met, the Agent's misconception array is popped, and `Comprehension` increments.
* *If the human lies:* If the human explains something poorly but confidently, and the agent is *Maya* (high trust, naive), her comprehension of the *falsehood* increases, forcing the human to untangle the mess later.

---

## 12. Evaluation Engine

The Evaluator is the core educational value of the product.
It operates completely independently from the frontend voice agents.
It uses **Structured Outputs** to score:
* `conceptual_accuracy`
* `analogical_reasoning`
* `patience_and_empathy`
It generates the final "Professor's Report" that the human reads after the session.

---

## 13. Tool Calling & Free/Open-Source Stack

**Goal:** Maximize Free/Open-Source tools while preserving low-latency.

* **Orchestration:** **Pipecat** (Open-source framework for building voice/video AI agents). It is vastly superior to LangChain for realtime audio routing.
* **Vector DB:** **pgvector** (Open-source, self-hostable in Postgres).
* **Memory Management:** **Mem0** (Open-source, replaces Zep).
* **LLM Inference:** For the MVP, **Groq (Llama-3-8B)** is free and offers 800+ tokens/sec, achieving near-instant textual reasoning, allowing us to chain reasoning steps without the user noticing latency. (OpenAI Realtime API is an alternative if budget allows, but Groq + Pipecat is entirely free/cheap and blazing fast).
* **TTS/STT:** **Whisper.cpp** (STT) + **Kokoro TTS** or **Cartesia** (if budget allows). For MVP, OpenAI TTS is easiest, but Pipecat allows easy swapping to local models.

*Recommendation:* **Pipecat + Groq (Llama-3) + Supabase (pgvector).**

---

## 14. Prompt Strategy

1. **Static Archetype Wrapper:** Defines the rules of the simulation.
2. **Dynamic State Injector:** Injects the JSON parameters every turn (e.g., `Current Trust: 0.4. Current Urge to Speak: 0.8`).
3. **Rolling Transcript:** The last N turns.
*Architecture:* We use prompt composition functions. The LLM never sees the raw code, only a compiled narrative of its current mental state.

---

## 15. Agent Communication Protocol

We use a **Blackboard Architecture** implemented via Redis Pub/Sub.
* **The Blackboard:** The `transcript_events` channel.
* **Publishers:** The Human (via STT), Agents (via text generation).
* **Subscribers:** All Agents, the Evaluator, the UI (for animations).
* *Synchronization:* Handled by the Turn-Taking Router. Only the Router can issue a `GRANT_FLOOR` token to an agent.

---

## 16. Context Engineering

* **Windowing:** Agents only see the last 15 conversational turns to save tokens and reduce latency.
* **Semantic Injection:** If the topic shifts drastically, the Memory Agent retrieves the top 3 relevant concepts from `pgvector` and prepends them to the context window.
* **Conflict Resolution:** If an agent has a conflicting memory, the `Trust` scalar determines which memory wins (Human's current statement vs. Past baseline memory).

---

## 17. Safety & Guardrails

* **Context Explosion:** Prevented by aggressive summarization via Mem0.
* **Agent Collapse:** Prevented by the Central Orchestrator. Agents cannot talk to each other directly in the background; they must speak through the public Blackboard, meaning the human always hears them and can intervene.
* **Prompt Injection:** Because the Human input is strictly isolated to the `user` role within the prompt schema, and the LLM relies on the `system` prompt for directives, traditional injection ("Ignore previous instructions") is heavily mitigated.

---

## 18. MVP Agent Set (The 7-Day Plan)

**What to Build:**
* **Router:** Basic script determining who speaks.
* **Agent 1 (Soren - Skeptic):** Low trust, high logic.
* **Agent 2 (Maya - Naive):** High trust, low logic.
* **Evaluator:** Async script generating the final report.
* **Stack:** Pipecat + Groq + Supabase.

**What to Defer (Post-Hackathon):**
* The other 8 archetypes.
* Complex emotion vectors affecting voice pitch.
* Long-term memory across weeks.

---

## 19. Future Research Roadmap

* **Multi-Agent Reinforcement Learning (MARL):** Training the agents to actively deploy conversational tactics (like the Socratic method) to maximize the human's learning metric over thousands of simulated episodes.
* **MemGPT Integration:** For truly infinite context windows, allowing a virtual classmate to remember a conversation from an entire semester ago.
* **Generative Agents (Voyager/Stanford Town style):** Allowing the AI peers to "study" offline when the human isn't logged in, returning to class the next day with new questions.

---

## 20. Final Recommendation

For the **Docendo MVP**, the definitive cognitive architecture relies on a **Deterministic Blackboard Orchestrator** managing **Parametric Archetypes**.

Do not build complex autonomous LangGraph workflows. They are too slow for realtime voice.
Instead, use **Pipecat** to manage the WebRTC audio, and use ultra-fast open-source LLMs (**Llama-3 via Groq**) to handle the agent reasoning in under 100ms. Keep memory simple (`pgvector` + Redis). 

This approach guarantees a fluid, highly-believable, low-latency social dynamic that will absolutely dominate a hackathon demonstration.
