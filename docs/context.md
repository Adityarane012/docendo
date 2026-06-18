# **Docendo — Living Classroom: Comprehensive Project Context & Specification**

## **I. Executive Overview & Brand Identity**

### **The Brand: Docendo**

*Docendo* derives from the classical Latin proverb *docendo discimus*, meaning "by teaching, we learn" . The Stoic philosopher Seneca the Younger famously wrote in his \*Epistulae Morales ad Lucilium\*: \*"homines dum docent discunt"\* ("while they teach, men learn") . This encapsulates the foundational philosophy of the project: the ultimate path to cognitive mastery is not the passive consumption of expert lectures, but the active, self-reflective labor of explaining, defending, and adapting ideas for others \`\`.

### **The Core Vision: The Living Classroom**

Docendo is not another AI tutor, a homework solver, a chatbot, a PDF summarizer, or a generic wrapper \[1\]. Rather than introducing a smarter artificial instructor to direct the student \`\`, Docendo builds a **Living Learning Environment**.  
When a user enters Docendo, they step into a virtual seminar room populated by persistent, autonomous AI classmates . These classmates are not all-knowing databases; they are peer agents modeled with unique human-like cognitive profiles, including distinct baseline knowledge levels, personal interests, stubborn academic misconceptions, variable confidence, and evolving trust in the user .

\+-------------------------------------------------------------+  
|                      STUDENT (Human)                        |  
|   Role: Discussion Leader, Explainer, and Concept Teacher   |  
\+------------------------------+------------------------------+  
                               |  
                               | Real-time WebRTC Spatial Audio  
                               v  
\+------------------------------+------------------------------+  
|                Docendo Turn-Taking Router                   |  
|   Manages active microphone focus and prevents collisions    |  
\+----+-------------------------+-------------------------+----+  
     |                         |                         |  
     v                         v                         v  
\+----+------------------+ \+----+------------------+ \+----+------------------+  
|   Classmate A (Skeptic)| | Classmate B (Naive)  | | Classmate C (Confused) |  
|   High baseline math  | | Eager, easily led    | | Struggles with terms, |  
|   demands rigid proof | | into misconceptions  | | asks off-topic loops  |  
\+----+------------------+ \+----+------------------+ \+----+------------------+  
     |                         |                         |  
     \+-------------------------+-------------------------+  
                               |  
                               v  
\+------------------------------+------------------------------+  
|                 Multi-Agent Learning Engine                  |  
|   Tracks Comprehension ($C\_i$) & Trust ($T\_i$) States       |  
\+------------------------------+------------------------------+  
                               |  
                               v  
\+------------------------------+------------------------------+  
|                Back-Channel Evaluator Agent                 |  
|   Formulates Pedagogical Diagnostics & Classroom Analytics  |  
\+-------------------------------------------------------------+

The user learns by leading the discussion, teaching complex concepts, de-escalating debates, and guiding these synthetic peers toward a verifiable consensus \`\`. The AI is not the teacher; the classroom itself becomes the teacher.

## **II. Educational Philosophy & Cheating Immunity**

### **The Socratic Failure of Legacy AI**

The transition to generative AI text tools has triggered an adversarial arms race between student plagiarism and institutional surveillance . To bypass automated proctoring or keystroke tracking , students have turned to gray-market utilities like *ShowYourWork* to forge synthetic images of handwritten assignments . Conversely, initial attempts at automated oral examinations (e.g., NYU Stern's Socratic chatbot trial) were heavily criticized by students for being choppy, latent, robotic, and feeling like an interrogation against "a blank screen" .

### **Active Learning-by-Teaching (LBT)**

Docendo resolves the plagiarism and disengagement crises by shifting the focus entirely from the **written output** to the **interactive learning process** \`\`.

* **Absolute Plagiarism Immunity:** A student cannot cheat by querying an external language model during a Docendo session . The highly dynamic, multi-agent environment demands immediate social navigation, spatial-audio tracking, turn-taking, and responsive reasoning. A static text response from an external bot fails immediately when a virtual peer interrupts to point out a logical contradiction .  
* **Active Cognitive Labor:** According to Bloom’s 2-sigma research, the gold standard of learning is personalized, adaptive dialogue . Docendo operationalizes this by forcing the user to formulate analogies, simplify complex terms, and defend their claims under active peer scrutiny .

## **III. Product Strategy & Technical Specifications**

Docendo is engineered strictly for the **EdTech 3.0 Hackathon (June 18 – June 25, 2026\)** \[1\]. It prioritizes a polished, high-fidelity user experience over an overly broad infrastructure platform \[1\].

### **Technical Architecture**

The system consists of three primary technical layers:

1. **Voice-Native Multi-Agent WebRTC Pipeline:** Leverages a single WebRTC socket connection via the OpenAI Realtime API to deliver sub-300ms verbal interactions . This eliminates the robotic, high-latency loops of legacy speech-to-text, text-processing, and text-to-speech chains .  
2. **Turn-Taking & Interruption Router:** A specialized, client-side coordinator that manages when each classmate speaks, detects human audio interruptions, and dynamically updates the classmate prompts in real-time to reflect the social flow of the room \`\`.  
3. **Multi-Agent Learning Engine & Database:** A persistent database (PostgreSQL with Drizzle ORM) tracking the cognitive parameters of each classmate. It monitors two primary metrics per agent:  
   * **Comprehension ($C\_i \\in $):** The agent's mastery level of the target concept. It updates dynamically based on the logical validity of the student's explanations:  
     ![][image1]  
     where $\\gamma \\in $ represents the agent's cognitive inertia, and ![][image2] is the semantic alignment of the student's explanation with the rubric.  
   * **Trust ($T\_i \\in $):** The agent's willingness to accept the student's claims without pushing back. Trust decays when the student makes factual errors or demonstrates impatience:  
     ![][image3]  
     where $\\alpha \\in $ is the persistence of relationship history, and ![][image4] represents the emotional tone and patience score of the student's response.

### **Classmate Profiles**

The MVP features three distinct virtual classmates with persistent memory \`\`:

| Agent Name | Behavioral Archetype | Cognitive Baseline | Core Misconception |
| :---- | :---- | :---- | :---- |
| **Soren** | "The Skeptic" | High academic baseline; demands rigid proofs; easily frustrated by logical hand-waving. | Believes correlation equals causation in the historical dataset. |
| **Maya** | "The Naive" | Low academic baseline; highly agreeable; takes metaphors literally and gets easily led astray. | Confuses basic vocabulary definitions; easily accepts false information. |
| **Leo** | "The Confused" | Medium academic baseline; highly easily distracted; asks circular or slightly off-topic questions. | Struggles with step-by-step sequencing; gets stuck in repetitive logical loops. |

## **IV. Hackathon Alignment & Rubric Optimization**

Docendo's features and engineering path map directly to the official **EdTech 3.0 Judging Criteria** to maximize the competitive win probability \[1\]:

| Rubric Dimension | Weight | Docendo Implementation Strategy |
| :---- | :---- | :---- |
| **Educational Impact** | 30% | Grounded in Bloom's 2-sigma advantage and Learning-by-Teaching science. Evaluates student performance through a back-channel "Evaluator Agent" that tracks explanation accuracy, logical flow, and patience, creating immediate learning analytics. |
| **Agent Intelligence & Autonomy** | 30% | Replaces static prompt wrappers with active multi-agent social simulations, persistent memories, dynamic peer-to-peer state propagation, and autonomous belief changes. |
| **Scalability** | 20% | Built on a modular, lightweight WebSocket routing engine using Next.js 15, optimized for low-latency spatial audio across individual virtual classrooms. |
| **User Experience** | 20% | Zero onboarding friction. Students enter a minimalist interface, click "Join Table," and begin a natural, real-time spatial conversation with their virtual classmates. |

### **The 7-Day Engineering Roadmap**

* **Days 1–2 (Multi-Agent Core & Audio Pipeline):** Initialize Next.js 15 App Router \[2\]. Build the WebRTC WebSocket voice pipeline using the OpenAI Realtime API . Configure the system prompts and behavioral traits for Soren, Maya, and Leo .  
* **Days 3–4 (State Router, Multi-Agent Learning Engine, & Memory):** Implement the Turn-Taking and Interruption Router . Write the state tracking engine for Trust ($T\_i$) and Comprehension ($C\_i$) metrics. Implement PostgreSQL/Drizzle persistent database storage to save agent memories across separate user sessions .  
* **Days 5–6 (Frontend UX & Spatial Audio Interface):** Design a minimalist virtual seminar room. Use React and Tailwind CSS to animate the three classmates \[2\]. Implement subtle, real-time visual indicator meters tracking each classmate's Comprehension, Confidence, and Trust levels.  
* **Day 7 (Evaluator Agent & Polishing):** Build the background "Evaluator Agent" that silently grades the user's teaching performance. It produces a professional, standardized "Comprehension & Teaching Certificate" PDF summarizing the student's mastery of the subject matter for the human instructor \`\`.

## **V. Demo Philosophy & Future Extensibility**

### **The Demo Strategy: "Classroom First, Engine Second"**

To captivate the judges, the live hackathon presentation must prioritize the immediate, human experience of the Living Classroom before revealing any technical complexity \[1\]:

1. **The Hook:** Start the demo directly in the spatial-audio room. The human user introduces a topic (e.g., "The Causes of the French Revolution"). Maya immediately interjects with a common misconception. Soren challenges Maya. Leo asks a slightly confused, off-topic question.  
2. **The Interaction:** The user speaks naturally, interrupting the agents, correcting Maya, and reassuring Soren with a logical argument. Soren's visual "Trust" and "Comprehension" meters visibly increase.  
3. **The Diagnostics:** End the session. Show the immediate generation of the "Comprehension Certificate" detailing the human user's pedagogical success and cognitive gaps.  
4. **The Technical Reveal:** Only at the very end of the presentation does the team open the developer panel to expose the underlying physics: the WebRTC WebSocket turn-taking router, the central cognitive database, the state update mathematical formulas, and the persistent vector memory system.

### **Long-Term B2B Startup Potential**

While optimized as an exceptional 7-day hackathon MVP, Docendo is architected with clear enterprise B2B potential:

* **Phase 1 (The Pilot):** Target university lectures and high-school classrooms where group projects are notoriously un-scalable, and students lack safe, low-stakes environments to practice discussion, leadership, and debate \`\`.  
* **Phase 2 (The LMS Integration):** Build custom MCP servers to securely connect Docendo directly to Canvas LMS, Gradescope, and Google Classroom \`\`. This allows teachers to assign a "Docendo Discussion Defense" as a native, fully-graded, un-cheatable assignment type within their existing ecosystems \[3, 4\].  
* **Phase 3 (Enterprise Soft-Skills Simulation):** Extend the multi-agent social orchestration engine to high-value corporate verticals (e.g., medical clinical assessments, crisis de-escalation, leadership coaching) where verifying real-time, verbal human reasoning and empathy is crucial \`\`.

[image1]: <data:image/png;base64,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>

[image2]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABMAAAAaCAYAAABVX2cEAAAByElEQVR4Xo1Su0pEMRBNwAUXLHwsLIKNi42NjWhtYSVo4Rdo5QdYCFY2foqIWtuJbClo6ZYWC8L+gViIeiaTSSYv3cM9eZx5ZCY3xjRhc6EB8aN5ypjUVSfINOsXwYSFJcq+gjxNeVAFiSn3+28f0bbkkM60kteLVv3GTbwWKde1UuQukDuEc8q6EpTGWkBUShtjDpxtm9kiLAwKq+A7eAvOeCONpxifMC+JkNTpln6v1rvgN3gpBnw9rEaYnzEvcISCriar7AGc4HcNlHYC/viZUfSXgx0m4NC4ewsRV+AHuCUN8tuwOxhGYL+R3VIF3GIEBRB76QNzfvfG/SyPLCclO+RlsFBVVB293z3I61hQAkp0IU4KLpDuiZIdBYV/CGn7UDbBG6y7Xn8DV8iz1uQB+AV+gnfgI3gNviKAAl8Qte19XYv2jxbJgRLS5S9jnvd6B+xb0l2AG6jF87BziCt69UPDrU6DMWKpVcIGbrPLyTjhAJ3jfbmkHrWbCBgbd7Bdg9sZ/RttPDbujXF2Nil7PFSEDraLombH+q2otnBgsbUrnXNUPNQhsSTtlwg86zGiVplcSQGvJsbMsx7YgnrNlYoFf+X8BRT0Lt9iJcrBAAAAAElFTkSuQmCC>

[image3]: <data:image/png;base64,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>

[image4]: <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACUAAAAZCAYAAAC2JufVAAACgElEQVR4XsVVTahOQRh+J5S/EldELMhGZI0UC0qUtWLP4u6VDSVleZWVbCxEuQsbkixuLBQbOwtZuClFKGXhL55n3jnnzLwzc865ul+evufMmef9mXf+zicCOD5iZIKiIhuM85o8KnVU5H+FyzMO9QMyuRFs24u60zrwOOzrrVM9JELiNCpiAJpjGvwDXmuVYVwBr4P3wPnQst9wP7jEezpNOZjYOLwEP4gWNlMPziw7wU/gV+0m9oei+c7FYgFZUmIjeBC8JJrkY2qOwPAw64ATojEvYjF43Ay2x+CqxFosI8VZcBm4S7QgJuoP66yXRf1vtEqHp+JtbhbtUms0SMbbIN0saZgRHWTHQFnEavjMgfQ/ZY3AF9Fcp62hD1PgE/BIVADfeNjfgdtatQzdOucntbaZLJ5TTi/BHXBNIzZwnV8RJ8EH4Aqj7xad4UXtmvB8635A5O2bx3H7jPY3eN97JqHslErpNM6Aq3S0VaSdKxuuwGu0W2ObSTknWtSZRjBVBG08wio5v0pxYHj/Ju11rqZ9D/4ED3QuuW9QDom/5bk9wBseCQ9qHfvg9x2LxsKms1T6WaDtFnupMcNy8dtZmHrU4epwyTcFlorjFb4tOvArYyMYk2xdASsx3lW0z0XP2V1ws7cUpsFzxIQF+pUpaQGOP6bci8cvtMe8SKUwUMBh8I0VFwU6ZnULEkSWsHVyvpN6UU/awi9M957A9nOB2A6+FV2tPZJ/fkooJlL0mBYAFsOiUJzjH3Mpa0kzyFyCkOk5YpfwvgV8Bl6Q5uueoIkYkTxFGrDg8EnAF9FTSW/JNq7tW8NiYBI5k6xjBhjhM8Llf6Mr0b7xGf9x/wX5MGKU6KeTsQAAAABJRU5ErkJggg==>